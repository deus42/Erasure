"""Translate the street's Blender material slots to glTF metallic-roughness."""
import json
from pathlib import Path
import re

import bpy
import numpy as np


def standard(name, color=None, rough=.65):
    material = bpy.data.materials.new(name)
    nodes = material.node_tree.nodes
    surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    if color:
        surface.inputs["Base Color"].default_value = (*color, 1)
    surface.inputs["Roughness"].default_value = rough
    return material, surface


def pixels(image):
    w, h = image.size
    data = np.empty((h, w, 4), dtype=np.float32)
    image.pixels.foreach_get(data.ravel())
    return data


def packed(name, data, color=False):
    height, width = data.shape[:2]
    image = bpy.data.images.new(name, width, height, alpha=color, is_data=not color)
    image.pixels.foreach_set(data.ravel())
    image.file_format = "PNG"
    image.pack()
    return image


def texture(material, image):
    node = material.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    return node.outputs


def clear_atlas_stripe(data):
    # The asphalt atlas includes a centre line. Keep the street's own crossing geometry.
    h = len(data)
    band = round(h * .055)
    middle = h // 2
    distance = np.abs(np.arange(-band, band) / band)
    weight = np.clip((1 - distance) * 2.5, 0, 1)[:, None, None]
    stripe = data[middle-band:middle+band]
    stripe += (data[h//6-band:h//6+band] - stripe) * weight


class Library:
    def __init__(self, source):
        self.maps = {}
        self.files = {}
        self.materials = {}
        self.images = {}
        self.used = {}
        self.records = {}
        for path in sorted(source.glob("KB3D_NTT_*")):
            family, channel = path.stem.removeprefix("KB3D_NTT_").rsplit("_", 1)
            self.maps.setdefault(family, {})[channel] = path
            self.files[path.name] = path
        if len(self.files) != 142:
            raise ValueError(f"Expected 142 KB3D maps, found {len(self.files)}")

    def get(self, family, role, paths):
        key = (family, role)
        if key in self.images:
            return self.images[key]
        source = self.maps[family]
        names = [name for name in paths if name in source]
        if not names:
            return None
        inputs = {}
        for name in names:
            path = source[name]
            image = bpy.data.images.load(str(path), check_existing=False)
            if role != "color" or name == "opacity":
                image.colorspace_settings.name = "Non-Color"
            if min(image.size) <= 0:
                raise ValueError(f"Unreadable map {path.name}")
            inputs[name] = image
        image = inputs[names[0]]
        sizes = {k: list(i.size) for k, i in inputs.items()}
        size = [max(axis) for axis in zip(*sizes.values())]
        for src in inputs.values():
            if list(src.size) != size:
                src.scale(*size)  # Raise the 2K Ads alpha to the 4K colour atlas.
        out_name = f"KB3D_NTT_{family}_{role}"
        if role == "orm":
            data = np.ones((size[1], size[0], 4), np.float32)
            data[..., 2] = 0
            for name, src in inputs.items():
                index = {"ao": 0, "roughness": 1, "glossiness": 1, "metallic": 2}[name]
                values = pixels(src)[..., 0]
                data[..., index] = (1 - values) if name == "glossiness" else values
        elif "opacity" in inputs or family == "Asphalt":
            data = pixels(image)
            if "opacity" in inputs:
                data[..., 3] = pixels(inputs["opacity"])[..., 0]
        else:
            data = None
        if data is not None:
            if family == "Asphalt":
                clear_atlas_stripe(data)
            image = packed(out_name, data, role == "color")
            for src in inputs.values():
                bpy.data.images.remove(src)
        else:
            # For unchanged JPEGs the Blender glTF exporter uses the original file stem.
            image.name = source[names[0]].stem
        for name in names:
            self.used[source[name].name] = dict(size=sizes[name], output_size=size,
                                                image=out_name if data is not None else source[name].stem,
                                                channel=role,
                                                converted=data is not None)
        self.images[key] = image
        return image

    def apply_maps(self, m, shader, family, emit):
        maps = self.maps[family]
        link = m.node_tree.links.new
        nodes = m.node_tree.nodes
        base = "basecolor" if "basecolor" in maps else "diffuse"
        color = self.get(family, "color", [base, "opacity"])
        if color:
            tex = texture(m, color)
            link(tex["Color"], shader.inputs["Base Color"])
            if "opacity" in maps:
                cut = nodes.new("ShaderNodeMath")
                cut.operation = "GREATER_THAN"
                cut.inputs[1].default_value = .35
                link(tex["Alpha"], cut.inputs[0])
                link(cut.outputs[0], shader.inputs["Alpha"])
            if emit:
                link(tex["Color"], shader.inputs["Emission Color"])
        normal = self.get(family, "normal", ["normal"])
        if normal:
            nm = nodes.new("ShaderNodeNormalMap")
            link(texture(m, normal)["Color"], nm.inputs["Color"])
            link(nm.outputs["Normal"], shader.inputs["Normal"])
        gloss = "roughness" if "roughness" in maps else "glossiness"
        orm = self.get(family, "orm", ["ao", gloss, "metallic"])
        if orm:
            separate = nodes.new("ShaderNodeSeparateColor")
            link(texture(m, orm)["Color"], separate.inputs["Color"])
            link(separate.outputs["Green"], shader.inputs["Roughness"])
            link(separate.outputs["Blue"], shader.inputs["Metallic"])
            if "ao" in maps:
                name = "glTF Material Output"
                group = bpy.data.node_groups.get(name)
                if not group:
                    group = bpy.data.node_groups.new(name, "ShaderNodeTree")
                    group.interface.new_socket(name="Occlusion", in_out="INPUT",
                                               socket_type="NodeSocketFloat")
                output = nodes.new("ShaderNodeGroup")
                output.node_tree = group
                link(separate.outputs["Red"], output.inputs["Occlusion"])

    def convert(self, src):
        if src in self.materials:
            return self.materials[src]
        name = src.name
        family = re.sub(r"\.\d+$", "", name)
        nodes = src.node_tree.nodes if src.node_tree else []
        original = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
        m, shader = standard("Street_" + name)
        if original:
            for field in ("Base Color", "Roughness", "Metallic", "Emission Color", "Emission Strength"):
                shader.inputs[field].default_value = original.inputs[field].default_value
        else:
            shader.inputs["Base Color"].default_value = src.diffuse_color
        if name.startswith("W2 asphalt"):
            family = "Asphalt"
        elif name.startswith("W2 paving"):
            family = "StoneFloor"
        elif name.startswith(("W2 Door_C", "W2 wall notice")):
            family = "Props"
        elif name.startswith(("Study curb", "Study pedestrian concrete", "W2 concrete wall")):
            ramps = [n for n in nodes if n.type == "VALTORGB"]
            if ramps:
                shader.inputs["Base Color"].default_value = ramps[0].color_ramp.evaluate(.55)
            shader.inputs["Roughness"].default_value = .58
        elif "glazing" in name:
            shader.inputs["Alpha"].default_value = .34
            m.surface_render_method = "BLENDED"
        emit = bool(original and original.inputs["Emission Color"].is_linked)
        if family in self.maps:
            self.apply_maps(m, shader, family, emit)
        elif any(n.type == "TEX_IMAGE" and n.image and "KB3D_NTT_" in n.image.filepath
                 for n in nodes):
            raise ValueError(f"Unmapped KitBash material {name}")
        self.records[name] = dict(family=family if family in self.maps else None,
                                  emission_from_base=emit, output=m.name)
        self.materials[src] = m
        return m

    def write_report(self, target):
        unused = {}
        for name in sorted(set(self.files) - set(self.used)):
            family, role = Path(name).stem.removeprefix("KB3D_NTT_").rsplit("_", 1)
            unused[name] = "unused family" if (family, "orm") not in self.images else {
                "diffuse": "basecolor selected", "specular": "metallic workflow",
                "height": "no displacement", "glossiness": "native roughness selected",
            }[role]
        report = dict(used=self.used, unused=unused, materials=self.records,
                      emission="Authored constants or base color, no dedicated emission files in kit")
        target.write_text(json.dumps(report, indent=2))
