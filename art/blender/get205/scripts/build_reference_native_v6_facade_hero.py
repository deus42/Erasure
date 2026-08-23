#!/usr/bin/env python3
"""Build the one-frame GET-205 v6 source-derived blue-hour facade hero."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
import zipfile
from pathlib import Path
from typing import Any, Iterable, Sequence

import bpy
import bmesh
from mathutils import Matrix, Vector


SCRIPT_DIRECTORY = Path(__file__).resolve().parent
GET204_SCRIPT_DIRECTORY = SCRIPT_DIRECTORY.parents[1] / "get204" / "scripts"
for directory in (SCRIPT_DIRECTORY, GET204_SCRIPT_DIRECTORY):
    if str(directory) not in sys.path:
        sys.path.insert(0, str(directory))

from build_full_district_rebuild import repair_source_materials, selected_building_members  # noqa: E402
from build_level0_source_catalog import (  # noqa: E402
    EXPECTED_BLENDER_VERSION,
    bounds_for,
    group_buildings,
)
from build_reference_native_v6_greybox import (  # noqa: E402
    FLOOR_HEIGHT_METERS,
    GROUND_Z,
    UNIT_METERS,
    add_box,
    add_cylinder,
    add_sphere,
    bounds_box,
    build_cafe_terrace,
    build_gate,
    build_ground,
    build_presence,
    build_terminal,
    build_transit_shelter,
    create_collection,
    create_material,
    move_to_collection,
    point_at,
    set_camera,
    tag,
    tag_legibility,
)


HERO_MANIFEST = Path("art/blender/get205/manifests/reference-native-v6-facade-hero.json")
LAYOUT_MANIFEST = Path("art/blender/get205/manifests/reference-native-v6.json")
SOURCE_TEXTURE_ARCHIVE = Path("/Volumes/Elements/Backup/Downloads/Game/Neo Tokyo 2/Textures.zip")
SOURCE_TEXTURE_ARCHIVE_SHA256 = "4ca91a0e83605c8ea0efd94225586faccf3285477094290bee3211f10d37defd"
SOURCE_EXCLUSIONS = {"StoneFloor", "Asphalt", "Grass", "TileDamage"}
SOURCE_TEXTURE_EXCLUSIONS = ("StoneFloor", "Asphalt", "Grass", "TileDamage")
BUILDING_Z = 0.12
PARCEL_ENVELOPE_INSET_LAYOUT = 0.055
BACKDROP_ENVELOPE_INSET_LAYOUT = 0.08
SOURCE_FACADE_INSET_LAYOUT = 0.04
WINDOW_LIT_FRACTION = 0.52
ROAD_PUDDLE_ROUGHNESS = 0.22
ROAD_BASE_ROUGHNESS = 0.94
LIFE_STREET_POOL_ENERGY = 155
GATE_FACADE_FILL_ENERGY = 850
TERMINAL_GROUND_RESPONSE_ENERGY = 30
THREAT_GROUND_RESPONSE_ENERGY = 50

HERO_CLUSTER_IDS = {
    "life.west-residential", "life.cafe", "life.shop", "life.mixed",
    "life.transit-corner", "life.junction-corner", "hidzu.west-south",
    "hidzu.landmark",
}

SURFACE_STYLES = {
    "weathered-concrete": {
        "dark": (0.060, 0.061, 0.062, 1.0),
        "light": (0.142, 0.140, 0.136, 1.0),
        "tint": (1.03, 1.00, 0.94, 1.0),
        "saturation": 0.38, "value": 1.08, "roughness": 0.61, "scale": 3.8,
    },
    "blackened-metal": {
        "dark": (0.038, 0.042, 0.048, 1.0),
        "light": (0.086, 0.093, 0.103, 1.0),
        "tint": (0.92, 0.97, 1.03, 1.0),
        "saturation": 0.34, "value": 1.04, "roughness": 0.36, "scale": 8.5,
    },
    "umber-brick": {
        "dark": (0.071, 0.044, 0.036, 1.0),
        "light": (0.158, 0.092, 0.066, 1.0),
        "tint": (1.10, 0.82, 0.66, 1.0),
        "saturation": 0.44, "value": 1.05, "roughness": 0.66, "scale": 13.0,
    },
    "graphite-panel": {
        "dark": (0.048, 0.044, 0.055, 1.0),
        "light": (0.112, 0.102, 0.126, 1.0),
        "tint": (0.98, 0.92, 1.05, 1.0),
        "saturation": 0.30, "value": 1.07, "roughness": 0.42, "scale": 18.0,
    },
    "oxide-panel": {
        "dark": (0.046, 0.060, 0.050, 1.0),
        "light": (0.094, 0.126, 0.099, 1.0),
        "tint": (0.88, 1.04, 0.90, 1.0),
        "saturation": 0.31, "value": 1.03, "roughness": 0.57, "scale": 6.2,
    },
    "bone-composite": {
        "dark": (0.078, 0.070, 0.055, 1.0),
        "light": (0.172, 0.151, 0.114, 1.0),
        "tint": (1.07, 0.98, 0.82, 1.0),
        "saturation": 0.25, "value": 1.10, "roughness": 0.50, "scale": 4.7,
    },
    "ribbed-industrial": {
        "dark": (0.047, 0.052, 0.058, 1.0),
        "light": (0.106, 0.117, 0.128, 1.0),
        "tint": (0.94, 0.99, 1.03, 1.0),
        "saturation": 0.28, "value": 1.02, "roughness": 0.47, "scale": 27.0,
    },
    "painted-service": {
        "dark": (0.055, 0.061, 0.043, 1.0),
        "light": (0.119, 0.132, 0.087, 1.0),
        "tint": (0.96, 1.03, 0.80, 1.0),
        "saturation": 0.30, "value": 1.04, "roughness": 0.59, "scale": 9.5,
    },
}

PARCEL_SURFACE_FAMILIES = {
    "life.west-residential": "weathered-concrete",
    "life.cafe": "umber-brick",
    "life.shop": "graphite-panel",
    "life.mixed": "bone-composite",
    "life.transit-corner": "blackened-metal",
    "life.junction-corner": "painted-service",
    "life.south-west": "ribbed-industrial",
    "life.south-market": "oxide-panel",
    "life.south-service": "umber-brick",
    "life.south-transit-west": "graphite-panel",
    "life.south-transit-east": "weathered-concrete",
    "life.south-corner": "bone-composite",
    "hidzu.west-north": "blackened-metal",
    "hidzu.west-mid": "ribbed-industrial",
    "hidzu.west-south": "graphite-panel",
    "hidzu.landmark": "blackened-metal",
    "logistics.depth-north": "weathered-concrete",
    "logistics.depth-south": "painted-service",
    "service.north": "oxide-panel",
    "service.terminal": "weathered-concrete",
    "service.mid": "umber-brick",
    "service.workshop": "ribbed-industrial",
    "service.shrine-wall": "bone-composite",
    "safehouse.workshop": "blackened-metal",
    "safehouse.home": "umber-brick",
    "safehouse.corner": "graphite-panel",
    "safehouse.service-edge": "painted-service",
}

BACKDROP_SURFACE_FAMILIES = {
    "north-west-a": "weathered-concrete",
    "north-west-b": "umber-brick",
    "north-mid": "graphite-panel",
    "north-east": "bone-composite",
    "west-a": "painted-service",
    "west-b": "ribbed-industrial",
    "east-a": "blackened-metal",
    "east-b": "oxide-panel",
    "east-c": "weathered-concrete",
}


def style_for_identity(identity: str, family: str) -> dict[str, Any]:
    style = dict(SURFACE_STYLES[family])
    digest = hashlib.sha256(f"GET205:{identity}:surface".encode()).digest()
    variation = (digest[0] / 255 - 0.5) * 0.12
    style["id"] = f"{family}-{digest.hex()[:6]}"
    style["family"] = family
    style["value"] = float(style["value"]) + variation
    style["scale"] = float(style["scale"]) * (0.88 + digest[1] / 255 * 0.24)
    return style


def surface_style_for(parcel_id: str) -> dict[str, Any]:
    return style_for_identity(parcel_id, PARCEL_SURFACE_FAMILIES[parcel_id])


def backdrop_surface_style_for(backdrop_id: str) -> dict[str, Any]:
    style = style_for_identity(f"backdrop.{backdrop_id}", BACKDROP_SURFACE_FAMILIES[backdrop_id])
    style["dark"] = tuple(float(value) * 0.20 for value in style["dark"][:3]) + (1.0,)
    style["light"] = tuple(float(value) * 0.28 for value in style["light"][:3]) + (1.0,)
    style["tint"] = (0.82, 0.84, 0.87, 1.0)
    style["saturation"] = 0.08
    style["value"] = 0.58
    return style


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build the GET-205 v6 facade hero scene")
    parser.add_argument("--repo-root", type=Path, required=True)
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    return parser.parse_args(argv)


def read_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def set_input(shader: bpy.types.Node, name: str, value: Any) -> None:
    socket = shader.inputs.get(name)
    if socket is not None:
        socket.default_value = value


def active_principled(material: bpy.types.Material) -> bpy.types.Node:
    material.use_nodes = True
    if material.node_tree is None:
        raise RuntimeError(f"material has no node tree: {material.name}")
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


def clear_principled(
    material: bpy.types.Material,
    *,
    base_color: tuple[float, float, float, float],
    roughness: float,
    metallic: float = 0.0,
    emission_color: tuple[float, float, float, float] | None = None,
    emission_strength: float = 0.0,
    coat_weight: float = 0.0,
) -> bpy.types.Material:
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    set_input(shader, "Base Color", base_color)
    set_input(shader, "Roughness", roughness)
    set_input(shader, "Metallic", metallic)
    set_input(shader, "Coat Weight", coat_weight)
    set_input(shader, "Coat Roughness", 0.08)
    if emission_color is not None:
        set_input(shader, "Emission Color", emission_color)
        set_input(shader, "Emission Strength", emission_strength)
    material.node_tree.links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    material.diffuse_color = base_color
    return material


def new_principled(
    name: str,
    *,
    base_color: tuple[float, float, float, float],
    roughness: float,
    metallic: float = 0.0,
    emission_color: tuple[float, float, float, float] | None = None,
    emission_strength: float = 0.0,
    coat_weight: float = 0.0,
) -> bpy.types.Material:
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    return clear_principled(
        material,
        base_color=base_color,
        roughness=roughness,
        metallic=metallic,
        emission_color=emission_color,
        emission_strength=emission_strength,
        coat_weight=coat_weight,
    )


def controlled_window_material(
    name: str,
    *,
    base_color: tuple[float, float, float, float],
    roughness: float,
    emission_color: tuple[float, float, float, float],
    camera_strength: float,
    glossy_strength: float,
    coat_weight: float,
) -> bpy.types.Material:
    """Keep windows readable while preventing their wet-road response from clipping."""
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()

    output = nodes.new("ShaderNodeOutputMaterial")
    visible = nodes.new("ShaderNodeBsdfPrincipled")
    reflected = nodes.new("ShaderNodeBsdfPrincipled")
    light_path = nodes.new("ShaderNodeLightPath")
    mix = nodes.new("ShaderNodeMixShader")

    for shader, strength in ((visible, camera_strength), (reflected, glossy_strength)):
        set_input(shader, "Base Color", base_color)
        set_input(shader, "Roughness", roughness)
        set_input(shader, "Coat Weight", coat_weight)
        set_input(shader, "Coat Roughness", 0.08)
        set_input(shader, "Emission Color", emission_color)
        set_input(shader, "Emission Strength", strength)

    # Glossy rays still receive a real emissive source, just at a controlled
    # strength. Direct camera/diffuse rays retain the authored window exposure.
    links.new(light_path.outputs["Is Glossy Ray"], mix.inputs[0])
    links.new(visible.outputs["BSDF"], mix.inputs[1])
    links.new(reflected.outputs["BSDF"], mix.inputs[2])
    links.new(mix.outputs["Shader"], output.inputs["Surface"])
    material.diffuse_color = base_color
    return material


def parcel_surface_material(
    style: dict[str, Any],
    role: str,
) -> bpy.types.Material:
    name = f"GET205 V6 {role} {style['id']}"
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    coordinates = nodes.new("ShaderNodeTexCoord")
    texture = nodes.new("ShaderNodeTexNoise")
    texture.noise_dimensions = "3D"
    texture.inputs["Scale"].default_value = float(style["scale"]) * (0.62 if role == "roof" else 1.0)
    texture.inputs["Detail"].default_value = 4.2
    texture.inputs["Roughness"].default_value = 0.68
    ramp = nodes.new("ShaderNodeValToRGB")
    dark = tuple(float(value) * (0.78 if role == "roof" else 1.0) for value in style["dark"][:3]) + (1.0,)
    light = tuple(float(value) * (0.82 if role == "roof" else 1.0) for value in style["light"][:3]) + (1.0,)
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = dark
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = light
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.14 if role == "facade" else 0.09
    bump.inputs["Distance"].default_value = 0.055
    set_input(shader, "Roughness", min(0.78, float(style["roughness"]) + (0.08 if role == "roof" else 0.0)))
    set_input(shader, "Metallic", 0.18 if style["family"] in {"blackened-metal", "graphite-panel", "ribbed-industrial"} else 0.05)
    set_input(shader, "Coat Weight", 0.07 if role == "facade" else 0.04)
    set_input(shader, "Coat Roughness", 0.20)
    links.new(coordinates.outputs["Generated"], texture.inputs["Vector"])
    links.new(texture.outputs["Fac"], ramp.inputs["Fac"])
    links.new(texture.outputs["Fac"], bump.inputs["Height"])
    links.new(ramp.outputs["Color"], shader.inputs["Base Color"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    material.diffuse_color = dark
    material["get205_surface_style"] = style["id"]
    material["get205_surface_family"] = style["family"]
    return material


def stage_source_textures(repo_root: Path) -> Path:
    staging_root = repo_root / "art/blender/get204/.staging/get205-v6-texture-cache"
    texture_root = staging_root / "Textures"
    sentinel = texture_root / "KB3D_NTT_WhitePanels_diffuse.jpg"
    if sentinel.is_file():
        return texture_root
    if not SOURCE_TEXTURE_ARCHIVE.is_file():
        raise RuntimeError(f"Neo Tokyo 2 texture archive is missing: {SOURCE_TEXTURE_ARCHIVE}")
    if sha256_file(SOURCE_TEXTURE_ARCHIVE) != SOURCE_TEXTURE_ARCHIVE_SHA256:
        raise RuntimeError("Neo Tokyo 2 texture archive hash drifted")
    if not sentinel.is_file():
        staging_root.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(SOURCE_TEXTURE_ARCHIVE) as archive:
            archive.extractall(staging_root)
    if not sentinel.is_file():
        raise RuntimeError("Neo Tokyo 2 staged texture extraction is incomplete")
    return texture_root


def relink_source_textures(repo_root: Path) -> list[dict[str, Any]]:
    source_texture_root = stage_source_textures(repo_root)
    repair_source_materials(bpy.data.materials, source_texture_root.parent)
    evidence = []
    for image in bpy.data.images:
        if image.source != "FILE":
            continue
        filename = Path(image.filepath).name
        if any(token in filename for token in SOURCE_TEXTURE_EXCLUSIONS):
            continue
        candidate = source_texture_root / filename
        if not candidate.is_file():
            continue
        image.filepath = str(candidate)
        image.reload()
        evidence.append({"image": image.name, "path": str(candidate)})
    if len(evidence) < 40:
        raise RuntimeError(f"only {len(evidence)} Neo Tokyo textures relinked")
    return evidence


def graded_source_material(
    source: bpy.types.Material,
    cache: dict[str, bpy.types.Material],
    style: dict[str, Any] | None = None,
) -> bpy.types.Material:
    style_id = style["id"] if style else "baseline"
    key = f"{source.name}:{style_id}"
    if key in cache:
        return cache[key]
    material = source.copy()
    material.name = f"GET205 V6 source {style_id} {source.name}"
    shader = active_principled(material)
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    # Geometry stays non-emissive in character. A minimal compression floor
    # protects texture creases while the cool world/fill supplies readability.
    emission = style["dark"] if style else (0.050, 0.053, 0.057, 1.0)
    set_input(shader, "Emission Color", tuple(float(value) * 0.34 for value in emission[:3]) + (1.0,))
    set_input(shader, "Emission Strength", 0.06)
    base_socket = shader.inputs.get("Base Color")
    incoming = next((link for link in links if link.to_socket == base_socket), None)
    if incoming is not None:
        source_output = incoming.from_socket
        links.remove(incoming)
        hue = nodes.new("ShaderNodeHueSaturation")
        hue.name = f"GET205 V6 {source.name} cool source grade"
        hue.inputs["Saturation"].default_value = float(style["saturation"]) if style else 0.36
        hue.inputs["Value"].default_value = float(style["value"]) if style else 1.02
        floor = nodes.new("ShaderNodeMixRGB")
        floor.name = f"GET205 V6 {source.name} get205_source_luminance_floor"
        floor.blend_type = "MIX"
        floor.inputs[0].default_value = 0.20 if style else 0.27
        floor.inputs[2].default_value = style["light"] if style else (0.086, 0.087, 0.089, 1.0)
        mix = nodes.new("ShaderNodeMixRGB")
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 0.30 if style else 0.10
        mix.inputs[2].default_value = style["tint"] if style else (0.90, 0.92, 0.94, 1.0)
        links.new(source_output, hue.inputs["Color"])
        links.new(hue.outputs["Color"], floor.inputs[1])
        links.new(floor.outputs["Color"], mix.inputs[1])
        links.new(mix.outputs["Color"], base_socket)
    else:
        base = shader.inputs["Base Color"].default_value
        floor_color = style["dark"] if style else (0.050, 0.052, 0.055, 1.0)
        shader.inputs["Base Color"].default_value = tuple(
            max(float(floor_color[index]), float(base[index]) * float((style or {}).get("value", 0.82)))
            for index in range(3)
        ) + (1.0,)
    roughness = shader.inputs.get("Roughness")
    if roughness is not None:
        for link in [candidate for candidate in links if candidate.to_socket == roughness]:
            links.remove(link)
        roughness.default_value = float(style["roughness"]) if style else (0.44 if "Metal" in source.name else 0.54)
    set_input(shader, "Coat Weight", 0.08)
    set_input(shader, "Coat Roughness", 0.16)
    material["get205_surface_style"] = style_id
    cache[key] = material
    return material


def source_material_floor() -> bpy.types.Material:
    material = bpy.data.materials.get("GET205 V6 get205_source_luminance_floor") or bpy.data.materials.new(
        "GET205 V6 get205_source_luminance_floor"
    )
    return clear_principled(
        material,
        base_color=(0.072, 0.076, 0.082, 1.0),
        roughness=0.46,
        metallic=0.14,
        emission_color=(0.040, 0.042, 0.046, 1.0),
        emission_strength=0.12,
        coat_weight=0.06,
    )


def structural_backing_material() -> bpy.types.Material:
    """A quiet Neo Tokyo panel treatment behind the licensed exterior skin."""
    material = bpy.data.materials.get("GET205 V6 get205_structural_backing") or bpy.data.materials.new(
        "GET205 V6 get205_structural_backing"
    )
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    texture = nodes.new("ShaderNodeTexCoord")
    brick = nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.5
    brick.offset_frequency = 2
    brick.squash = 1.0
    brick.inputs["Scale"].default_value = 7.0
    brick.inputs["Mortar Size"].default_value = 0.018
    brick.inputs["Mortar Smooth"].default_value = 0.02
    brick.inputs["Color1"].default_value = (0.050, 0.053, 0.057, 1.0)
    brick.inputs["Color2"].default_value = (0.086, 0.089, 0.094, 1.0)
    brick.inputs["Mortar"].default_value = (0.018, 0.020, 0.023, 1.0)
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.11
    bump.inputs["Distance"].default_value = 0.055
    set_input(shader, "Roughness", 0.46)
    set_input(shader, "Metallic", 0.08)
    set_input(shader, "Coat Weight", 0.08)
    set_input(shader, "Coat Roughness", 0.16)
    links.new(texture.outputs["Generated"], brick.inputs["Vector"])
    links.new(brick.outputs["Color"], shader.inputs["Base Color"])
    links.new(brick.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    material.diffuse_color = (0.058, 0.061, 0.066, 1.0)
    return material


def source_glass_material(cache: dict[str, bpy.types.Material]) -> bpy.types.Material:
    key = "__glass__"
    if key not in cache:
        cache[key] = new_principled(
            "GET205 V6 source glass",
            base_color=(0.054, 0.057, 0.061, 1.0),
            roughness=0.17,
            metallic=0.08,
            emission_color=(0.026, 0.027, 0.029, 1.0),
            emission_strength=0.10,
            coat_weight=0.38,
        )
    return cache[key]


def ads_material(
    source: bpy.types.Material,
    cache: dict[str, bpy.types.Material],
    style: dict[str, Any] | None = None,
) -> bpy.types.Material:
    style_id = style["id"] if style else "baseline"
    key = f"__ads__:{style_id}"
    if key in cache:
        return cache[key]
    material = graded_source_material(source, cache, style).copy()
    material.name = f"GET205 V6 source integrated signs {style_id}"
    shader = active_principled(material)
    # Preserve the licensed printed sign identity, but keep it reflective rather
    # than self-lit. Declared screens and HIDZU lettering own cyan emission.
    set_input(shader, "Emission Color", (0.025, 0.027, 0.030, 1.0))
    set_input(shader, "Emission Strength", 0.08)
    set_input(shader, "Roughness", 0.38)
    cache[key] = material
    return material


def assign_source_materials(
    obj: bpy.types.Object,
    mode: str,
    cache: dict[str, bpy.types.Material],
    style: dict[str, Any] | None = None,
) -> None:
    for slot in obj.material_slots:
        source = slot.material
        if source is None:
            continue
        root_name = source.name.removeprefix("GET205 V6 source ")
        slot.link = "OBJECT"
        if root_name in {"Light"}:
            # The source pack's Light material covers a large share of many
            # facades. Treating it as emissive caused the rejected cyan/orange
            # confetti. Explicit authored panes below are the only lit windows.
            slot.material = source_glass_material(cache)
        elif root_name in {"Glass", "GlassTri"}:
            slot.material = source_glass_material(cache)
        elif root_name == "Ads":
            slot.material = ads_material(source, cache, style)
        else:
            slot.material = graded_source_material(source, cache, style)
    if not obj.material_slots:
        obj.data.materials.append(parcel_surface_material(style, "facade") if style else source_material_floor())
    if style:
        obj["get205_surface_style"] = style["id"]
        obj["get205_surface_family"] = style["family"]


def tag_parcel_object(
    obj: bpy.types.Object,
    parcel_id: str,
    source_prefix: str,
    source_region_id: str | None = None,
) -> None:
    obj["get205_parcel_id"] = parcel_id
    obj["get205_source_prefix"] = source_prefix
    obj["get205_source_pack"] = "KitBash3D Neo Tokyo 2"
    obj["get205_reference_pixels_used"] = False
    if source_region_id is not None:
        obj["get205_source_region_id"] = source_region_id


def tag_backdrop_object(obj: bpy.types.Object, backdrop_id: str, source_prefix: str) -> None:
    if "get205_parcel_id" in obj:
        del obj["get205_parcel_id"]
    obj["get205_backdrop_id"] = backdrop_id
    obj["get205_source_prefix"] = source_prefix
    obj["get205_source_pack"] = "KitBash3D Neo Tokyo 2"
    obj["get205_reference_pixels_used"] = False
    obj["get205_unreachable"] = True
    obj["get205_density_contribution"] = False


def source_members_for(groups: dict[str, list[bpy.types.Object]], prefix: str) -> list[bpy.types.Object]:
    members = selected_building_members(groups[prefix], prefix, SOURCE_EXCLUSIONS)
    if prefix.startswith("Large"):
        members = [obj for obj in members if not obj.name.split(".", 1)[0].endswith("_Ads")]
    if not members:
        raise RuntimeError(f"source prefix {prefix} has no facade geometry")
    return members


def crop_mesh_to_source_region(
    obj: bpy.types.Object,
    source_region: dict[str, Any],
) -> bool:
    """Keep only source vertices inside one named Neo Tokyo building region."""
    if obj.type != "MESH" or obj.data is None:
        return False
    minimum = source_region["minimum"]
    maximum = source_region["maximum"]
    editable = bmesh.new()
    editable.from_mesh(obj.data)
    editable.verts.ensure_lookup_table()
    outside = []
    for vertex in editable.verts:
        point = obj.matrix_world @ vertex.co
        if not (
            float(minimum["x"]) <= point.x <= float(maximum["x"])
            and float(minimum["y"]) <= point.y <= float(maximum["y"])
        ):
            outside.append(vertex)
    if outside:
        bmesh.ops.delete(editable, geom=outside, context="VERTS")
    retained = bool(editable.verts) and bool(editable.faces)
    if retained:
        editable.to_mesh(obj.data)
        obj.data.update()
    editable.free()
    return retained


def crop_source_members(
    source_members: Sequence[bpy.types.Object],
    source_region: dict[str, Any],
) -> list[bpy.types.Object]:
    """Create temporary cropped members so placement math uses one building."""
    cropped = []
    for source in source_members:
        duplicate = source.copy()
        duplicate.data = source.data.copy() if source.data else None
        duplicate.parent = None
        duplicate.matrix_world = source.matrix_world.copy()
        if crop_mesh_to_source_region(duplicate, source_region):
            cropped.append(duplicate)
        elif duplicate.data is not None:
            bpy.data.meshes.remove(duplicate.data)
    if not cropped:
        raise RuntimeError(f"source region {source_region['id']} retained no Neo Tokyo geometry")
    return cropped


def duplicate_source_into_bounds(
    *,
    source_members: Sequence[bpy.types.Object],
    parcel_id: str,
    source_prefix: str,
    source_region: dict[str, Any],
    bounds: dict[str, float],
    height: float,
    z_base: float,
    rotation_degrees: float,
    mode: str,
    target: bpy.types.Collection,
    material_cache: dict[str, bpy.types.Material],
    surface_style: dict[str, Any] | None = None,
    inset_layout: float = 0.10,
) -> tuple[list[bpy.types.Object], Any]:
    region_members = crop_source_members(source_members, source_region)
    source_bounds = bounds_for(region_members)
    target_width = (float(bounds["right"]) - float(bounds["left"]) - 2 * inset_layout) * UNIT_METERS
    target_depth = (float(bounds["bottom"]) - float(bounds["top"]) - 2 * inset_layout) * UNIT_METERS
    rotation = int(rotation_degrees) % 180
    if rotation == 90:
        scale_x = target_depth / source_bounds.dimensions[0]
        scale_y = target_width / source_bounds.dimensions[1]
    else:
        scale_x = target_width / source_bounds.dimensions[0]
        scale_y = target_depth / source_bounds.dimensions[1]
    scale_z = height / source_bounds.dimensions[2]
    center_x = (float(bounds["left"]) + float(bounds["right"])) * UNIT_METERS / 2
    center_y = (float(bounds["top"]) + float(bounds["bottom"])) * UNIT_METERS / 2
    source_center = Vector((source_bounds.center[0], source_bounds.center[1], source_bounds.minimum[2]))
    transform = (
        Matrix.Translation(Vector((center_x, center_y, z_base)))
        @ Matrix.Rotation(math.radians(rotation_degrees), 4, "Z")
        @ Matrix.Diagonal((scale_x, scale_y, scale_z, 1.0))
        @ Matrix.Translation(-source_center)
    )
    created = []
    for source in region_members:
        duplicate = source.copy()
        duplicate.data = source.data.copy() if source.data else None
        duplicate.parent = None
        duplicate.name = f"GET205.V6.SOURCE.{parcel_id}.{source.name}"
        target.objects.link(duplicate)
        duplicate.matrix_world = transform @ source.matrix_world
        duplicate.hide_render = False
        duplicate.hide_viewport = False
        tag_parcel_object(duplicate, parcel_id, source_prefix, source_region["id"])
        assign_source_materials(duplicate, mode, material_cache, surface_style)
        created.append(duplicate)
    for source in region_members:
        if source.data is not None:
            bpy.data.meshes.remove(source.data)
    bpy.context.view_layer.update()
    return created, bounds_for(created)


def parcel_profile(parcel: dict[str, Any], index: int) -> dict[str, Any]:
    bounds = parcel["bounds"]
    floors = int(parcel["floors"])
    if parcel["id"] == "hidzu.landmark":
        return {
            "bodyBounds": {
                "left": bounds["left"] + 0.18,
                "top": bounds["top"] + 0.45,
                "right": bounds["right"] - 0.18,
                "bottom": bounds["bottom"] - 0.65,
            },
            "bodyHeight": 8 * FLOOR_HEIGHT_METERS,
            "totalHeight": 10 * FLOOR_HEIGHT_METERS,
            "stepped": True,
        }
    stepped = floors >= 4 and index % 2 == 1
    return {
        "bodyBounds": bounds,
        "bodyHeight": (floors - 1 if stepped else floors) * FLOOR_HEIGHT_METERS,
        "totalHeight": floors * FLOOR_HEIGHT_METERS,
        "stepped": stepped,
    }


def build_parcel_envelope(
    parcel: dict[str, Any],
    index: int,
    collection: bpy.types.Collection,
    envelope: bpy.types.Material,
    roof: bpy.types.Material,
    foreground_ids: set[str],
    surface_style: dict[str, Any],
) -> list[bpy.types.Object]:
    parcel_id = str(parcel["id"])
    bounds = parcel["bounds"]
    profile = parcel_profile(parcel, index)
    objects = []

    def add_envelope(name: str, envelope_bounds: dict[str, float], z: float, height: float, material: bpy.types.Material, inset: float) -> bpy.types.Object:
        obj = bounds_box(name, envelope_bounds, z, height, collection, material, inset_layout=inset, bevel=0.06)
        tag_parcel_object(obj, parcel_id, "source-textured-envelope")
        obj["get205_surface_style"] = surface_style["id"]
        obj["get205_surface_family"] = surface_style["family"]
        objects.append(obj)
        return obj

    if parcel_id == "hidzu.landmark":
        podium = add_envelope(
            f"GET205.V6.ENVELOPE.{parcel_id}.podium",
            bounds,
            BUILDING_Z,
            2.4 * FLOOR_HEIGHT_METERS,
            envelope,
            PARCEL_ENVELOPE_INSET_LAYOUT,
        )
        podium.visible_camera = True
        podium["get205_structural_backing"] = True
        shaft_bounds = profile["bodyBounds"]
        shaft = add_envelope(
            f"GET205.V6.ENVELOPE.{parcel_id}.shaft",
            shaft_bounds,
            BUILDING_Z + 2.4 * FLOOR_HEIGHT_METERS,
            5.6 * FLOOR_HEIGHT_METERS,
            envelope,
            0.0,
        )
        shaft.visible_camera = True
        shaft["get205_structural_backing"] = True
        crown_bounds = {
            "left": bounds["left"] + 0.48,
            "top": bounds["top"] + 0.75,
            "right": bounds["right"] - 0.48,
            "bottom": bounds["bottom"] - 1.0,
        }
        crown = add_envelope(
            f"GET205.V6.ENVELOPE.{parcel_id}.crown",
            crown_bounds,
            BUILDING_Z + 8 * FLOOR_HEIGHT_METERS,
            2 * FLOOR_HEIGHT_METERS,
            envelope,
            0.0,
        )
        crown["get205_structural_backing"] = True
        add_envelope(
            f"GET205.V6.ENVELOPE.{parcel_id}.cap",
            {
                "left": crown_bounds["left"] + 0.24,
                "top": crown_bounds["top"] + 0.24,
                "right": crown_bounds["right"] - 0.24,
                "bottom": crown_bounds["bottom"] - 0.24,
            },
            BUILDING_Z + 10 * FLOOR_HEIGHT_METERS,
            0.55,
            roof,
            0.0,
        )
        return objects

    structural_backing = add_envelope(
        f"GET205.V6.ENVELOPE.{parcel_id}.body",
        bounds,
        BUILDING_Z,
        profile["bodyHeight"],
        envelope,
        PARCEL_ENVELOPE_INSET_LAYOUT,
    )
    # The licensed crop is the exterior skin. This recessed, camera-visible
    # volume closes source openings so a valid mask cannot conceal a hollow or
    # detached-looking parcel while preserving the approved outer silhouette.
    structural_backing.visible_camera = True
    structural_backing["get205_structural_backing"] = True
    roof_inset = PARCEL_ENVELOPE_INSET_LAYOUT
    if profile["stepped"]:
        upper_step = add_envelope(
            f"GET205.V6.ENVELOPE.{parcel_id}.upper-step",
            bounds,
            BUILDING_Z + profile["bodyHeight"],
            FLOOR_HEIGHT_METERS,
            envelope,
            PARCEL_ENVELOPE_INSET_LAYOUT + 0.14,
        )
        upper_step["get205_structural_backing"] = True
        roof_inset = PARCEL_ENVELOPE_INSET_LAYOUT + 0.14
    # This exact cap restores the approved greybox silhouette; licensed source
    # roof detail sits on top without shrinking or deleting the frozen mass.
    roof_obj = add_envelope(
        f"GET205.V6.ENVELOPE.{parcel_id}.roof-mask-proxy",
        bounds,
        BUILDING_Z + profile["totalHeight"],
        0.28,
        roof,
        roof_inset,
    )
    roof_obj.visible_camera = True
    if parcel_id in foreground_ids:
        tag_legibility(roof_obj, "foregroundRoofs")
        roof_obj["get205_foreground_roof_id"] = parcel_id
    return objects


def build_source_parcel(
    parcel: dict[str, Any],
    source: dict[str, Any],
    index: int,
    groups: dict[str, list[bpy.types.Object]],
    architecture: bpy.types.Collection,
    envelope_material: bpy.types.Material,
    roof_material: bpy.types.Material,
    foreground_ids: set[str],
    material_cache: dict[str, bpy.types.Material],
) -> dict[str, Any]:
    parcel_id = str(parcel["id"])
    profile = parcel_profile(parcel, index)
    surface_style = surface_style_for(parcel_id)
    parcel_envelope = parcel_surface_material(surface_style, "facade")
    parcel_roof = parcel_surface_material(surface_style, "roof")
    build_parcel_envelope(
        parcel,
        index,
        architecture,
        parcel_envelope,
        parcel_roof,
        foreground_ids,
        surface_style,
    )
    members = source_members_for(groups, source["sourcePrefix"])
    created, placed = duplicate_source_into_bounds(
        source_members=members,
        parcel_id=parcel_id,
        source_prefix=source["sourcePrefix"],
        source_region=source["sourceRegion"],
        bounds=profile["bodyBounds"],
        height=profile["bodyHeight"],
        z_base=BUILDING_Z,
        rotation_degrees=float(source["rotationDegrees"]),
        mode=source["windowMode"],
        target=architecture,
        material_cache=material_cache,
        surface_style=surface_style,
        inset_layout=SOURCE_FACADE_INSET_LAYOUT,
    )
    return {
        "id": parcel_id,
        "sourcePrefix": source["sourcePrefix"],
        "sourceRegion": source["sourceRegion"],
        "sourceObjectCount": len(created),
        "sourceBoundsMeters": {
            "minimum": [round(float(value), 5) for value in placed.minimum],
            "maximum": [round(float(value), 5) for value in placed.maximum],
        },
        "frozenParcelBounds": parcel["bounds"],
        "frozenFloors": parcel["floors"],
        "windowMode": source["windowMode"],
        "surfaceStyle": surface_style["id"],
        "surfaceFamily": surface_style["family"],
        "surfaceEvidence": "Neo Tokyo 2 source textures plus parcel-specific material grade",
    }


def build_source_perimeter_backdrop(
    layout: dict[str, Any],
    sources: dict[str, dict[str, Any]],
    groups: dict[str, list[bpy.types.Object]],
    backdrop: bpy.types.Collection,
    material_cache: dict[str, bpy.types.Material],
    envelope_material: bpy.types.Material,
    roof_material: bpy.types.Material,
) -> list[dict[str, Any]]:
    evidence = []
    for index, mass in enumerate(layout["perimeterBackdrop"]):
        source = sources[mass["id"]]
        surface_style = backdrop_surface_style_for(mass["id"])
        backdrop_envelope = parcel_surface_material(surface_style, "facade")
        backdrop_roof = parcel_surface_material(surface_style, "roof")
        height = float(mass["floors"]) * FLOOR_HEIGHT_METERS
        structural_backing = bounds_box(
            f"GET205.V6.BACKDROP.{mass['id']}.structural-backing",
            mass["bounds"],
            BUILDING_Z,
            height,
            backdrop,
            backdrop_envelope,
            inset_layout=BACKDROP_ENVELOPE_INSET_LAYOUT,
            bevel=0.06,
        )
        structural_backing.visible_camera = True
        structural_backing["get205_structural_backing"] = True
        structural_backing["get205_surface_style"] = surface_style["id"]
        structural_backing["get205_surface_family"] = surface_style["family"]
        tag_backdrop_object(structural_backing, mass["id"], "source-textured-envelope")
        members = source_members_for(groups, source["sourcePrefix"])
        created, placed = duplicate_source_into_bounds(
            source_members=members,
            parcel_id=f"backdrop.{mass['id']}",
            source_prefix=source["sourcePrefix"],
            source_region=source["sourceRegion"],
            bounds=mass["bounds"],
            height=height,
            z_base=BUILDING_Z,
            rotation_degrees=float(source["rotationDegrees"]),
            mode=source["windowMode"],
            target=backdrop,
            material_cache=material_cache,
            surface_style=surface_style,
            inset_layout=0.06,
        )
        for obj in created:
            tag_backdrop_object(obj, mass["id"], source["sourcePrefix"])
            obj["get205_source_region_id"] = source["sourceRegion"]["id"]
        roof = bounds_box(
            f"GET205.V6.BACKDROP.{mass['id']}.roof",
            mass["bounds"],
            BUILDING_Z + height,
            0.24,
            backdrop,
            backdrop_roof,
            inset_layout=BACKDROP_ENVELOPE_INSET_LAYOUT,
            bevel=0.04,
        )
        roof.visible_camera = True
        roof["get205_surface_style"] = surface_style["id"]
        roof["get205_surface_family"] = surface_style["family"]
        tag_backdrop_object(roof, mass["id"], "source-textured-envelope")
        evidence.append({
            "id": mass["id"],
            "sourcePrefix": source["sourcePrefix"],
            "sourceRegion": source["sourceRegion"],
            "sourceObjectCount": len(created),
            "sourceBoundsMeters": {
                "minimum": [round(float(value), 5) for value in placed.minimum],
                "maximum": [round(float(value), 5) for value in placed.maximum],
            },
            "frozenBounds": mass["bounds"],
            "frozenFloors": mass["floors"],
            "windowMode": source["windowMode"],
            "surfaceStyle": surface_style["id"],
            "surfaceFamily": surface_style["family"],
        })
    return evidence


def wet_surface_material(
    name: str,
    dark: tuple[float, float, float, float],
    light: tuple[float, float, float, float],
    puddle_roughness: float,
    base_roughness: float,
    scale: float,
    roughness_noise_minimum: float = 0.22,
    roughness_noise_maximum: float = 0.66,
    specular_ior_level: float = 0.40,
    coat_weight: float = 0.10,
) -> bpy.types.Material:
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    geometry = nodes.new("ShaderNodeNewGeometry")
    macro = nodes.new("ShaderNodeTexNoise")
    macro.noise_dimensions = "3D"
    macro.inputs["Scale"].default_value = scale
    macro.inputs["Detail"].default_value = 5.0
    macro.inputs["Roughness"].default_value = 0.74
    micro = nodes.new("ShaderNodeTexNoise")
    micro.inputs["Scale"].default_value = scale * 24
    micro.inputs["Detail"].default_value = 3.0
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = dark
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = light
    rough = nodes.new("ShaderNodeMapRange")
    rough.inputs["From Min"].default_value = roughness_noise_minimum
    rough.inputs["From Max"].default_value = roughness_noise_maximum
    rough.inputs["To Min"].default_value = puddle_roughness
    rough.inputs["To Max"].default_value = base_roughness
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.22
    bump.inputs["Distance"].default_value = 0.028
    set_input(shader, "IOR", 1.47)
    set_input(shader, "Specular IOR Level", specular_ior_level)
    set_input(shader, "Coat Weight", coat_weight)
    set_input(shader, "Coat Roughness", puddle_roughness)
    set_input(shader, "Emission Color", (0.004, 0.005, 0.006, 1.0))
    set_input(shader, "Emission Strength", 0.015)
    links.new(geometry.outputs["Position"], macro.inputs["Vector"])
    links.new(geometry.outputs["Position"], micro.inputs["Vector"])
    links.new(macro.outputs["Fac"], ramp.inputs["Fac"])
    links.new(macro.outputs["Fac"], rough.inputs["Value"])
    links.new(micro.outputs["Fac"], bump.inputs["Height"])
    links.new(ramp.outputs["Color"], shader.inputs["Base Color"])
    links.new(rough.outputs["Result"], shader.inputs["Roughness"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    material.diffuse_color = dark
    return material


def create_look_materials() -> dict[str, bpy.types.Material]:
    asphalt = wet_surface_material(
        "GET205 V6 wet asphalt",
        (0.009, 0.012, 0.016, 1.0),
        (0.032, 0.036, 0.041, 1.0),
        ROAD_PUDDLE_ROUGHNESS,
        ROAD_BASE_ROUGHNESS,
        0.19,
        0.20,
        0.36,
        0.10,
        0.0,
    )
    sidewalk = wet_surface_material(
        "GET205 V6 wet sidewalk",
        (0.050, 0.055, 0.060, 1.0),
        (0.14, 0.15, 0.16, 1.0),
        0.18,
        0.55,
        0.26,
        coat_weight=0.08,
    )
    apron = wet_surface_material(
        "GET205 V6 wet mission apron",
        (0.032, 0.038, 0.045, 1.0),
        (0.090, 0.099, 0.108, 1.0),
        0.24,
        0.62,
        0.31,
        coat_weight=0.03,
    )
    restricted_apron = wet_surface_material(
        "GET205 V6 wet restricted apron",
        (0.038, 0.043, 0.050, 1.0),
        (0.105, 0.113, 0.122, 1.0),
        0.16,
        0.48,
        0.28,
        coat_weight=0.07,
    )
    empty_apron = wet_surface_material(
        "GET205 V6 subdued empty safehouse apron",
        (0.018, 0.022, 0.027, 1.0),
        (0.052, 0.058, 0.064, 1.0),
        0.34,
        0.74,
        0.22,
        coat_weight=0.015,
    )
    return {
        "foundation": new_principled(
            "GET205 V6 rough district foundation",
            base_color=(0.020, 0.025, 0.031, 1.0),
            roughness=0.68,
            coat_weight=0.04,
        ),
        "road": asphalt,
        "sidewalk": sidewalk,
        "apron": apron,
        "restricted_apron": restricted_apron,
        "empty_apron": empty_apron,
        "shadow_route": new_principled(
            "GET205 V6 dark sneak route",
            base_color=(0.012, 0.015, 0.020, 1.0),
            roughness=0.28,
            coat_weight=0.24,
        ),
        "marking": new_principled(
            "GET205 V6 wet street markings", base_color=(0.28, 0.31, 0.31, 1.0), roughness=0.32, coat_weight=0.2
        ),
        "roof": new_principled(
            "GET205 V6 roof", base_color=(0.048, 0.052, 0.058, 1.0), roughness=0.48, coat_weight=0.14,
            emission_color=(0.020, 0.021, 0.024, 1.0), emission_strength=0.10
        ),
        "envelope": new_principled(
            "GET205 V6 envelope", base_color=(0.052, 0.057, 0.063, 1.0), roughness=0.52, coat_weight=0.1,
            emission_color=(0.020, 0.021, 0.024, 1.0), emission_strength=0.10
        ),
        "structural_backing": structural_backing_material(),
        "fixture": new_principled(
            "GET205 V6 fixture", base_color=(0.07, 0.10, 0.12, 1.0), roughness=0.38, metallic=0.42
        ),
        "fixture_light": new_principled(
            "GET205 V6 fixture trim", base_color=(0.18, 0.23, 0.26, 1.0), roughness=0.31, metallic=0.56
        ),
        "fixture_dark": new_principled(
            "GET205 V6 fixture dark", base_color=(0.018, 0.029, 0.039, 1.0), roughness=0.42, metallic=0.34
        ),
        "facade_trim": new_principled(
            "GET205 V6 source-integrated facade trim", base_color=(0.12, 0.13, 0.14, 1.0),
            roughness=0.40, metallic=0.32, coat_weight=0.10
        ),
        "secondary_sign": new_principled(
            "GET205 V6 dim secondary identity",
            base_color=(0.18, 0.19, 0.18, 1.0),
            roughness=0.36,
            emission_color=(0.22, 0.23, 0.22, 1.0),
            emission_strength=0.16,
            coat_weight=0.08,
        ),
        "screen": new_principled(
            "GET205 V6 functional cyan", base_color=(0.02, 0.19, 0.29, 1.0), roughness=0.18,
            emission_color=(0.03, 0.34, 0.50, 1.0), emission_strength=0.92, coat_weight=0.32
        ),
        "screen_muted": new_principled(
            "GET205 V6 booth screen", base_color=(0.018, 0.13, 0.18, 1.0), roughness=0.18,
            emission_color=(0.02, 0.24, 0.33, 1.0), emission_strength=0.65, coat_weight=0.26
        ),
        "warning": new_principled(
            "GET205 V6 threat red", base_color=(0.32, 0.005, 0.008, 1.0), roughness=0.24,
            emission_color=(0.82, 0.005, 0.008, 1.0), emission_strength=3.8
        ),
        "warning_dark": new_principled(
            "GET205 V6 gate frame", base_color=(0.08, 0.018, 0.02, 1.0), roughness=0.4, metallic=0.42
        ),
        "presence": new_principled(
            "GET205 V6 authored presence", base_color=(0.08, 0.10, 0.12, 1.0), roughness=0.62
        ),
        "presence_light": new_principled(
            "GET205 V6 authored presence skin", base_color=(0.28, 0.22, 0.16, 1.0), roughness=0.68
        ),
        "drone": new_principled(
            "GET205 V6 Needle metal", base_color=(0.028, 0.07, 0.09, 1.0), roughness=0.24, metallic=0.72, coat_weight=0.22
        ),
        "overlay_public": create_material("GET205 V6 overlay public", (0.05, 0.42, 0.64, 1.0), 0.5),
        "overlay_private": create_material("GET205 V6 overlay private", (0.62, 0.08, 0.10, 1.0), 0.5),
        "overlay_sneak": create_material("GET205 V6 overlay sneak", (0.06, 0.34, 0.27, 1.0), 0.5),
        "overlay_anchor": create_material("GET205 V6 overlay anchor", (0.75, 0.55, 0.18, 1.0), 0.5),
    }


def build_wet_apron_surfaces(
    layout: dict[str, Any],
    ground: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    """Separate social/restricted aprons from the asphalt and sidewalk reads."""
    surfaces = {surface["id"]: surface for surface in layout["walkableSurfaces"]}
    apron_specs = (
        ("space.transit-stop-apron", materials["apron"]),
        ("space.gate-public-apron", materials["apron"]),
        ("space.gate-operations-pad", materials["restricted_apron"]),
    )
    for surface_id, material in apron_specs:
        obj = bounds_box(
            f"GET205.V6.GROUND.wet-apron.{surface_id}",
            surfaces[surface_id]["bounds"],
            0.075,
            0.045,
            ground,
            material,
            inset_layout=0.025,
            bevel=0.025,
        )
        obj["get205_ground_surface"] = "wet-apron"
        obj["get205_surface_id"] = surface_id

    cafe = next(
        fixture for fixture in layout["fixtures"]
        if fixture["id"] == "fixture.cafe-terrace"
    )
    cafe_apron = bounds_box(
        "GET205.V6.GROUND.wet-apron.cafe",
        cafe["bounds"],
        0.11,
        0.035,
        ground,
        materials["apron"],
        inset_layout=0.02,
        bevel=0.02,
    )
    cafe_apron["get205_ground_surface"] = "wet-apron"
    cafe_apron["get205_surface_id"] = "fixture.cafe-terrace"


def tone_empty_safehouse_apron(
    ground: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    for obj in ground.objects:
        if obj.name not in {
            "GET205.V6.GROUND.route.safehouse-lane",
            "GET205.V6.GROUND.space.safehouse-court",
        }:
            continue
        obj.data.materials.clear()
        obj.data.materials.append(materials["empty_apron"])
        obj["get205_ground_surface"] = "subdued-empty-safehouse-apron"


def add_area_light(
    name: str,
    location: tuple[float, float, float],
    target: tuple[float, float, float],
    color: tuple[float, float, float],
    energy: float,
    size: float,
    collection: bpy.types.Collection,
) -> bpy.types.Object:
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = color
    data.shape = "DISK"
    data.size = size
    obj = bpy.data.objects.new(name, data)
    collection.objects.link(obj)
    obj.location = location
    point_at(obj, Vector(target))
    return obj


def add_point_light(
    name: str,
    location: tuple[float, float, float],
    color: tuple[float, float, float],
    energy: float,
    radius: float,
    collection: bpy.types.Collection,
) -> bpy.types.Object:
    data = bpy.data.lights.new(name, "POINT")
    data.energy = energy
    data.color = color
    data.shadow_soft_size = radius
    obj = bpy.data.objects.new(name, data)
    collection.objects.link(obj)
    obj.location = location
    return obj


def add_text_mesh(
    name: str,
    body: str,
    location: tuple[float, float, float],
    size: float,
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    rotation: tuple[float, float, float] = (math.radians(90), 0.0, 0.0),
) -> bpy.types.Object:
    curve = bpy.data.curves.new(f"{name}.curve", "FONT")
    curve.body = body
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.size = size
    curve.extrude = 0.025
    curve.bevel_depth = 0.006
    curve.materials.append(material)
    obj = bpy.data.objects.new(name, curve)
    obj.location = location
    obj.rotation_euler = rotation
    collection.objects.link(obj)
    return obj


def build_outer_parcel_identity(
    parcel: dict[str, Any],
    index: int,
    architecture: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> dict[str, Any]:
    """Differentiate non-hero roofs and small facade identities without changing massing."""
    parcel_id = str(parcel["id"])
    style = surface_style_for(parcel_id)
    profile = parcel_profile(parcel, index)
    bounds = parcel["bounds"]
    centre_x = (float(bounds["left"]) + float(bounds["right"])) * UNIT_METERS / 2
    centre_y = (float(bounds["top"]) + float(bounds["bottom"])) * UNIT_METERS / 2
    width = (float(bounds["right"]) - float(bounds["left"])) * UNIT_METERS
    depth = (float(bounds["bottom"]) - float(bounds["top"])) * UNIT_METERS
    roof_z = BUILDING_Z + float(profile["totalHeight"]) + 0.28
    roof_material = parcel_surface_material(style, "roof")
    objects: list[bpy.types.Object] = []

    def keep(obj: bpy.types.Object, dressing: str) -> bpy.types.Object:
        tag_parcel_object(obj, parcel_id, "authored-source-integrated-roof-dressing")
        obj["get205_surface_style"] = style["id"]
        obj["get205_surface_family"] = style["family"]
        obj["get205_roof_dressing"] = dressing
        objects.append(obj)
        return obj

    dressing_index = index % 5
    if dressing_index == 0:
        for unit in (-0.42, 0.42):
            keep(add_box(
                f"GET205.V6.ROOF.{parcel_id}.ac.{unit}",
                (centre_x + unit, centre_y, roof_z + 0.28),
                (min(0.72, width * 0.22), min(0.62, depth * 0.22), 0.56),
                architecture,
                roof_material,
                bevel=0.05,
            ), "ac-bank")
    elif dressing_index == 1:
        keep(add_cylinder(
            f"GET205.V6.ROOF.{parcel_id}.tank",
            (centre_x, centre_y, roof_z + 0.34),
            min(0.42, width * 0.12, depth * 0.12),
            0.68,
            architecture,
            roof_material,
            vertices=18,
        ), "water-tank")
    elif dressing_index == 2:
        keep(add_cylinder(
            f"GET205.V6.ROOF.{parcel_id}.antenna",
            (centre_x, centre_y, roof_z + 0.52),
            0.055,
            1.04,
            architecture,
            materials["fixture_dark"],
            vertices=12,
        ), "antenna")
        keep(add_box(
            f"GET205.V6.ROOF.{parcel_id}.antenna-crossbar",
            (centre_x, centre_y, roof_z + 0.78),
            (min(0.72, width * 0.18), 0.055, 0.055),
            architecture,
            materials["fixture_dark"],
            bevel=0.015,
        ), "antenna")
    elif dressing_index == 3:
        keep(add_box(
            f"GET205.V6.ROOF.{parcel_id}.duct-a",
            (centre_x - min(0.42, width * 0.12), centre_y, roof_z + 0.24),
            (min(0.68, width * 0.20), min(0.42, depth * 0.18), 0.48),
            architecture,
            roof_material,
            bevel=0.04,
        ), "ducts")
        keep(add_box(
            f"GET205.V6.ROOF.{parcel_id}.duct-b",
            (centre_x + min(0.38, width * 0.11), centre_y, roof_z + 0.18),
            (min(0.54, width * 0.16), min(0.78, depth * 0.26), 0.36),
            architecture,
            roof_material,
            bevel=0.04,
        ), "ducts")
    else:
        keep(add_box(
            f"GET205.V6.ROOF.{parcel_id}.service-rack",
            (centre_x, centre_y, roof_z + 0.20),
            (min(1.15, width * 0.34), min(0.48, depth * 0.18), 0.40),
            architecture,
            materials["fixture_dark"],
            bevel=0.025,
        ), "service-rack")

    sign_copy = {
        "life.south-corner": "TRANSIT",
        "logistics.depth-north": "DEPOT",
        "service.north": "SERVICE",
        "safehouse.home": "WORKSHOP",
    }.get(parcel_id)
    if sign_copy:
        sign_z = min(float(parcel["floors"]) * FLOOR_HEIGHT_METERS - 0.65, 3.5)
        panel = add_box(
            f"GET205.V6.IDENTITY.{parcel_id}.panel",
            (centre_x, float(bounds["bottom"]) * UNIT_METERS + 0.15, sign_z),
            (min(1.9, width * 0.55), 0.09, 0.54),
            architecture,
            materials["fixture_dark"],
            bevel=0.025,
        )
        keep(panel, "dim-secondary-sign")
        text = add_text_mesh(
            f"GET205.V6.IDENTITY.{parcel_id}.text",
            sign_copy,
            (centre_x, float(bounds["bottom"]) * UNIT_METERS + 0.205, sign_z),
            0.24,
            materials["secondary_sign"],
            architecture,
        )
        text["get205_parcel_id"] = parcel_id
        text["get205_surface_style"] = style["id"]
        text["get205_identity_scale"] = "small-building-integrated"

    return {
        "id": parcel_id,
        "surfaceStyle": style["id"],
        "surfaceFamily": style["family"],
        "roofDressing": objects[0]["get205_roof_dressing"] if objects else None,
        "secondarySign": sign_copy,
        "authoredObjectCount": len(objects) + (1 if sign_copy else 0),
    }


def deterministic_lit(parcel_id: str, row: int, column: int) -> bool:
    # A coarse 2x2 cluster decision plus a per-pane decision gives the authored
    # 8-12% visible-frame band without an evenly sprinkled checkerboard.
    cluster = hashlib.sha256(
        f"{parcel_id}:cluster:{row // 2}:{column // 2}".encode()
    ).digest()
    pane = hashlib.sha256(f"{parcel_id}:pane:{row}:{column}".encode()).digest()
    cluster_fraction = 0.56
    return (
        cluster[0] / 255 < cluster_fraction
        and pane[1] / 255 < WINDOW_LIT_FRACTION / cluster_fraction
    )


def deterministic_warm_window(parcel_id: str, row: int, column: int, mode: str) -> bool:
    digest = hashlib.sha256(f"{parcel_id}:temperature:{row}:{column}".encode()).digest()
    neutral_fraction = {
        "warm": 0.04,
        "mixed": 0.16,
        "cold": 0.24,
        "sparse": 0.12,
    }[mode]
    return digest[2] / 255 >= neutral_fraction


def add_south_face_windows(
    parcel: dict[str, Any],
    mode: str,
    architecture: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    bounds = parcel["bounds"]
    floors = int(parcel["floors"])
    width = (bounds["right"] - bounds["left"]) * UNIT_METERS
    columns = max(1, min(5, int(width // 1.9)))
    frame_material = materials["fixture_dark"]
    warm = materials["window_warm"]
    neutral = materials["window_neutral"]
    off = materials["window_off"]
    y = bounds["bottom"] * UNIT_METERS + 0.10
    for floor in range(floors):
        z = 1.45 + floor * FLOOR_HEIGHT_METERS
        if z > floors * FLOOR_HEIGHT_METERS - 0.65:
            continue
        for column in range(columns):
            x = bounds["left"] * UNIT_METERS + width * (column + 0.5) / columns
            pane_width = min(0.98, width / columns * 0.48)
            frame = add_box(
                f"GET205.V6.WINDOW.{parcel['id']}.{floor}.{column}.recess",
                (x, y - 0.025, z),
                (pane_width + 0.16, 0.12, 0.98),
                architecture,
                frame_material,
                bevel=0.025,
            )
            tag_parcel_object(frame, parcel["id"], "facade-integrated-window-frame")
            lit = deterministic_lit(parcel["id"], floor, column)
            if mode == "sparse":
                sparse = hashlib.sha256(
                    f"{parcel['id']}:sparse:{floor}:{column}".encode()
                ).digest()
                lit = lit and sparse[3] / 255 < 0.42
            if not lit:
                pane_material = off
            else:
                pane_material = (
                    warm
                    if deterministic_warm_window(parcel["id"], floor, column, mode)
                    else neutral
                )
            pane = add_box(
                f"GET205.V6.WINDOW.{parcel['id']}.{floor}.{column}.pane",
                (x, y + 0.045, z),
                (pane_width, 0.035, 0.86),
                architecture,
                pane_material,
                bevel=0.015,
            )
            tag_parcel_object(pane, parcel["id"], "facade-integrated-window-pane")


def add_east_face_windows(
    parcel: dict[str, Any],
    mode: str,
    architecture: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    bounds = parcel["bounds"]
    floors = int(parcel["floors"])
    depth = (bounds["bottom"] - bounds["top"]) * UNIT_METERS
    columns = max(1, min(4, int(depth // 2.5)))
    x = bounds["right"] * UNIT_METERS + 0.10
    for floor in range(floors):
        z = 1.45 + floor * FLOOR_HEIGHT_METERS
        if z > floors * FLOOR_HEIGHT_METERS - 0.65:
            continue
        for column in range(columns):
            y = bounds["top"] * UNIT_METERS + depth * (column + 0.5) / columns
            pane_width = min(0.98, depth / columns * 0.46)
            frame = add_box(
                f"GET205.V6.WINDOW.{parcel['id']}.east.{floor}.{column}.recess",
                (x - 0.025, y, z),
                (0.12, pane_width + 0.16, 0.98),
                architecture,
                materials["fixture_dark"],
                bevel=0.025,
            )
            tag_parcel_object(frame, parcel["id"], "facade-integrated-window-frame")
            lit = deterministic_lit(parcel["id"], floor, column)
            pane_material = materials["window_off"]
            if mode == "sparse":
                sparse = hashlib.sha256(
                    f"{parcel['id']}:east-sparse:{floor}:{column}".encode()
                ).digest()
                lit = lit and sparse[3] / 255 < 0.42
            if lit:
                pane_material = (
                    materials["window_warm"]
                    if deterministic_warm_window(parcel["id"], floor, column, mode)
                    else materials["window_neutral"]
                )
            pane = add_box(
                f"GET205.V6.WINDOW.{parcel['id']}.east.{floor}.{column}.pane",
                (x + 0.045, y, z),
                (0.035, pane_width, 0.86),
                architecture,
                pane_material,
                bevel=0.015,
            )
            tag_parcel_object(pane, parcel["id"], "facade-integrated-window-pane")


def add_facade_relief(
    parcel: dict[str, Any],
    architecture: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    """Add restrained source-facing mullions and floor bands without changing massing."""
    bounds = parcel["bounds"]
    parcel_id = str(parcel["id"])
    floors = int(parcel["floors"])
    width = (float(bounds["right"]) - float(bounds["left"])) * UNIT_METERS
    depth = (float(bounds["bottom"]) - float(bounds["top"])) * UNIT_METERS
    centre_x = (float(bounds["left"]) + float(bounds["right"])) * UNIT_METERS / 2
    centre_y = (float(bounds["top"]) + float(bounds["bottom"])) * UNIT_METERS / 2
    trim = materials["facade_trim"]

    # Floor bands make the source facade read at the fixed 1440x900 camera.
    for floor in range(1, floors):
        z = floor * FLOOR_HEIGHT_METERS
        south = add_box(
            f"GET205.V6.RELIEF.{parcel_id}.south-band.{floor}",
            (centre_x, float(bounds["bottom"]) * UNIT_METERS + 0.13, z),
            (max(0.5, width - 0.28), 0.08, 0.10),
            architecture,
            trim,
            bevel=0.015,
        )
        tag_parcel_object(south, parcel_id, "source-integrated-facade-relief")
        east = add_box(
            f"GET205.V6.RELIEF.{parcel_id}.east-band.{floor}",
            (float(bounds["right"]) * UNIT_METERS + 0.13, centre_y, z),
            (0.08, max(0.5, depth - 0.28), 0.10),
            architecture,
            trim,
            bevel=0.015,
        )
        tag_parcel_object(east, parcel_id, "source-integrated-facade-relief")

    # A small number of full-height seams restores parcel identity without banners.
    seam_count_south = max(1, min(3, round(width / 4.8)))
    for seam in range(1, seam_count_south + 1):
        x = float(bounds["left"]) * UNIT_METERS + width * seam / (seam_count_south + 1)
        obj = add_box(
            f"GET205.V6.RELIEF.{parcel_id}.south-seam.{seam}",
            (x, float(bounds["bottom"]) * UNIT_METERS + 0.135, floors * FLOOR_HEIGHT_METERS / 2),
            (0.075, 0.075, max(0.8, floors * FLOOR_HEIGHT_METERS - 0.35)),
            architecture,
            trim,
            bevel=0.012,
        )
        tag_parcel_object(obj, parcel_id, "source-integrated-facade-relief")


def dress_facades(
    layout: dict[str, Any],
    sources: dict[str, dict[str, Any]],
    architecture: bpy.types.Collection,
    fixtures: bpy.types.Collection,
    lights: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    # Window openings, mullions, advertisements, service seams, and rooftop
    # detail remain the cropped Neo Tokyo source geometry. Duplicating a facade
    # grid here would obscure the licensed identity the source crop preserves.
    # Every parcel has a street-facing authored window layer. Sparse parcels
    # remain mostly dark, but the outer blocks now grade away from the mission
    # cluster instead of dropping to a zero-window blackout.
    south_window_ids = {parcel["id"] for parcel in layout["parcels"]}
    east_window_ids = {
        "life.west-residential", "life.cafe", "life.shop", "life.mixed",
        "life.transit-corner", "life.junction-corner", "hidzu.west-north",
        "hidzu.west-mid", "hidzu.west-south", "hidzu.landmark",
        "logistics.depth-north", "logistics.depth-south", "service.north",
        "service.shrine-wall", "safehouse.home", "safehouse.corner",
        "safehouse.service-edge",
    }
    for parcel in layout["parcels"]:
        mode = sources[parcel["id"]]["windowMode"]
        if parcel["id"] in south_window_ids:
            add_south_face_windows(parcel, mode, architecture, materials)
        if parcel["id"] in east_window_ids:
            add_east_face_windows(parcel, mode, architecture, materials)
        if parcel["id"] in south_window_ids or parcel["id"] in east_window_ids:
            add_facade_relief(parcel, architecture, materials)

    landmark = next(parcel for parcel in layout["parcels"] if parcel["id"] == "hidzu.landmark")
    band_y = landmark["bounds"]["bottom"] * UNIT_METERS + 0.14
    band = add_box(
        "GET205.V6.HIDZU.logo-band",
        (26.25 * UNIT_METERS, band_y, 18.7),
        (7.2, 0.18, 2.35),
        architecture,
        materials["hidzu_band"],
        bevel=0.05,
    )
    tag_parcel_object(band, "hidzu.landmark", "facade-integrated-identity-band")
    label = add_text_mesh(
        "GET205.V6.HIDZU.logo",
        "HIDZU",
        (26.25 * UNIT_METERS, band_y + 0.12, 18.7),
        1.05,
        materials["hidzu_logo"],
        architecture,
    )
    label["get205_parcel_id"] = "hidzu.landmark"
    label["get205_identity_scale"] = "building-integrated-band"
    add_text_mesh(
        "GET205.V6.GATE.restricted-sign",
        "RESTRICTED AREA",
        (25.45 * UNIT_METERS, 17.22 * UNIT_METERS, 2.05),
        0.34,
        materials["warning"],
        fixtures,
    )["get205_fixture_id"] = "gate.hidzu.public"

    # Soft facade-facing fills expose licensed surface detail without lifting
    # the sneak mouth or turning cyan into a district-wide color authority.
    facade_fills = [
        ("life-west", (10.5, 22.7, 5.5), (10.5, 19.6, 5.0), (1.0, 0.58, 0.30), 1800, 6.0),
        ("life-east", (18.0, 22.6, 6.5), (18.0, 19.4, 5.5), (0.94, 0.73, 0.49), 1400, 5.5),
        ("hidzu-face", (27.0, 16.8, 14.0), (26.0, 13.5, 12.0), (0.68, 0.70, 0.74), 1400, 6.0),
        ("gate", (22.6, 17.2, 4.0), (23.0, 16.3, 1.8), (1.0, 0.43, 0.18), GATE_FACADE_FILL_ENERGY, 2.4),
        ("service", (31.0, 20.0, 7.0), (29.0, 16.0, 5.0), (0.68, 0.70, 0.73), 850, 5.0),
        ("safehouse", (20.0, 32.0, 5.0), (20.0, 29.0, 3.8), (0.92, 0.68, 0.43), 360, 3.8),
    ]
    for name, location, target, color, energy, size in facade_fills:
        add_area_light(
            f"GET205.V6.FACADE-FILL.{name}",
            (location[0] * UNIT_METERS, location[1] * UNIT_METERS, location[2]),
            (target[0] * UNIT_METERS, target[1] * UNIT_METERS, target[2]),
            color,
            energy,
            size,
            lights,
        )

    for x in (5.5, 8.5, 11.5, 14.5, 18.2):
        add_area_light(
            f"GET205.V6.LIGHT.life.{x}",
            (x * UNIT_METERS, 20.72 * UNIT_METERS, 3.1),
            (x * UNIT_METERS, 22.0 * UNIT_METERS, 0.1),
            (1.0, 0.52, 0.20),
            LIFE_STREET_POOL_ENERGY,
            0.75,
            lights,
        )
    add_area_light(
        "GET205.V6.LIGHT.hidzu-band",
        (26.25 * UNIT_METERS, 15.35 * UNIT_METERS, 18.4),
        (25.0 * UNIT_METERS, 16.8 * UNIT_METERS, 0.2),
        (0.14, 0.50, 0.68),
        150,
        1.65,
        lights,
    )
    add_area_light(
        "GET205.V6.LIGHT.cafe",
        (8.55 * UNIT_METERS, 20.85 * UNIT_METERS, 2.7),
        (8.55 * UNIT_METERS, 22.3 * UNIT_METERS, 0.1),
        (1.0, 0.47, 0.17),
        460,
        1.0,
        lights,
    )
    add_area_light(
        "GET205.V6.LIGHT.transit-social-pool",
        (15.55 * UNIT_METERS, 23.55 * UNIT_METERS, 2.8),
        (15.55 * UNIT_METERS, 24.05 * UNIT_METERS, 0.1),
        (1.0, 0.58, 0.26),
        270,
        0.85,
        lights,
    )


def add_street_practicals(
    collection: bpy.types.Collection,
    lights: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    placements = [
        (11.8, 22.6, "warm"),
        (19.8, 22.5, "warm"),
        (22.1, 19.2, "warm"),
        (23.9, 17.3, "warm"),
        (22.0, 13.7, "neutral"),
    ]
    for index, (x, y, mode) in enumerate(placements):
        stem = add_cylinder(
            f"GET205.V6.PRACTICAL.{index}.stem",
            (x * UNIT_METERS, y * UNIT_METERS, 2.1),
            0.08,
            4.2,
            collection,
            materials["fixture_dark"],
            vertices=12,
        )
        stem["get205_declared_practical"] = True
        head = add_box(
            f"GET205.V6.PRACTICAL.{index}.head",
            (x * UNIT_METERS, y * UNIT_METERS, 4.18),
            (0.48, 0.34, 0.16),
            collection,
            materials["window_warm"] if mode == "warm" else materials["window_neutral"],
            bevel=0.03,
        )
        head["get205_declared_practical"] = True
        color = (1.0, 0.53, 0.22) if mode == "warm" else (0.72, 0.75, 0.78)
        add_point_light(
            f"GET205.V6.PRACTICAL.{index}.light",
            (x * UNIT_METERS, y * UNIT_METERS, 3.95),
            color,
            170 if mode == "warm" else 60,
            0.28,
            lights,
        )


def configure_scene(scene: bpy.types.Scene, camera_manifest: dict[str, Any], render: dict[str, Any]) -> bpy.types.Object:
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"
    scene.cycles.samples = int(render["samples"])
    scene.cycles.use_adaptive_sampling = bool(render["adaptiveSampling"])
    scene.cycles.adaptive_threshold = float(render["adaptiveThreshold"])
    scene.cycles.use_denoising = bool(render["denoising"])
    scene.cycles.use_light_tree = True
    scene.render.resolution_x = int(camera_manifest["width"])
    scene.render.resolution_y = int(camera_manifest["height"])
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.render.use_file_extension = True
    scene.view_settings.view_transform = render["colorManagement"]["viewTransform"]
    for look in (render["colorManagement"]["look"], "Medium High Contrast", "AgX - Medium High Contrast"):
        try:
            scene.view_settings.look = look
            break
        except TypeError:
            continue
    scene.view_settings.exposure = float(render["colorManagement"]["exposure"])
    scene.view_settings.gamma = 1.0

    addon = bpy.context.preferences.addons.get("cycles")
    if addon is None:
        raise RuntimeError("Cycles addon is unavailable")
    preferences = addon.preferences
    preferences.compute_device_type = "METAL"
    preferences.get_devices()
    metal = [device for device in preferences.devices if device.type == "METAL"]
    if not metal:
        raise RuntimeError("Metal Cycles device is unavailable")
    for device in preferences.devices:
        device.use = device.type == "METAL"

    world = bpy.data.worlds.new("GET205 V6 wet blue-black world") if scene.world is None else scene.world
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.030, 0.036, 0.044, 1.0)
    background.inputs["Strength"].default_value = 0.44

    camera_data = bpy.data.cameras.new("GET205 V6 frozen camera data")
    camera = bpy.data.objects.new("GET205 V6 frozen camera", camera_data)
    scene.collection.objects.link(camera)
    set_camera(camera, camera_manifest)
    scene.camera = camera
    camera["get205_frozen"] = True

    sun_data = bpy.data.lights.new("GET205 V6 cool moon", "SUN")
    sun_data.energy = 1.05
    sun_data.color = (0.64, 0.67, 0.71)
    sun_data.angle = math.radians(14)
    sun = bpy.data.objects.new("GET205 V6 cool moon", sun_data)
    sun.rotation_euler = (math.radians(42), math.radians(-18), math.radians(136))
    scene.collection.objects.link(sun)

    fill_data = bpy.data.lights.new("GET205 V6 readable blue fill", "AREA")
    fill_data.energy = 15000
    fill_data.color = (0.70, 0.72, 0.75)
    fill_data.shape = "DISK"
    fill_data.size = 95
    fill = bpy.data.objects.new("GET205 V6 readable blue fill", fill_data)
    fill.location = (9 * UNIT_METERS, 28 * UNIT_METERS, 74)
    point_at(fill, Vector((21 * UNIT_METERS, 18 * UNIT_METERS, 3)))
    scene.collection.objects.link(fill)
    return camera


def remove_source_catalog_datablocks(scene: bpy.types.Scene) -> None:
    current_objects = set(scene.objects)
    for old_scene in list(bpy.data.scenes):
        if old_scene != scene:
            bpy.data.scenes.remove(old_scene)
    for obj in list(bpy.data.objects):
        if obj not in current_objects:
            bpy.data.objects.remove(obj, do_unlink=True)


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    if tuple(bpy.app.version) != EXPECTED_BLENDER_VERSION:
        raise RuntimeError(f"Expected Blender 5.0.1; found {bpy.app.version_string}")
    manifest_path = repo_root / HERO_MANIFEST
    layout_path = repo_root / LAYOUT_MANIFEST
    manifest = read_json(manifest_path)
    layout = read_json(layout_path)
    source_path = repo_root / manifest["source"]["scene"]
    if Path(bpy.data.filepath).resolve() != source_path.resolve():
        raise RuntimeError(f"open the pinned source scene before building: {source_path}")
    if sha256_file(source_path) != manifest["source"]["sha256"]:
        raise RuntimeError("Neo Tokyo 2 source scene hash drifted")
    if sha256_file(layout_path) != manifest["authority"]["layoutManifest"]["sha256"]:
        raise RuntimeError("frozen v6 layout manifest hash drifted")
    if manifest["source"]["referencePixelsUsedInProduction"] is not False:
        raise RuntimeError("referencePixelsUsedInProduction must remain false")
    if manifest["mission"]["sneakMouth"]["lightSpillAllowed"] is not False:
        raise RuntimeError("lightSpillAllowed must remain false at the sneak mouth")
    if any(manifest["gates"][gate] for gate in (
        "stateBakesAllowed", "cutoutsAllowed", "mobileProfileAllowed",
        "runtimeMutationAllowed", "publicationAllowed", "commitAuthorized",
    )):
        raise RuntimeError("downstream GET-205 work remains blocked by the hero gate")

    texture_evidence = relink_source_textures(repo_root)
    source_objects = [obj for obj in bpy.data.objects if obj.type == "MESH"]
    groups = group_buildings(source_objects)
    source_by_parcel = {entry["id"]: entry for entry in manifest["parcelSources"]}
    source_by_backdrop = {entry["id"]: entry for entry in manifest["backdropSources"]}
    if set(source_by_parcel) != {parcel["id"] for parcel in layout["parcels"]}:
        raise RuntimeError("parcel source mapping does not cover the frozen layout")
    if set(source_by_backdrop) != {mass["id"] for mass in layout["perimeterBackdrop"]}:
        raise RuntimeError("backdrop source mapping does not cover the frozen perimeter")

    # Configure global illumination before source-material copies are created.
    # That avoids relying on any source-scene light or world as a hidden color
    # authority while the cropped Neo Tokyo geometry is being dressed.
    scene = bpy.data.scenes.new("GET205_REFERENCE_NATIVE_V6_FACADE_HERO")
    bpy.context.window.scene = scene
    camera = configure_scene(scene, manifest["camera"], manifest["render"])

    architecture = create_collection("GET205_V6_ARCHITECTURE")
    backdrop = create_collection("GET205_V6_PERIMETER_BACKDROP")
    ground = create_collection("GET205_V6_GROUND")
    fixtures = create_collection("GET205_V6_FIXTURES")
    presence = create_collection("GET205_V6_PRESENCE")
    overlay = create_collection("GET205_V6_ROUTE_OVERLAY")
    lights = create_collection("GET205_V6_LIGHTS")

    materials = create_look_materials()
    materials.update({
        "window_warm": controlled_window_material(
            "GET205 V6 detailed warm window", base_color=(0.18, 0.055, 0.008, 1.0), roughness=0.27,
            emission_color=(1.0, 0.30, 0.04, 1.0), camera_strength=2.80,
            glossy_strength=0.42, coat_weight=0.18
        ),
        "window_neutral": controlled_window_material(
            "GET205 V6 detailed neutral window", base_color=(0.070, 0.078, 0.086, 1.0), roughness=0.27,
            emission_color=(0.68, 0.72, 0.76, 1.0), camera_strength=1.40,
            glossy_strength=0.24, coat_weight=0.18
        ),
        "window_off": new_principled(
            "GET205 V6 detailed unlit window", base_color=(0.006, 0.012, 0.019, 1.0), roughness=0.20, coat_weight=0.24
        ),
        "hidzu_band": new_principled(
            "GET205 V6 HIDZU technology band", base_color=(0.010, 0.018, 0.026, 1.0), roughness=0.22,
            emission_color=(0.012, 0.030, 0.045, 1.0), emission_strength=0.20, coat_weight=0.3
        ),
        "hidzu_logo": new_principled(
            "GET205 V6 HIDZU logo", base_color=(0.38, 0.44, 0.48, 1.0), roughness=0.2,
            emission_color=(0.34, 0.56, 0.68, 1.0), emission_strength=0.92
        ),
        "drone_eye": new_principled(
            "GET205 V6 Needle neutral optic", base_color=(0.11, 0.12, 0.13, 1.0), roughness=0.20,
            emission_color=(0.74, 0.76, 0.78, 1.0), emission_strength=0.58, coat_weight=0.20
        ),
    })
    build_ground(layout, ground, overlay, materials)
    tone_empty_safehouse_apron(ground, materials)
    build_wet_apron_surfaces(layout, ground, materials)

    material_cache: dict[str, bpy.types.Material] = {}
    backdrop_evidence = build_source_perimeter_backdrop(
        layout,
        source_by_backdrop,
        groups,
        backdrop,
        material_cache,
        materials["structural_backing"],
        materials["roof"],
    )
    foreground_ids = set(layout["projectionPreflight"]["roofBandParcelIds"])
    source_evidence = []
    for index, parcel in enumerate(layout["parcels"]):
        source_evidence.append(build_source_parcel(
            parcel,
            source_by_parcel[parcel["id"]],
            index,
            groups,
            architecture,
            materials["structural_backing"],
            materials["roof"],
            foreground_ids,
            material_cache,
        ))
    outer_identity_evidence = [
        build_outer_parcel_identity(parcel, index, architecture, materials)
        for index, parcel in enumerate(layout["parcels"])
        if parcel["id"] not in HERO_CLUSTER_IDS
    ]

    fixture_by_id = {fixture["id"]: fixture for fixture in layout["fixtures"]}
    build_transit_shelter(fixture_by_id["fixture.transit-shelter"], fixtures, materials)
    build_cafe_terrace(fixture_by_id["fixture.cafe-terrace"], fixtures, materials)
    for fixture_id in (
        "fixture.terminal.outbound-transit",
        "fixture.terminal.cache-locker",
        "fixture.terminal.camera-loop",
    ):
        build_terminal(fixture_by_id[fixture_id], fixtures, materials)
    build_gate(layout, fixtures, materials)
    build_presence(layout, presence, materials)
    needle_eye = bpy.data.objects.get("GET205.V6.PRESENCE.presence.needle.launch.eye")
    if needle_eye is None or needle_eye.type != "MESH":
        raise RuntimeError("authored Needle optic is missing")
    needle_eye.data.materials.clear()
    needle_eye.data.materials.append(materials["drone_eye"])
    add_street_practicals(fixtures, lights, materials)
    dress_facades(layout, source_by_parcel, architecture, fixtures, lights, materials)
    overlay.hide_render = True

    # Authored mission presence only: a warm shelter practical keeps the seated
    # group readable. Needle remains visible by silhouette, not a new red cue.
    add_point_light(
        "GET205.V6.PRESENCE.transit-authored-read-light",
        (15.6 * UNIT_METERS, 24.15 * UNIT_METERS, 2.45),
        (0.96, 0.63, 0.34),
        85,
        0.18,
        lights,
    )

    # Physical response for the declared functional screens; the screen inside
    # the shadow-mouth route remains emissive geometry only, with no spill light.
    for index, (x, y) in enumerate(((17.5, 22.9), (25.2, 18.0))):
        add_point_light(
            f"GET205.V6.TERMINAL.{index}.ground-response",
            (x * UNIT_METERS, y * UNIT_METERS, 2.0),
            (0.16, 0.46, 0.64),
            TERMINAL_GROUND_RESPONSE_ENERGY,
            0.18,
            lights,
        )
    # Gate beacons are the only red source beyond restrained roof warnings.
    for index, point in enumerate(layout["gate"]["beacons"]):
        x, y = point["point"]["x"], point["point"]["y"]
        add_point_light(
            f"GET205.V6.GATE.beacon.{index}.ground-response",
            (x * UNIT_METERS, y * UNIT_METERS, 1.55),
            (0.92, 0.01, 0.012),
            THREAT_GROUND_RESPONSE_ENERGY,
            0.12,
            lights,
        )

    remove_source_catalog_datablocks(scene)
    bpy.context.view_layer.update()

    output_root = repo_root / manifest["outputs"]["root"]
    output_root.mkdir(parents=True, exist_ok=True)
    scene_path = output_root / manifest["outputs"]["scene"]
    bpy.ops.wm.save_as_mainfile(filepath=str(scene_path), compress=True)
    metadata = {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-facade-hero-build",
        "ticket": "GET-205",
        "stage": "blue-hour-facade-hero-gate",
        "blender": bpy.app.version_string,
        "manifest": {"path": str(HERO_MANIFEST), "sha256": sha256_file(manifest_path)},
        "layout": {"path": str(LAYOUT_MANIFEST), "sha256": sha256_file(layout_path)},
        "source": {
            "path": manifest["source"]["scene"],
            "sha256": sha256_file(source_path),
            "pack": manifest["source"]["pack"],
            "referencePixelsUsedInProduction": False,
            "relinkedTextureCount": len(texture_evidence),
        },
        "scene": {
            "path": str(scene_path.relative_to(repo_root)),
            "sha256": sha256_file(scene_path),
            "parcelCount": len(source_evidence),
            "backdropCount": len(backdrop_evidence),
            "sourceMeshObjectCount": sum(item["sourceObjectCount"] for item in source_evidence + backdrop_evidence),
            "sourceGeometry": True,
            "facadeAuthoring": True,
            "lookDevelopment": True,
            "stateBakes": False,
            "cutouts": False,
            "mobileProfile": False,
            "runtimeMutation": False,
            "publication": False,
            "randomAmbientPopulation": False,
        },
        "camera": manifest["camera"],
        "cameraObject": camera.name,
        "parcels": source_evidence,
        "outerParcelIdentity": outer_identity_evidence,
        "backdrops": backdrop_evidence,
        "mission": {
            "authoredPresence": manifest["mission"]["authoredPresence"],
            "sneakMouthLightSpillAllowed": False,
            "hidzuIdentity": "HIDZU",
            "restrictedSign": "RESTRICTED AREA",
        },
    }
    (output_root / "build-metadata.json").write_text(
        json.dumps(metadata, indent=2) + "\n", encoding="utf-8"
    )
    print(
        f"GET-205 v6 facade hero built: {len(source_evidence)} parcels, "
        f"{metadata['scene']['sourceMeshObjectCount']} Neo Tokyo source objects -> {scene_path}"
    )


if __name__ == "__main__":
    main()
