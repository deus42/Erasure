"""Build the approval-gated GET-205 wet blue-black Cycles hero.

The script must be launched with the accepted v3 GET-205 derivative open. It
validates the source digest, authors the blue-hour materials and lights in the
scene, saves a recoverable v4 derivative, and renders only the fixed hero view.
Production masters, foreground cutouts, and runtime assets are deliberately out
of scope until the requester accepts this frame.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any, Iterable

import bpy
from mathutils import Vector


REPO_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_MANIFEST = REPO_ROOT / "art/blender/get205/manifests/wet-blue-black-v4.json"
CAMERA_NAME = "GET204 City registered camera"
SCALE_PROOF_COLLECTION = "GET204_MISSION_DISTRICT_SCALE_PROOF"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    return parser.parse_args(argv)


def load_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def rounded(values: Iterable[float], digits: int = 7) -> list[float]:
    return [round(float(value), digits) for value in values]


def active_shader(material: bpy.types.Material) -> bpy.types.Node:
    material.use_nodes = True
    if material.node_tree is None:
        raise RuntimeError(f"Material has no node tree: {material.name}")
    shader = next(
        (node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"),
        None,
    )
    if shader is None:
        shader = material.node_tree.nodes.new("ShaderNodeBsdfPrincipled")
        output = next(
            (node for node in material.node_tree.nodes if node.type == "OUTPUT_MATERIAL"),
            None,
        ) or material.node_tree.nodes.new("ShaderNodeOutputMaterial")
        material.node_tree.links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    return shader


def set_input(shader: bpy.types.Node, name: str, value: Any) -> None:
    socket = shader.inputs.get(name)
    if socket is not None:
        socket.default_value = value


def clear_principled_material(
    material: bpy.types.Material,
    *,
    base_color: Iterable[float],
    roughness: float,
    metallic: float = 0.0,
    emission_color: Iterable[float] | None = None,
    emission_strength: float = 0.0,
    coat_weight: float = 0.0,
    coat_roughness: float = 0.1,
) -> bpy.types.Material:
    material.use_nodes = True
    if material.node_tree is None:
        raise RuntimeError(f"Material has no node tree: {material.name}")
    nodes = material.node_tree.nodes
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    set_input(shader, "Base Color", tuple(base_color))
    set_input(shader, "Roughness", roughness)
    set_input(shader, "Metallic", metallic)
    set_input(shader, "Coat Weight", coat_weight)
    set_input(shader, "Coat Roughness", coat_roughness)
    if emission_color is not None:
        set_input(shader, "Emission Color", tuple(emission_color))
        set_input(shader, "Emission Strength", emission_strength)
    material.node_tree.links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    return material


def existing_material(name: str) -> bpy.types.Material:
    material = bpy.data.materials.get(name)
    if material is None:
        raise RuntimeError(f"Expected source material is missing: {name}")
    return material


def named_material(name: str) -> bpy.types.Material:
    return bpy.data.materials.get(name) or bpy.data.materials.new(name)


def configure_ramp(
    ramp_node: bpy.types.Node,
    stops: list[tuple[float, tuple[float, float, float, float]]],
) -> None:
    ramp = ramp_node.color_ramp
    while len(ramp.elements) > 2:
        ramp.elements.remove(ramp.elements[-1])
    ramp.interpolation = "EASE"
    ramp.elements[0].position = stops[0][0]
    ramp.elements[0].color = stops[0][1]
    ramp.elements[1].position = stops[-1][0]
    ramp.elements[1].color = stops[-1][1]
    for position, color in stops[1:-1]:
        element = ramp.elements.new(position)
        element.color = color


def wet_surface_material(
    name: str,
    *,
    dark_color: tuple[float, float, float, float],
    light_color: tuple[float, float, float, float],
    puddle_roughness: float,
    base_roughness: float,
    macro_scale: float,
    micro_scale: float,
    bump_strength: float,
    bump_distance: float,
    coat_weight: float,
) -> bpy.types.Material:
    material = existing_material(name)
    material.use_nodes = True
    if material.node_tree is None:
        raise RuntimeError(f"Material has no node tree: {name}")
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()

    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    geometry = nodes.new("ShaderNodeNewGeometry")
    macro = nodes.new("ShaderNodeTexNoise")
    macro.noise_dimensions = "3D"
    macro.inputs["Scale"].default_value = macro_scale
    macro.inputs["Detail"].default_value = 3.0
    macro.inputs["Roughness"].default_value = 0.66
    macro.inputs["Distortion"].default_value = 0.24
    micro = nodes.new("ShaderNodeTexNoise")
    micro.noise_dimensions = "3D"
    micro.inputs["Scale"].default_value = micro_scale
    micro.inputs["Detail"].default_value = 5.0
    micro.inputs["Roughness"].default_value = 0.72

    base_ramp = nodes.new("ShaderNodeValToRGB")
    configure_ramp(
        base_ramp,
        [
            (0.18, dark_color),
            (0.50, tuple((dark_color[index] * 0.65 + light_color[index] * 0.35) for index in range(4))),
            (0.82, light_color),
        ],
    )
    roughness_ramp = nodes.new("ShaderNodeValToRGB")
    configure_ramp(
        roughness_ramp,
        [
            (0.32, (puddle_roughness,) * 3 + (1.0,)),
            (0.43, (puddle_roughness * 1.12,) * 3 + (1.0,)),
            (0.47, (base_roughness * 0.72,) * 3 + (1.0,)),
            (0.58, (base_roughness,) * 3 + (1.0,)),
        ],
    )
    roughness_ramp.color_ramp.interpolation = "LINEAR"
    micro_color_ramp = nodes.new("ShaderNodeValToRGB")
    configure_ramp(
        micro_color_ramp,
        [
            (0.18, (0.70, 0.72, 0.74, 1.0)),
            (0.50, (0.86, 0.88, 0.90, 1.0)),
            (0.82, (0.98, 0.99, 1.0, 1.0)),
        ],
    )
    micro_color_ramp.color_ramp.interpolation = "LINEAR"
    base_micro_mix = nodes.new("ShaderNodeMixRGB")
    base_micro_mix.blend_type = "MULTIPLY"
    base_micro_mix.inputs[0].default_value = 0.32
    micro_roughness = nodes.new("ShaderNodeMapRange")
    micro_roughness.interpolation_type = "SMOOTHERSTEP"
    micro_roughness.inputs["From Min"].default_value = 0.0
    micro_roughness.inputs["From Max"].default_value = 1.0
    micro_roughness.inputs["To Min"].default_value = 0.0
    micro_roughness.inputs["To Max"].default_value = 0.040
    roughness_add = nodes.new("ShaderNodeMath")
    roughness_add.operation = "ADD"
    roughness_add.use_clamp = True
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = bump_distance

    set_input(shader, "Metallic", 0.0)
    set_input(shader, "IOR", 1.47)
    set_input(shader, "Specular IOR Level", 0.58)
    set_input(shader, "Coat Weight", coat_weight)
    set_input(shader, "Coat Roughness", puddle_roughness)

    links.new(geometry.outputs["Position"], macro.inputs["Vector"])
    links.new(geometry.outputs["Position"], micro.inputs["Vector"])
    links.new(macro.outputs["Fac"], base_ramp.inputs["Fac"])
    links.new(macro.outputs["Fac"], roughness_ramp.inputs["Fac"])
    links.new(micro.outputs["Fac"], micro_color_ramp.inputs["Fac"])
    links.new(base_ramp.outputs["Color"], base_micro_mix.inputs[1])
    links.new(micro_color_ramp.outputs["Color"], base_micro_mix.inputs[2])
    links.new(micro.outputs["Fac"], micro_roughness.inputs["Value"])
    links.new(roughness_ramp.outputs["Color"], roughness_add.inputs[0])
    links.new(micro_roughness.outputs["Result"], roughness_add.inputs[1])
    links.new(micro.outputs["Fac"], bump.inputs["Height"])
    links.new(base_micro_mix.outputs["Color"], shader.inputs["Base Color"])
    links.new(roughness_add.outputs["Value"], shader.inputs["Roughness"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    return material


def grade_source_material(
    name: str,
    *,
    tint: tuple[float, float, float, float],
    tint_strength: float,
    saturation: float,
    value: float,
    roughness_range: tuple[float, float],
    fallback_base: tuple[float, float, float, float],
    fallback_metallic: float | None = None,
    coat_weight: float = 0.08,
) -> bpy.types.NodeSocket | None:
    material = existing_material(name)
    shader = active_shader(material)
    if material.node_tree is None:
        raise RuntimeError(f"Material has no node tree: {name}")
    nodes = material.node_tree.nodes
    links = material.node_tree.links

    base_socket = shader.inputs["Base Color"]
    incoming_base = next((link for link in links if link.to_socket == base_socket), None)
    graded_output: bpy.types.NodeSocket | None = None
    if incoming_base is not None:
        source_output = incoming_base.from_socket
        links.remove(incoming_base)
        hue = nodes.new("ShaderNodeHueSaturation")
        hue.name = f"GET205 v4 {name} desaturate"
        hue.inputs["Saturation"].default_value = saturation
        hue.inputs["Value"].default_value = value
        hue.inputs["Fac"].default_value = 1.0
        mix = nodes.new("ShaderNodeMixRGB")
        mix.name = f"GET205 v4 {name} cool multiply"
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = tint_strength
        mix.inputs[2].default_value = tint
        links.new(source_output, hue.inputs["Color"])
        links.new(hue.outputs["Color"], mix.inputs[1])
        links.new(mix.outputs["Color"], base_socket)
        graded_output = mix.outputs["Color"]
    else:
        base_socket.default_value = fallback_base

    roughness_socket = shader.inputs["Roughness"]
    incoming_roughness = next(
        (link for link in links if link.to_socket == roughness_socket),
        None,
    )
    if incoming_roughness is not None:
        source_output = incoming_roughness.from_socket
        links.remove(incoming_roughness)
        remap = nodes.new("ShaderNodeMapRange")
        remap.name = f"GET205 v4 {name} wet roughness"
        remap.interpolation_type = "SMOOTHERSTEP"
        remap.inputs["From Min"].default_value = 0.0
        remap.inputs["From Max"].default_value = 1.0
        remap.inputs["To Min"].default_value = roughness_range[0]
        remap.inputs["To Max"].default_value = roughness_range[1]
        links.new(source_output, remap.inputs["Value"])
        links.new(remap.outputs["Result"], roughness_socket)
    else:
        roughness_socket.default_value = sum(roughness_range) / 2

    if fallback_metallic is not None and not shader.inputs["Metallic"].is_linked:
        shader.inputs["Metallic"].default_value = fallback_metallic
    set_input(shader, "Coat Weight", coat_weight)
    set_input(shader, "Coat Roughness", roughness_range[0])
    return graded_output


def replace_material_users(
    source: bpy.types.Material,
    replacement: bpy.types.Material,
) -> int:
    replacements = 0
    for obj in bpy.data.objects:
        for slot in obj.material_slots:
            if slot.material == source:
                slot.material = replacement
                replacements += 1
    return replacements


def assign_window_variants() -> dict[str, list[str]]:
    source = existing_material("Light")
    variants = {
        "active": clear_principled_material(
            named_material("GET205 v4 window amber active"),
            base_color=(0.18, 0.040, 0.006, 1.0),
            roughness=0.16,
            emission_color=(1.0, 0.45, 0.15, 1.0),
            emission_strength=4.0,
            coat_weight=0.10,
            coat_roughness=0.08,
        ),
        "dim": clear_principled_material(
            named_material("GET205 v4 window amber dim"),
            base_color=(0.055, 0.018, 0.004, 1.0),
            roughness=0.20,
            emission_color=(0.72, 0.26, 0.055, 1.0),
            emission_strength=0.9,
            coat_weight=0.08,
            coat_roughness=0.10,
        ),
        "off": clear_principled_material(
            named_material("GET205 v4 window off"),
            base_color=(0.004, 0.012, 0.022, 1.0),
            roughness=0.14,
            coat_weight=0.16,
            coat_roughness=0.07,
        ),
    }
    assignments: dict[str, list[str]] = {key: [] for key in variants}
    source_users = sorted(
        {
            obj.name
            for obj in bpy.data.objects
            if any(slot.material == source for slot in obj.material_slots)
        }
    )
    for object_name in source_users:
        obj = bpy.data.objects[object_name]
        bucket = int(hashlib.sha256(object_name.encode("utf-8")).hexdigest()[:8], 16) % 10
        state = "active" if bucket < 6 else "dim" if bucket < 8 else "off"
        for slot in obj.material_slots:
            if slot.material == source:
                slot.material = variants[state]
        assignments[state].append(object_name)
    return assignments


def assign_glass_window_variants() -> dict[str, Any]:
    source = existing_material("Glass")
    variants = {
        "active": clear_principled_material(
            named_material("GET205 v4 glass window amber active"),
            base_color=(0.018, 0.022, 0.021, 1.0),
            roughness=0.13,
            emission_color=(1.0, 0.48, 0.17, 1.0),
            emission_strength=0.34,
            coat_weight=0.22,
            coat_roughness=0.055,
        ),
        "dim": clear_principled_material(
            named_material("GET205 v4 glass window amber dim"),
            base_color=(0.006, 0.012, 0.016, 1.0),
            roughness=0.12,
            emission_color=(0.55, 0.20, 0.045, 1.0),
            emission_strength=0.075,
            coat_weight=0.26,
            coat_roughness=0.05,
        ),
        "off": source,
    }
    active_clusters = {
        "cluster.logistics.landmark",
        "cluster.logistics.threshold",
        "cluster.public.kiosk",
        "cluster.public.market",
        "cluster.public.transit",
        "cluster.safehouse.home",
        "cluster.service.workshop",
    }
    assignments: dict[str, Any] = {
        "componentCounts": {key: 0 for key in variants},
        "objects": {},
    }
    source_users = sorted(
        {
            obj.name
            for obj in bpy.data.objects
            if any(slot.material == source for slot in obj.material_slots)
        }
    )
    for object_name in source_users:
        obj = bpy.data.objects[object_name]
        cluster_id = str(obj.get("get204_cluster_id", ""))
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        mesh = obj.data
        slot_indices: dict[str, int] = {}
        for state, material in variants.items():
            existing_index = next(
                (index for index, candidate in enumerate(mesh.materials) if candidate == material),
                None,
            )
            if existing_index is None:
                mesh.materials.append(material)
                existing_index = len(mesh.materials) - 1
            slot_indices[state] = existing_index

        parents = list(range(len(mesh.vertices)))

        def find(value: int) -> int:
            while parents[value] != value:
                parents[value] = parents[parents[value]]
                value = parents[value]
            return value

        def union(left: int, right: int) -> None:
            left_root = find(left)
            right_root = find(right)
            if left_root != right_root:
                parents[right_root] = left_root

        for edge in mesh.edges:
            union(int(edge.vertices[0]), int(edge.vertices[1]))
        polygons_by_component: dict[int, list[bpy.types.MeshPolygon]] = {}
        vertices_by_component: dict[int, set[int]] = {}
        for polygon in mesh.polygons:
            if not polygon.vertices:
                continue
            root = find(int(polygon.vertices[0]))
            polygons_by_component.setdefault(root, []).append(polygon)
            vertices_by_component.setdefault(root, set()).update(int(index) for index in polygon.vertices)

        object_counts = {key: 0 for key in variants}
        for root, polygons in polygons_by_component.items():
            world_points = [
                obj.matrix_world @ mesh.vertices[index].co
                for index in vertices_by_component[root]
            ]
            minimum = Vector(tuple(min(point[axis] for point in world_points) for axis in range(3)))
            maximum = Vector(tuple(max(point[axis] for point in world_points) for axis in range(3)))
            dimensions = maximum - minimum
            fingerprint = (
                f"{object_name}|{rounded(minimum, 5)}|{rounded(maximum, 5)}|"
                f"{len(world_points)}|{len(polygons)}"
            )
            bucket = int(hashlib.sha256(fingerprint.encode("utf-8")).hexdigest()[:8], 16) % 100
            is_large = max(float(value) for value in dimensions) > 6.0
            active_cutoff = 14 if cluster_id in active_clusters else 6
            if is_large:
                active_cutoff = 0
            state = "active" if bucket < active_cutoff else "dim" if bucket < 30 else "off"
            for polygon in polygons:
                polygon.material_index = slot_indices[state]
            object_counts[state] += 1
            assignments["componentCounts"][state] += 1
        assignments["objects"][object_name] = object_counts
    return assignments


def author_ground_materials() -> list[str]:
    authored = []
    surfaces = [
        (
            "GET204 City restrained asphalt",
            (0.006, 0.017, 0.032, 1.0),
            (0.035, 0.065, 0.095, 1.0),
            0.025,
            0.26,
            0.32,
            4.5,
            0.07,
            0.018,
            0.34,
        ),
        (
            "GET204 City asphalt repair",
            (0.005, 0.014, 0.026, 1.0),
            (0.032, 0.055, 0.075, 1.0),
            0.035,
            0.24,
            0.38,
            4.0,
            0.07,
            0.022,
            0.28,
        ),
        (
            "GET204 City damp concrete",
            (0.016, 0.032, 0.052, 1.0),
            (0.080, 0.110, 0.140, 1.0),
            0.045,
            0.29,
            0.28,
            4.6,
            0.065,
            0.018,
            0.24,
        ),
        (
            "GET204 City inhabited block paving",
            (0.015, 0.030, 0.045, 1.0),
            (0.090, 0.110, 0.120, 1.0),
            0.055,
            0.32,
            0.34,
            5.2,
            0.08,
            0.020,
            0.20,
        ),
        (
            "GET204 City patched alley",
            (0.005, 0.015, 0.028, 1.0),
            (0.040, 0.065, 0.085, 1.0),
            0.035,
            0.26,
            0.30,
            3.8,
            0.075,
            0.020,
            0.24,
        ),
        (
            "GET204 City worn curb",
            (0.020, 0.035, 0.050, 1.0),
            (0.110, 0.120, 0.120, 1.0),
            0.060,
            0.34,
            0.40,
            5.0,
            0.06,
            0.016,
            0.16,
        ),
        (
            "GET204 City road marking",
            (0.035, 0.040, 0.041, 1.0),
            (0.24, 0.22, 0.17, 1.0),
            0.075,
            0.36,
            0.45,
            6.0,
            0.055,
            0.010,
            0.12,
        ),
    ]
    for (
        name,
        dark,
        light,
        puddle_roughness,
        base_roughness,
        macro_scale,
        micro_scale,
        bump_strength,
        bump_distance,
        coat_weight,
    ) in surfaces:
        wet_surface_material(
            name,
            dark_color=dark,
            light_color=light,
            puddle_roughness=puddle_roughness,
            base_roughness=base_roughness,
            macro_scale=macro_scale,
            micro_scale=micro_scale,
            bump_strength=bump_strength,
            bump_distance=bump_distance,
            coat_weight=coat_weight,
        )
        authored.append(name)

    clear_principled_material(
        existing_material("GET204 City rain puddle"),
        base_color=(0.004, 0.016, 0.035, 1.0),
        roughness=0.020,
        coat_weight=0.55,
        coat_roughness=0.025,
    )
    authored.append("GET204 City rain puddle")
    clear_principled_material(
        existing_material("GET204 City sidewalk seams"),
        base_color=(0.005, 0.014, 0.025, 1.0),
        roughness=0.30,
        coat_weight=0.10,
        coat_roughness=0.12,
    )
    authored.append("GET204 City sidewalk seams")
    clear_principled_material(
        existing_material("GET204 City drain metal"),
        base_color=(0.004, 0.009, 0.014, 1.0),
        roughness=0.20,
        metallic=0.82,
        coat_weight=0.12,
        coat_roughness=0.08,
    )
    authored.append("GET204 City drain metal")
    return authored


def author_facade_materials() -> list[str]:
    profiles = {
        "BlackPanels": ((0.13, 0.24, 0.38, 1.0), 0.58, 0.38, 0.78, (0.014, 0.028, 0.047, 1.0), 0.72),
        "BlackPanelsLong": ((0.12, 0.24, 0.39, 1.0), 0.60, 0.36, 0.76, (0.014, 0.027, 0.045, 1.0), 0.74),
        "BrownPanels": ((0.14, 0.25, 0.38, 1.0), 0.56, 0.22, 0.72, (0.032, 0.047, 0.062, 1.0), 0.62),
        "DecorGPanels": ((0.15, 0.29, 0.44, 1.0), 0.52, 0.30, 0.74, (0.032, 0.055, 0.078, 1.0), 0.58),
        "MetalBlack": ((0.11, 0.23, 0.40, 1.0), 0.60, 0.42, 0.84, (0.011, 0.025, 0.045, 1.0), 0.88),
        "MetalPanels": ((0.15, 0.29, 0.47, 1.0), 0.54, 0.46, 0.86, (0.020, 0.040, 0.066, 1.0), 0.86),
        "MetalStriated": ((0.13, 0.27, 0.43, 1.0), 0.58, 0.42, 0.84, (0.016, 0.033, 0.057, 1.0), 0.84),
        "Panels": ((0.17, 0.31, 0.47, 1.0), 0.50, 0.40, 0.82, (0.045, 0.065, 0.085, 1.0), 0.78),
        "Props": ((0.14, 0.26, 0.40, 1.0), 0.52, 0.34, 0.80, (0.028, 0.047, 0.068, 1.0), 0.28),
        "SolarPanels": ((0.06, 0.22, 0.44, 1.0), 0.60, 0.18, 0.52, (0.007, 0.028, 0.066, 1.0), 0.72),
        "Tar": ((0.11, 0.22, 0.34, 1.0), 0.44, 0.22, 0.62, (0.006, 0.016, 0.029, 1.0), 0.18),
        "WhitePanels": ((0.24, 0.38, 0.55, 1.0), 0.42, 0.46, 0.90, (0.140, 0.180, 0.220, 1.0), 0.56),
    }
    authored = []
    for name, (tint, strength, saturation, value, fallback, metallic) in profiles.items():
        grade_source_material(
            name,
            tint=tint,
            tint_strength=strength,
            saturation=saturation,
            value=value,
            roughness_range=(0.18, 0.48),
            fallback_base=fallback,
            fallback_metallic=metallic,
            coat_weight=0.12,
        )
        authored.append(name)

    ads = existing_material("Ads")
    graded_ads = grade_source_material(
        "Ads",
        tint=(0.16, 0.25, 0.34, 1.0),
        tint_strength=0.48,
        saturation=0.30,
        value=0.22,
        roughness_range=(0.20, 0.36),
        fallback_base=(0.015, 0.025, 0.035, 1.0),
        fallback_metallic=0.0,
        coat_weight=0.10,
    )
    ads_shader = active_shader(ads)
    emission_socket = ads_shader.inputs.get("Emission Color")
    if emission_socket is not None and ads.node_tree is not None:
        for link in list(ads.node_tree.links):
            if link.to_socket == emission_socket:
                ads.node_tree.links.remove(link)
        if graded_ads is not None:
            ads.node_tree.links.new(graded_ads, emission_socket)
        else:
            emission_socket.default_value = (0.04, 0.06, 0.08, 1.0)
    set_input(ads_shader, "Emission Strength", 0.42)
    authored.append("Ads")

    clear_principled_material(
        existing_material("Glass"),
        base_color=(0.006, 0.018, 0.040, 1.0),
        roughness=0.10,
        coat_weight=0.34,
        coat_roughness=0.045,
    )
    clear_principled_material(
        existing_material("GlassTri"),
        base_color=(0.003, 0.013, 0.025, 1.0),
        roughness=0.12,
        metallic=0.30,
        coat_weight=0.30,
        coat_roughness=0.055,
    )
    authored.extend(["Glass", "GlassTri"])
    return authored


def author_semantic_materials() -> dict[str, Any]:
    cyan = clear_principled_material(
        existing_material("GET204 City device cyan"),
        base_color=(0.002, 0.080, 0.13, 1.0),
        roughness=0.16,
        metallic=0.10,
        emission_color=(0.012, 0.52, 0.78, 1.0),
        emission_strength=8.5,
        coat_weight=0.16,
        coat_roughness=0.05,
    )
    identity_cyan = clear_principled_material(
        existing_material("GET205 identity technology cyan"),
        base_color=(0.003, 0.090, 0.14, 1.0),
        roughness=0.18,
        metallic=0.16,
        emission_color=(0.014, 0.44, 0.64, 1.0),
        emission_strength=6.2,
        coat_weight=0.14,
        coat_roughness=0.06,
    )
    amber = clear_principled_material(
        existing_material("GET204 City sodium practical"),
        base_color=(0.16, 0.030, 0.003, 1.0),
        roughness=0.18,
        emission_color=(1.0, 0.42, 0.12, 1.0),
        emission_strength=5.5,
        coat_weight=0.08,
        coat_roughness=0.06,
    )
    threat = clear_principled_material(
        existing_material("GET204 City threat crimson"),
        base_color=(0.12, 0.0015, 0.001, 1.0),
        roughness=0.20,
        emission_color=(0.90, 0.004, 0.002, 1.0),
        emission_strength=5.5,
        coat_weight=0.10,
        coat_roughness=0.06,
    )
    identity_bone = clear_principled_material(
        existing_material("GET205 identity bone lettering"),
        base_color=(0.32, 0.34, 0.34, 1.0),
        roughness=0.24,
        metallic=0.30,
        emission_color=(0.18, 0.22, 0.24, 1.0),
        emission_strength=0.24,
        coat_weight=0.12,
        coat_roughness=0.08,
    )
    civic_source = existing_material("GET205 identity civic amber")
    civic_bone = clear_principled_material(
        named_material("GET205 v4 identity civic bone"),
        base_color=(0.18, 0.21, 0.22, 1.0),
        roughness=0.28,
        metallic=0.24,
        emission_color=(0.08, 0.11, 0.12, 1.0),
        emission_strength=0.18,
        coat_weight=0.10,
        coat_roughness=0.10,
    )
    replaced_civic_slots = replace_material_users(civic_source, civic_bone)
    clear_principled_material(
        existing_material("GET205 identity mount"),
        base_color=(0.003, 0.008, 0.014, 1.0),
        roughness=0.22,
        metallic=0.78,
        coat_weight=0.12,
        coat_roughness=0.07,
    )
    clear_principled_material(
        existing_material("GET204 City service teal"),
        base_color=(0.008, 0.032, 0.040, 1.0),
        roughness=0.34,
        metallic=0.18,
        coat_weight=0.08,
        coat_roughness=0.12,
    )
    return {
        "deviceCyan": cyan.name,
        "identityCyan": identity_cyan.name,
        "practicalAmber": amber.name,
        "threatRed": threat.name,
        "identityBone": identity_bone.name,
        "civicAmberSlotsRetired": replaced_civic_slots,
    }


def configure_world(scene: bpy.types.Scene, color: Iterable[float]) -> None:
    world = scene.world or bpy.data.worlds.new("GET205 v4 blue-black world")
    scene.world = world
    world.use_nodes = True
    if world.node_tree is None:
        raise RuntimeError("World node tree is unavailable")
    nodes = world.node_tree.nodes
    links = world.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputWorld")
    background = nodes.new("ShaderNodeBackground")
    background.inputs["Color"].default_value = tuple(color)
    background.inputs["Strength"].default_value = 0.34
    links.new(background.outputs["Background"], output.inputs["Surface"])
    world.color = tuple(color)[:3]


def configure_lights() -> list[dict[str, Any]]:
    records = []
    for obj in bpy.data.objects:
        if obj.type != "LIGHT":
            continue
        light = obj.data
        if obj.name == "GET204 City upper-left key":
            light.type = "SUN"
            light.energy = 1.45
            light.color = (0.38, 0.57, 0.90)
            light.angle = math.radians(4.5)
        elif obj.name == "GET204 City cool institutional fill":
            light.type = "AREA"
            light.energy = 9000.0
            light.color = (0.22, 0.43, 0.72)
            light.shape = "DISK"
            light.size = 95.0
        elif ".light." in obj.name:
            light.energy = 300.0
            light.color = (1.0, 0.46, 0.17)
            if hasattr(light, "shadow_soft_size"):
                light.shadow_soft_size = 0.85
        elif ".practical." in obj.name:
            light.energy = 210.0
            light.color = (1.0, 0.38, 0.10)
            if hasattr(light, "shadow_soft_size"):
                light.shadow_soft_size = 0.65
        elif obj.name == "GET204.CITY.contact-stall.public.light":
            light.energy = 135.0
            light.color = (1.0, 0.34, 0.08)
            if hasattr(light, "shadow_soft_size"):
                light.shadow_soft_size = 0.55
        records.append(
            {
                "name": obj.name,
                "type": light.type,
                "energy": round(float(light.energy), 4),
                "color": rounded(light.color),
                "location": rounded(obj.location),
            }
        )
    return records


def configure_cycles(scene: bpy.types.Scene, render: dict[str, Any]) -> list[dict[str, Any]]:
    scene.render.engine = str(render["engine"])
    addon = bpy.context.preferences.addons.get("cycles")
    if addon is None:
        raise RuntimeError("Cycles addon is unavailable")
    preferences = addon.preferences
    preferences.compute_device_type = str(render["computeDevice"])
    preferences.get_devices()
    devices = []
    metal_enabled = False
    for device in preferences.devices:
        device.use = device.type == str(render["computeDevice"])
        metal_enabled = metal_enabled or bool(device.use)
        devices.append({"name": device.name, "type": device.type, "use": bool(device.use)})
    if not metal_enabled:
        raise RuntimeError(f"No {render['computeDevice']} Cycles device is available")

    scene.cycles.device = "GPU"
    scene.cycles.samples = int(render["samples"])
    scene.cycles.use_adaptive_sampling = bool(render["adaptiveSampling"])
    scene.cycles.adaptive_threshold = float(render["adaptiveThreshold"])
    scene.cycles.use_denoising = bool(render["denoising"])
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 6
    scene.cycles.transmission_bounces = 4
    scene.cycles.transparent_max_bounces = 4
    scene.cycles.use_light_tree = True
    scene.render.use_persistent_data = True
    scene.render.film_transparent = bool(render["transparentFilm"])
    scene.view_settings.view_transform = str(render["colorManagement"]["viewTransform"])
    scene.view_settings.look = str(render["colorManagement"]["look"])
    scene.view_settings.exposure = float(render["colorManagement"]["exposure"])
    return devices


def point_at(obj: bpy.types.Object, target: Vector) -> None:
    obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()


def aim_registered_camera(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    entry: dict[str, Any],
) -> None:
    unit = 3.0
    tile_width = 64.0
    elevation = math.radians(float(entry["elevationDegrees"]))
    zoom = float(entry["renderZoom"])
    pixels_per_meter = (tile_width / 2.0) * math.sqrt(2.0) / unit
    follow_offset_pixels = 80.0
    layout_follow_offset = follow_offset_pixels / (
        pixels_per_meter * zoom * math.sin(elevation) * math.sqrt(2.0) * unit
    )
    target_layout = entry["targetLayout"]
    target = Vector(
        (
            (float(target_layout["x"]) - layout_follow_offset) * unit,
            (float(target_layout["y"]) - layout_follow_offset) * unit,
            4.0,
        )
    )
    azimuth = math.radians(float(entry["azimuthDegrees"]))
    direction = Vector(
        (
            math.cos(elevation) * math.cos(azimuth),
            math.cos(elevation) * math.sin(azimuth),
            math.sin(elevation),
        )
    )
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = int(entry["height"]) / (pixels_per_meter * zoom)
    camera.location = target + direction * 780.0
    point_at(camera, target)
    camera.scale.x = -abs(camera.scale.x)
    scene.camera = camera
    scene.render.resolution_x = int(entry["width"])
    scene.render.resolution_y = int(entry["height"])
    scene.render.resolution_percentage = 100
    scene.render.pixel_aspect_x = 1.0
    scene.render.pixel_aspect_y = 1.0
    bpy.context.view_layer.update()


def cluster_geometry_snapshot() -> dict[str, Any]:
    grouped: dict[str, list[dict[str, Any]]] = {}
    for obj in bpy.data.objects:
        cluster_id = obj.get("get204_cluster_id")
        if not cluster_id:
            continue
        record: dict[str, Any] = {
            "name": obj.name,
            "type": obj.type,
            "matrixWorld": rounded(value for row in obj.matrix_world for value in row),
        }
        if obj.type == "MESH":
            record.update(
                {
                    "vertices": len(obj.data.vertices),
                    "edges": len(obj.data.edges),
                    "polygons": len(obj.data.polygons),
                }
            )
        grouped.setdefault(str(cluster_id), []).append(record)
    for records in grouped.values():
        records.sort(key=lambda record: str(record["name"]))
    payload = json.dumps(grouped, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return {
        "clusterCount": len(grouped),
        "clusterIds": sorted(grouped),
        "sha256": hashlib.sha256(payload).hexdigest(),
    }


def hidden_scale_proof_objects() -> list[bpy.types.Object]:
    return [
        obj
        for obj in bpy.context.scene.objects
        if any(collection.name == SCALE_PROOF_COLLECTION for collection in obj.users_collection)
    ]


def render_hero(
    scene: bpy.types.Scene,
    view: dict[str, Any],
    output_root: Path,
) -> Path:
    output = output_root / str(view["output"])
    output.parent.mkdir(parents=True, exist_ok=True)
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    scene.render.filepath = str(output)
    hidden = hidden_scale_proof_objects()
    prior = {obj.name: bool(obj.hide_render) for obj in hidden}
    for obj in hidden:
        obj.hide_render = True
    try:
        bpy.ops.render.render(write_still=True)
    finally:
        for obj in hidden:
            obj.hide_render = prior[obj.name]
    return output


def main() -> None:
    args = parse_args()
    manifest_path = args.manifest.resolve()
    manifest = load_json(manifest_path)
    if manifest["stage"] != "blue-hour-hero-approval":
        raise RuntimeError("The v4 builder is approval-gated to the blue-hour hero stage")
    gates = manifest["gates"]
    if any(
        bool(gates[key])
        for key in (
            "productionMastersAllowed",
            "foregroundCutoutsAllowed",
            "runtimeMutationAllowed",
        )
    ):
        raise RuntimeError("Hero builder refuses a manifest that enables production publication")
    views = manifest["camera"]["views"]
    if len(views) != 1 or views[0]["id"] != "blue-hour-hero":
        raise RuntimeError("Hero builder accepts exactly one blue-hour hero view")

    expected_source = (REPO_ROOT / manifest["source"]["scene"]).resolve()
    current_source = Path(bpy.data.filepath).resolve()
    if current_source != expected_source:
        raise RuntimeError(f"Open the accepted v3 scene first: {expected_source}")
    actual_source_sha = sha256(current_source)
    if actual_source_sha != manifest["source"]["sha256"]:
        raise RuntimeError(
            f"Accepted v3 scene hash mismatch: expected {manifest['source']['sha256']}, "
            f"got {actual_source_sha}"
        )

    before_geometry = cluster_geometry_snapshot()
    if before_geometry["clusterCount"] != int(manifest["source"]["preservedBuildingCount"]):
        raise RuntimeError(
            f"Expected {manifest['source']['preservedBuildingCount']} building clusters, "
            f"found {before_geometry['clusterCount']}"
        )

    scene = bpy.context.scene
    devices = configure_cycles(scene, manifest["render"])
    configure_world(scene, manifest["palette"]["world"])
    ground_materials = author_ground_materials()
    facade_materials = author_facade_materials()
    semantic_materials = author_semantic_materials()
    window_assignments = assign_window_variants()
    glass_window_assignments = assign_glass_window_variants()
    light_records = configure_lights()

    matte = existing_material("GET205 atmospheric surround")
    clear_principled_material(
        matte,
        base_color=tuple(manifest["palette"]["world"]),
        roughness=0.72,
    )
    substrate = existing_material("GET204 City district substrate")
    clear_principled_material(
        substrate,
        base_color=(0.002, 0.006, 0.011, 1.0),
        roughness=0.44,
        coat_weight=0.08,
        coat_roughness=0.14,
    )

    camera = bpy.data.objects.get(CAMERA_NAME)
    if camera is None or camera.type != "CAMERA":
        raise RuntimeError(f"Registered camera is missing: {CAMERA_NAME}")
    view = views[0]
    aim_registered_camera(scene, camera, view)

    after_geometry = cluster_geometry_snapshot()
    if after_geometry != before_geometry:
        raise RuntimeError("Material/lighting authoring changed registered building geometry")

    output_root = REPO_ROOT / manifest["output"]["root"]
    scene_path = output_root / manifest["output"]["scene"]
    scene_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(scene_path), compress=True)
    hero_path = render_hero(scene, view, output_root)

    metadata = {
        "schemaVersion": 1,
        "id": manifest["id"],
        "stage": manifest["stage"],
        "manifest": str(manifest_path.relative_to(REPO_ROOT)),
        "source": {
            "scene": str(expected_source.relative_to(REPO_ROOT)),
            "sha256": actual_source_sha,
            "sourcePack": manifest["source"]["sourcePack"],
            "geometryOwner": manifest["source"]["geometryOwner"],
        },
        "geometry": before_geometry,
        "camera": {
            "name": camera.name,
            "view": view,
            "matrixWorld": rounded(value for row in camera.matrix_world for value in row),
            "orthoScale": round(float(camera.data.ortho_scale), 7),
        },
        "render": {
            **manifest["render"],
            "devices": devices,
        },
        "materials": {
            "ground": ground_materials,
            "facades": facade_materials,
            "semantic": semantic_materials,
            "windowAssignments": window_assignments,
            "glassWindowAssignments": glass_window_assignments,
        },
        "lights": light_records,
        "cleanupStatus": "fingerprinted-not-applied-before-public-crossing-hero-approval",
        "cleanupFingerprints": [],
        "peopleBakedIntoPlate": False,
        "hero": {
            "path": str(hero_path.relative_to(REPO_ROOT)),
            "sha256": sha256(hero_path),
            "bytes": hero_path.stat().st_size,
        },
        "scene": {
            "path": str(scene_path.relative_to(REPO_ROOT)),
            "sha256": sha256(scene_path),
            "bytes": scene_path.stat().st_size,
        },
        "gates": manifest["gates"],
        "prohibited": manifest["prohibited"],
    }
    metadata_path = output_root / manifest["output"]["metadata"]
    metadata_path.write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(
        "GET-205 wet blue-black v4 hero complete: "
        f"{hero_path} ({metadata['hero']['sha256']})"
    )


if __name__ == "__main__":
    main()
