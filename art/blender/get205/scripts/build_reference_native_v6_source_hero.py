#!/usr/bin/env python3
"""Dress the accepted GET-205 v6 Phase A source scene for the blue-hour hero."""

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


SCRIPT_DIRECTORY = Path(__file__).resolve().parent
if str(SCRIPT_DIRECTORY) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIRECTORY))

import build_reference_native_v6_facade_hero as legacy  # noqa: E402
from build_reference_native_v6_greybox import UNIT_METERS, add_box, point_at  # noqa: E402


HERO_MANIFEST = Path("art/blender/get205/manifests/reference-native-v6-source-hero.json")
LAYOUT_MANIFEST = Path("art/blender/get205/manifests/reference-native-v6.json")
PHASE_A_COLLECTION = "GET205_V6_SOURCE_ARCHITECTURE"
CLUTTER_COLLECTION = "GET205_V6_SOURCE_HERO_CLUTTER"
LIGHT_COLLECTION = "GET205_V6_SOURCE_HERO_LIGHTS"
ATMOSPHERE_COLLECTION = "GET205_V6_SOURCE_HERO_ATMOSPHERE"
WINDOW_COLLECTION = "GET205_V6_SOURCE_HERO_WINDOWS"
GROUND_Z = 0.12


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build the GET-205 v6 source blue-hour hero")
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


def source_objects(scene: bpy.types.Scene) -> list[bpy.types.Object]:
    return [
        obj for obj in scene.objects
        if obj.type == "MESH" and bool(obj.get("get205_source_architecture"))
    ]


def source_geometry_snapshot(scene: bpy.types.Scene) -> dict[str, Any]:
    objects = source_objects(scene)
    vertices = 0
    triangles = 0
    transforms = hashlib.sha256()
    for obj in sorted(objects, key=lambda candidate: candidate.name):
        vertices += len(obj.data.vertices)
        obj.data.calc_loop_triangles()
        triangles += len(obj.data.loop_triangles)
        transforms.update(obj.name.encode())
        transforms.update(repr(tuple(tuple(float(value) for value in row) for row in obj.matrix_world)).encode())
        transforms.update(str(len(obj.data.vertices)).encode())
        transforms.update(str(len(obj.data.polygons)).encode())
    return {
        "objects": len(objects),
        "vertices": vertices,
        "triangles": triangles,
        "transformAndTopologySha256": transforms.hexdigest(),
        "phaseAProvenanceSha256": str(scene.get("get205_provenance_sha256", "")),
    }


def remove_previous_derived_collections(scene: bpy.types.Scene) -> None:
    for name in (CLUTTER_COLLECTION, LIGHT_COLLECTION, ATMOSPHERE_COLLECTION, WINDOW_COLLECTION):
        collection = bpy.data.collections.get(name)
        if collection is None:
            continue
        for obj in list(collection.all_objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.collections.remove(collection)
    for obj in list(scene.objects):
        if obj.type == "LIGHT" and obj.name.startswith("GET205 Phase A"):
            bpy.data.objects.remove(obj, do_unlink=True)


def create_collection(scene: bpy.types.Scene, name: str) -> bpy.types.Collection:
    collection = bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    return collection


def material(name: str, **kwargs: Any) -> bpy.types.Material:
    return legacy.new_principled(name, **kwargs)


def configure_render(scene: bpy.types.Scene, manifest: dict[str, Any]) -> None:
    render = manifest["render"]
    scene.name = "GET205_REFERENCE_NATIVE_V6_SOURCE_HERO"
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"
    scene.cycles.samples = int(render["samples"])
    scene.cycles.use_adaptive_sampling = bool(render["adaptiveSampling"])
    scene.cycles.adaptive_threshold = float(render["adaptiveThreshold"])
    scene.cycles.use_denoising = bool(render["denoising"])
    scene.cycles.use_light_tree = True
    scene.render.resolution_x = int(manifest["camera"]["width"])
    scene.render.resolution_y = int(manifest["camera"]["height"])
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.view_settings.view_transform = render["colorManagement"]["viewTransform"]
    for look in (render["colorManagement"]["look"], "Medium High Contrast"):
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

    if scene.world is None:
        scene.world = bpy.data.worlds.new("GET205 V6 source hero world")
    world = scene.world
    world.name = "GET205 V6 source hero wet blue-black world"
    world.use_nodes = True
    nodes = world.node_tree.nodes
    links = world.node_tree.links
    background = nodes.get("Background")
    output = nodes.get("World Output")
    background.inputs["Color"].default_value = (0.008, 0.010, 0.014, 1.0)
    background.inputs["Strength"].default_value = 0.36
    for node in list(nodes):
        if node.type == "PRINCIPLED_VOLUME":
            nodes.remove(node)
    if output.inputs["Volume"].is_linked:
        for link in list(output.inputs["Volume"].links):
            links.remove(link)


def assign_material(obj: bpy.types.Object, value: bpy.types.Material) -> None:
    obj.data.materials.clear()
    obj.data.materials.append(value)


def configure_ground_and_fixtures(scene: bpy.types.Scene) -> dict[str, bpy.types.Material]:
    materials = legacy.create_look_materials()
    road_shader = legacy.active_principled(materials["road"])
    legacy.set_input(road_shader, "Coat Weight", 0.10)
    legacy.set_input(road_shader, "Coat Roughness", 0.16)
    for node in materials["road"].node_tree.nodes:
        if node.type == "MAP_RANGE":
            node.inputs["To Min"].default_value = 0.17
            node.inputs["To Max"].default_value = 0.76
    screen_shader = legacy.active_principled(materials["screen"])
    legacy.set_input(screen_shader, "Emission Strength", 1.45)
    muted_screen_shader = legacy.active_principled(materials["screen_muted"])
    legacy.set_input(muted_screen_shader, "Emission Strength", 0.90)
    for obj in scene.objects:
        if obj.type != "MESH":
            continue
        name = obj.name
        if name.startswith("GET205.V6.GROUND.foundation"):
            assign_material(obj, materials["foundation"])
        elif ".GROUND.gate-crosswalk." in name:
            assign_material(obj, materials["marking"])
        elif ".GROUND.sidewalk." in name:
            assign_material(obj, materials["sidewalk"])
        elif ".GROUND.route.sneak-seam" in name:
            assign_material(obj, materials["shadow_route"])
            obj["get205_legibility_category"] = "sneakMouth" if name.endswith("sneak-seam-a") else ""
        elif name in {
            "GET205.V6.GROUND.route.safehouse-lane",
            "GET205.V6.GROUND.space.safehouse-court",
        }:
            assign_material(obj, materials["empty_apron"])
        elif name.startswith("GET205.V6.GROUND.road.") or ".GROUND.route." in name:
            assign_material(obj, materials["road"])
        elif ".GROUND.space.gate-operations-pad" in name:
            assign_material(obj, materials["restricted_apron"])
        elif ".GROUND.space." in name:
            assign_material(obj, materials["apron"])

        if ".FIXTURE." in name or ".GATE." in name:
            if name.endswith(".screen") or "timetable-screen" in name:
                assign_material(obj, materials["screen"])
            elif ".booth-window." in name:
                assign_material(obj, materials["screen_muted"])
            elif ".beacon." in name and name.endswith(".light"):
                assign_material(obj, materials["warning"])
            elif ".barrier-arm." in name:
                assign_material(obj, materials["warning_dark"])
            elif "cafe.awning" in name:
                assign_material(obj, materials["secondary_sign"])
            elif obj.get("get205_fixture_id"):
                assign_material(obj, materials["fixture_dark"])

    hidzu_face = material(
        "GET205 V6 HIDZU source hero cyan face",
        base_color=(0.025, 0.18, 0.24, 1.0), roughness=0.23,
        emission_color=(0.06, 0.52, 0.68, 1.0), emission_strength=1.55,
        coat_weight=0.22,
    )
    hidzu_dark = material(
        "GET205 V6 HIDZU source hero dark steel",
        base_color=(0.018, 0.028, 0.038, 1.0), roughness=0.34, metallic=0.58,
        coat_weight=0.16,
    )
    for obj in scene.objects:
        component = obj.get("get205_hidzu_component")
        if obj.type not in {"MESH", "FONT"} or not component:
            continue
        if component in {"extruded-letters", "hex-mark", "unit-plates"}:
            if obj.type == "MESH":
                assign_material(obj, hidzu_face)
            else:
                obj.data.materials.clear()
                obj.data.materials.append(hidzu_face)
        elif obj.type == "MESH":
            assign_material(obj, hidzu_dark)
        else:
            obj.data.materials.clear()
            obj.data.materials.append(hidzu_dark)
    return materials


def tune_source_surfaces(scene: bpy.types.Scene) -> dict[str, Any]:
    tuned_materials = set()
    for obj in source_objects(scene):
        for slot in obj.material_slots:
            source = slot.material
            if source is None or source.name in tuned_materials or not source.use_nodes:
                continue
            tuned_materials.add(source.name)
            shader = next((node for node in source.node_tree.nodes if node.type == "BSDF_PRINCIPLED"), None)
            if shader is None:
                continue
            legacy.set_input(shader, "Emission Strength", 0.14)
            legacy.set_input(shader, "Coat Weight", 0.10)
            legacy.set_input(shader, "Coat Roughness", 0.20)
            floor = source.node_tree.nodes.get(f"GET205 V6 {source.name} get205_source_luminance_floor")
            if floor is not None and floor.type == "MIX_RGB":
                floor.inputs[0].default_value = max(float(floor.inputs[0].default_value), 0.23)
    return {"materialCount": len(tuned_materials), "mode": "cool-readable-source-textures"}


def apply_source_surface_identity(
    scene: bpy.types.Scene,
    config: dict[str, Any],
) -> dict[str, Any]:
    applied = []
    for override in config["parcelToneOverrides"]:
        parcel_id = str(override["parcelId"])
        tint = tuple(float(value) for value in override["tint"])
        mix_amount = float(override["mix"])
        accent_tint = tuple(float(value) for value in override["accentTint"])
        accent_mix = float(override["accentMix"])
        accent_modulo = int(override["accentModulo"])
        roughness_value = float(override["roughness"])
        if not 0.0 < mix_amount < 0.5 or not 0.0 < accent_mix < 0.5:
            raise RuntimeError(f"source surface identity mix is out of bounds: {parcel_id}")
        if accent_modulo < 2:
            raise RuntimeError(f"source surface identity accent modulo is invalid: {parcel_id}")
        if not 0.08 <= roughness_value <= 0.85:
            raise RuntimeError(f"source surface identity roughness is out of bounds: {parcel_id}")
        objects = [
            obj for obj in source_objects(scene)
            if str(obj.get("get205_parcel_id", "")) == parcel_id
        ]
        if not objects:
            raise RuntimeError(f"source surface identity parcel is missing: {parcel_id}")
        material_cache: dict[str, bpy.types.Material] = {}
        accent_materials = 0
        for obj in objects:
            for slot in obj.material_slots:
                source = slot.material
                if source is None:
                    continue
                if source.name not in material_cache:
                    accent = int(hashlib.sha256(source.name.encode()).hexdigest()[:8], 16) % accent_modulo == 0
                    selected_tint = accent_tint if accent else tint
                    selected_mix = accent_mix if accent else mix_amount
                    if accent:
                        accent_materials += 1
                    derived = source.copy()
                    derived.name = f"GET205 V6 identity {parcel_id} {source.name}"
                    if derived.use_nodes:
                        shader = next(
                            (node for node in derived.node_tree.nodes if node.type == "BSDF_PRINCIPLED"),
                            None,
                        )
                        if shader is not None:
                            base = shader.inputs.get("Base Color")
                            incoming = next(
                                (link for link in derived.node_tree.links if link.to_socket == base),
                                None,
                            )
                            if incoming is not None:
                                source_output = incoming.from_socket
                                derived.node_tree.links.remove(incoming)
                                identity_mix = derived.node_tree.nodes.new("ShaderNodeMixRGB")
                                identity_mix.name = f"GET205 V6 {parcel_id} source identity tint"
                                identity_mix.blend_type = "MIX"
                                identity_mix.inputs[0].default_value = selected_mix
                                identity_mix.inputs[2].default_value = selected_tint
                                derived.node_tree.links.new(source_output, identity_mix.inputs[1])
                                derived.node_tree.links.new(identity_mix.outputs["Color"], base)
                            elif base is not None:
                                existing = tuple(float(value) for value in base.default_value)
                                base.default_value = tuple(
                                    existing[index] * (1.0 - selected_mix) + selected_tint[index] * selected_mix
                                    for index in range(4)
                                )
                            roughness = shader.inputs.get("Roughness")
                            if roughness is not None:
                                for link in list(roughness.links):
                                    derived.node_tree.links.remove(link)
                                roughness.default_value = roughness_value
                    derived["get205_surface_identity_parcel"] = parcel_id
                    material_cache[source.name] = derived
                slot.link = "OBJECT"
                slot.material = material_cache[source.name]
        if not material_cache:
            raise RuntimeError(f"source surface identity changed no materials: {parcel_id}")
        applied.append({
            "parcelId": parcel_id,
            "purpose": override["purpose"],
            "mix": mix_amount,
            "tint": tint,
            "accentMix": accent_mix,
            "accentTint": accent_tint,
            "accentModulo": accent_modulo,
            "accentMaterialCount": accent_materials,
            "roughness": roughness_value,
            "objectCount": len(objects),
            "materialCount": len(material_cache),
        })
    return {
        "mode": "bounded-source-material-identity-tints",
        "appliedParcelCount": len(applied),
        "applied": applied,
    }


def window_material(name: str, warm: bool) -> bpy.types.Material:
    if warm:
        return material(
            name,
            base_color=(0.30, 0.14, 0.03, 1.0), roughness=0.26,
            emission_color=(1.0, 0.52, 0.085, 1.0), emission_strength=1.06,
            coat_weight=0.18,
        )
    return material(
        name,
        base_color=(0.17, 0.19, 0.20, 1.0), roughness=0.25,
        emission_color=(0.68, 0.74, 0.76, 1.0), emission_strength=1.1,
        coat_weight=0.18,
    )


def configure_existing_source_windows(
    scene: bpy.types.Scene,
    manifest: dict[str, Any],
    collection: bpy.types.Collection,
) -> dict[str, Any]:
    # Only source-window-mesh-instances-bounded-relief may author residential windows. This
    # intentionally cannot create a facade grid or a camera-facing proxy.
    windows = manifest["phaseC"]["windows"]
    if windows["geometryAuthority"] != "source-window-mesh-instances-bounded-relief":
        raise RuntimeError("source hero windows must use existing source window meshes")
    candidates = [
        obj for obj in source_objects(scene)
        if not obj.hide_render
        and ("_Glass" in str(obj.get("get205_source_object", obj.name)) or "_Glass" in obj.name)
    ]
    by_parcel: dict[str, list[bpy.types.Object]] = {}
    for obj in candidates:
        by_parcel.setdefault(str(obj.get("get205_parcel_id")), []).append(obj)
    selected_parcels = {
        "life.cafe", "life.shop", "life.mixed", "life.transit-corner",
        "life.junction-corner", "hidzu.west-mid", "hidzu.west-south",
        "service.north", "life.south-market", "life.west-residential",
        "life.south-west", "safehouse.corner", "hidzu.west-north",
    }
    warm_material = window_material("GET205 V6 source windows warm clustered", True)
    neutral_material = window_material("GET205 V6 source windows cold-white clustered", False)
    dark_material = bpy.data.materials.get("GET205 V6 source glass")
    if dark_material is None:
        raise RuntimeError("Phase A source glass material is missing")
    dark_material.use_nodes = True
    glass_nodes = dark_material.node_tree.nodes
    glass_links = dark_material.node_tree.links
    glass_nodes.clear()
    glass_output = glass_nodes.new("ShaderNodeOutputMaterial")
    glass_transparent = glass_nodes.new("ShaderNodeBsdfTransparent")
    glass_transparent.inputs["Color"].default_value = (0.55, 0.62, 0.70, 1.0)
    glass_surface = glass_nodes.new("ShaderNodeBsdfPrincipled")
    glass_surface.inputs["Base Color"].default_value = (0.018, 0.025, 0.033, 1.0)
    glass_surface.inputs["Roughness"].default_value = 0.15
    legacy.set_input(glass_surface, "Coat Weight", 0.34)
    legacy.set_input(glass_surface, "Coat Roughness", 0.12)
    glass_mix = glass_nodes.new("ShaderNodeMixShader")
    glass_mix.inputs[0].default_value = 0.18
    glass_links.new(glass_transparent.outputs["BSDF"], glass_mix.inputs[1])
    glass_links.new(glass_surface.outputs["BSDF"], glass_mix.inputs[2])
    glass_links.new(glass_mix.outputs["Shader"], glass_output.inputs["Surface"])
    selected = []
    for parcel_id, parcel_objects in by_parcel.items():
        ordered = sorted(
            parcel_objects,
            key=lambda obj: (
                str(obj.get("get205_source_role")) != "raw-source-street-skin",
                obj.name,
            ),
        )
        for obj in ordered:
            assign_material(obj, dark_material)
        if parcel_id not in selected_parcels or not ordered:
            continue
        is_neutral = parcel_id == "service.north"
        chosen = (
            min(ordered, key=lambda obj: float(obj.dimensions.x * obj.dimensions.y * obj.dimensions.z))
            if parcel_id == "hidzu.west-north"
            else ordered[0]
        )
        instance = chosen.copy()
        instance.data = chosen.data.copy()
        instance.name = f"GET205.V6.SOURCE-WINDOW.{parcel_id}.{len(selected):02d}"
        collection.objects.link(instance)
        camera = bpy.data.objects.get("GET205 V6 frozen camera")
        if camera is None:
            raise RuntimeError("frozen camera is required to register source window relief")
        matrix = instance.matrix_world.copy()
        toward_camera = (camera.location - matrix.translation).normalized()
        matrix.translation += toward_camera * 0.36
        instance.matrix_world = matrix
        instance.hide_render = False
        instance.visible_camera = True
        assign_material(instance, neutral_material if is_neutral else warm_material)
        instance["get205_window_authority"] = "source-window-mesh-instances-bounded-relief"
        instance["get205_source_architecture"] = False
        instance["get205_window_cluster"] = "cold-white" if is_neutral else "warm"
        instance["get205_source_window_object"] = chosen.name
        instance["get205_source_pack"] = "KitBash3D Neo Tokyo 2"
        instance["get205_source_window_relief_meters"] = 0.36
        selected.append({
            "parcelId": parcel_id,
            "object": instance.name,
            "sourceObject": chosen.name,
            "mode": instance["get205_window_cluster"],
            "reliefMeters": 0.36,
        })
    return {
        "geometryAuthority": windows["geometryAuthority"],
        "candidateObjects": len(candidates),
        "selectedObjects": len(selected),
        "selected": selected,
        "warmObjects": len([item for item in selected if item["mode"] == "warm"]),
        "coldWhiteObjects": len([item for item in selected if item["mode"] == "cold-white"]),
        "cyanResidentialWindowObjects": 0,
        "generatedWindowGridObjects": 0,
    }


def tag_clutter(obj: bpy.types.Object, declaration: dict[str, Any]) -> bpy.types.Object:
    obj["get205_clutter_id"] = declaration["id"]
    obj["get205_clutter_category"] = declaration["category"]
    obj["get205_clutter_purpose"] = declaration["purpose"]
    obj["get205_clutter_provenance"] = declaration["provenance"]
    obj["get205_collision_authority"] = "none-visual-public-realm"
    return obj


def add_cylinder(
    name: str,
    position: tuple[float, float, float],
    radius: float,
    height: float,
    collection: bpy.types.Collection,
    value: bpy.types.Material,
    vertices: int = 12,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=height, location=position)
    obj = bpy.context.object
    obj.name = name
    for owner in list(obj.users_collection):
        owner.objects.unlink(obj)
    collection.objects.link(obj)
    obj.data.materials.append(value)
    return obj


def add_wire(
    declaration: dict[str, Any],
    collection: bpy.types.Collection,
    value: bpy.types.Material,
) -> list[bpy.types.Object]:
    points = declaration["endpoints"]
    start = Vector((points[0]["x"] * UNIT_METERS, points[0]["y"] * UNIT_METERS, points[0]["z"]))
    end = Vector((points[1]["x"] * UNIT_METERS, points[1]["y"] * UNIT_METERS, points[1]["z"]))
    middle = (start + end) * 0.5
    middle.z -= 0.38
    curve = bpy.data.curves.new(f"{declaration['id']}.curve", "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 2
    curve.bevel_depth = 0.026
    curve.bevel_resolution = 2
    spline = curve.splines.new("POLY")
    spline.points.add(2)
    for point, coordinate in zip(spline.points, (start, middle, end), strict=True):
        point.co = (*coordinate, 1.0)
    curve.materials.append(value)
    obj = bpy.data.objects.new(f"GET205.V6.CLUTTER.{declaration['id']}", curve)
    collection.objects.link(obj)
    tag_clutter(obj, declaration)
    return [obj]


def add_secondary_sign(
    declaration: dict[str, Any],
    collection: bpy.types.Collection,
    body_material: bpy.types.Material,
    face_material: bpy.types.Material,
) -> list[bpy.types.Object]:
    pos = declaration["position"]
    size = declaration["size"]
    center = (
        pos["x"] * UNIT_METERS,
        pos["y"] * UNIT_METERS,
        pos["z"] + size["z"] / 2,
    )
    dimensions = (size["x"] * UNIT_METERS, size["y"] * UNIT_METERS, size["z"])
    box = add_box(
        f"GET205.V6.CLUTTER.{declaration['id']}.box",
        center,
        dimensions,
        collection,
        body_material,
        bevel=0.035,
    )
    tag_clutter(box, declaration)
    text = legacy.add_text_mesh(
        f"GET205.V6.CLUTTER.{declaration['id']}.copy",
        declaration["copy"],
        (center[0], center[1] - dimensions[1] / 2 - 0.035, center[2]),
        min(dimensions[0] * 0.14, dimensions[2] * 0.68),
        face_material,
        collection,
        rotation=(math.radians(90), 0.0, 0.0),
    )
    tag_clutter(text, declaration)
    return [box, text]


def build_clutter(
    manifest: dict[str, Any],
    collection: bpy.types.Collection,
) -> dict[str, Any]:
    dark = material(
        "GET205 V6 public-realm dark metal",
        base_color=(0.025, 0.036, 0.045, 1.0), roughness=0.42, metallic=0.45,
        coat_weight=0.12,
    )
    painted = material(
        "GET205 V6 public-realm painted",
        base_color=(0.10, 0.12, 0.13, 1.0), roughness=0.48, metallic=0.16,
        coat_weight=0.08,
    )
    awning = material(
        "GET205 V6 cafe awning muted",
        base_color=(0.16, 0.055, 0.035, 1.0), roughness=0.62,
    )
    foliage = material(
        "GET205 V6 planter foliage",
        base_color=(0.025, 0.075, 0.052, 1.0), roughness=0.78,
    )
    dim_sign = material(
        "GET205 V6 small secondary sign",
        base_color=(0.13, 0.15, 0.16, 1.0), roughness=0.38,
        emission_color=(0.16, 0.18, 0.18, 1.0), emission_strength=0.18,
    )
    objects: list[bpy.types.Object] = []
    by_category: dict[str, int] = {}
    for declaration in manifest["phaseB"]["clutter"]:
        category = declaration["category"]
        by_category[category] = by_category.get(category, 0) + 1
        if category == "catenary-wire":
            objects.extend(add_wire(declaration, collection, dark))
            continue
        if category == "secondary-sign":
            objects.extend(add_secondary_sign(declaration, collection, dark, dim_sign))
            continue
        pos = declaration["position"]
        size = declaration["size"]
        center = (
            pos["x"] * UNIT_METERS,
            pos["y"] * UNIT_METERS,
            GROUND_Z + pos["z"] + size["z"] / 2,
        )
        dimensions = (size["x"] * UNIT_METERS, size["y"] * UNIT_METERS, size["z"])
        if category == "utility-pole":
            obj = add_cylinder(
                f"GET205.V6.CLUTTER.{declaration['id']}",
                center,
                max(dimensions[0], dimensions[1]) * 0.5,
                dimensions[2],
                collection,
                dark,
            )
            tag_clutter(obj, declaration)
            objects.append(obj)
            continue
        obj = add_box(
            f"GET205.V6.CLUTTER.{declaration['id']}",
            center,
            dimensions,
            collection,
            awning if category == "awning" else painted,
            bevel=0.05,
        )
        tag_clutter(obj, declaration)
        objects.append(obj)
        if category == "market-stall":
            canopy = add_box(
                f"{obj.name}.canopy",
                (center[0], center[1], center[2] + dimensions[2] * 0.48),
                (dimensions[0] * 1.08, dimensions[1] * 1.22, 0.12),
                collection,
                awning,
                bevel=0.035,
            )
            tag_clutter(canopy, declaration)
            objects.append(canopy)
        elif category == "planter":
            plant = add_box(
                f"{obj.name}.foliage",
                (center[0], center[1], center[2] + dimensions[2] * 0.58),
                (dimensions[0] * 0.82, dimensions[1] * 0.70, dimensions[2] * 0.50),
                collection,
                foliage,
                bevel=0.12,
            )
            tag_clutter(plant, declaration)
            objects.append(plant)
    return {
        "declaredObjects": len(manifest["phaseB"]["clutter"]),
        "renderObjects": len(objects),
        "byCategory": by_category,
        "allPurposeTagged": all(bool(obj.get("get205_clutter_purpose")) for obj in objects),
        "randomFillerObjects": 0,
    }


def build_bounded_fog(collection: bpy.types.Collection) -> dict[str, Any]:
    fog = bpy.data.materials.get("GET205 V6 bounded depth fog") or bpy.data.materials.new(
        "GET205 V6 bounded depth fog"
    )
    fog.use_nodes = True
    nodes = fog.node_tree.nodes
    links = fog.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    volume = nodes.new("ShaderNodeVolumeScatter")
    volume.inputs["Color"].default_value = (0.16, 0.19, 0.23, 1.0)
    volume.inputs["Density"].default_value = 0.00005
    volume.inputs["Anisotropy"].default_value = 0.08
    links.new(volume.outputs["Volume"], output.inputs["Volume"])
    obj = add_box(
        "GET205.V6.ATMOSPHERE.bounded-depth-fog",
        (22 * UNIT_METERS, 19 * UNIT_METERS, 34),
        (180, 180, 68),
        collection,
        fog,
        bevel=0.0,
    )
    obj["get205_atmosphere_volume"] = True
    obj["get205_photographic_finish"] = "subtle-bounded-world-volume"
    obj["get205_may_hide_architecture"] = False
    return {
        "implementation": "bounded-volume-cube",
        "density": 0.00005,
        "dimensionsMeters": [180, 180, 68],
        "mayHideArchitecture": False,
    }


def add_point_light(
    name: str,
    x: float,
    y: float,
    z: float,
    color: tuple[float, float, float],
    energy: float,
    radius: float,
    collection: bpy.types.Collection,
    authority: str,
) -> bpy.types.Object:
    obj = legacy.add_point_light(
        name, (x * UNIT_METERS, y * UNIT_METERS, z), color, energy, radius, collection
    )
    obj["get205_light_authority"] = authority
    return obj


def configure_lights(
    scene: bpy.types.Scene,
    collection: bpy.types.Collection,
    manifest: dict[str, Any],
) -> dict[str, Any]:
    sun_data = bpy.data.lights.new("GET205 V6 source hero cool moon", "SUN")
    sun_data.energy = 1.55
    sun_data.color = (0.60, 0.67, 0.76)
    sun_data.angle = math.radians(16)
    sun = bpy.data.objects.new(sun_data.name, sun_data)
    sun.rotation_euler = (math.radians(42), math.radians(-18), math.radians(136))
    collection.objects.link(sun)
    sun["get205_light_authority"] = "cool-readable-ambient"

    fill_data = bpy.data.lights.new("GET205 V6 source hero readable blue fill", "AREA")
    fill_data.energy = 32000
    fill_data.color = (0.62, 0.66, 0.72)
    fill_data.shape = "DISK"
    fill_data.size = 95
    fill = bpy.data.objects.new(fill_data.name, fill_data)
    fill.location = (9 * UNIT_METERS, 28 * UNIT_METERS, 74)
    point_at(fill, Vector((21 * UNIT_METERS, 18 * UNIT_METERS, 3)))
    collection.objects.link(fill)
    fill["get205_light_authority"] = "cool-readable-ambient"

    reverse_data = bpy.data.lights.new("GET205 V6 source hero reverse blue fill", "AREA")
    reverse_data.energy = 18000
    reverse_data.color = (0.60, 0.66, 0.74)
    reverse_data.shape = "DISK"
    reverse_data.size = 85
    reverse = bpy.data.objects.new(reverse_data.name, reverse_data)
    reverse.location = (36 * UNIT_METERS, 7 * UNIT_METERS, 48)
    point_at(reverse, Vector((20 * UNIT_METERS, 19 * UNIT_METERS, 5)))
    collection.objects.link(reverse)
    reverse["get205_light_authority"] = "cool-readable-ambient"

    warm = [
        ("cafe", 8.6, 21.0, 2.4, 310),
        ("market", 12.1, 21.0, 2.7, 230),
        ("transit", 15.6, 23.65, 2.8, 210),
        ("junction", 20.3, 22.2, 3.2, 250),
        ("gate-public", 23.8, 17.5, 3.0, 235),
        ("hidzu-entry", 24.6, 14.8, 2.8, 205),
    ]
    for identity, x, y, z, energy in warm:
        add_point_light(
            f"GET205 V6 warm pool {identity}", x, y, z,
            (1.0, 0.56, 0.09), energy * 1.58, 0.48, collection, "amber-practical-pool",
        )

    cyan = [
        ("terminal-transit", 17.5, 22.9, 1.7),
        ("terminal-gate", 25.2, 18.0, 1.7),
        ("transit-screen", 15.7, 23.55, 1.7),
    ]
    for identity, x, y, z in cyan:
        add_point_light(
            f"GET205 V6 device spill {identity}", x, y, z,
            (0.04, 0.48, 0.72), 42, 0.20, collection, "device-bound-cyan",
        )
    for identity, x, y in (("west", 22.45, 15.9), ("east", 23.55, 15.9)):
        add_point_light(
            f"GET205 V6 gate threat {identity}", x, y, 1.15,
            (1.0, 0.01, 0.015), 56, 0.14, collection, "gate-threat-red",
        )

    if manifest["phaseC"]["sneakMouthLightSpillAllowed"]:
        raise RuntimeError("sneak mouth light spill must stay disabled")
    for obj in collection.objects:
        if obj.type != "LIGHT":
            continue
        location = obj.location
        sneak_center = Vector((28.75 * UNIT_METERS, 20.2 * UNIT_METERS, 1.4))
        if (location - sneak_center).length < 5.5 and obj.get("get205_light_authority") != "cool-readable-ambient":
            raise RuntimeError(f"declared light spills into sneak mouth: {obj.name}")
    return {
        "total": len([obj for obj in collection.objects if obj.type == "LIGHT"]),
        "amberPools": len(warm),
        "deviceCyan": len(cyan),
        "threatRed": 2,
        "sneakMouthLocalLights": 0,
    }


def assign_presence_materials(scene: bpy.types.Scene, materials: dict[str, bpy.types.Material]) -> None:
    for obj in scene.objects:
        if obj.type != "MESH" or not obj.get("get205_presence_id"):
            continue
        if obj.name.endswith(".head"):
            assign_material(obj, materials["presence_light"])
        elif "needle" in str(obj.get("get205_presence_id", "")).lower():
            assign_material(obj, materials["drone"])
        else:
            assign_material(obj, materials["presence"])


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = repo_root / HERO_MANIFEST
    layout_path = repo_root / LAYOUT_MANIFEST
    manifest = read_json(manifest_path)
    layout = read_json(layout_path)
    phase_a_path = repo_root / manifest["source"]["acceptedPhaseAScene"]["path"]
    if Path(bpy.data.filepath).resolve() != phase_a_path.resolve():
        raise RuntimeError(f"open the accepted Phase A scene before dressing: {phase_a_path}")
    acceptedPhaseAScene = manifest["source"]["acceptedPhaseAScene"]
    if sha256_file(phase_a_path) != acceptedPhaseAScene["sha256"]:
        raise RuntimeError("accepted Phase A scene hash drifted")
    if phase_a_path.stat().st_size != acceptedPhaseAScene["bytes"]:
        raise RuntimeError("accepted Phase A scene byte size drifted")
    if sha256_file(layout_path) != manifest["authority"]["layoutManifest"]["sha256"]:
        raise RuntimeError("frozen v6 layout manifest hash drifted")
    if manifest["source"]["cameraVisibleProceduralEnvelopeAllowed"]:
        raise RuntimeError("camera-visible parcel envelopes remain prohibited")
    if manifest["source"]["generatedFacadeAllowed"]:
        raise RuntimeError("generated replacement facades remain prohibited")
    if any(manifest["gates"][key] for key in (
        "stateBakesAllowed", "cutoutsAllowed", "mobileProfileAllowed",
        "runtimeMutationAllowed", "publicationAllowed", "commitAuthorized",
    )):
        raise RuntimeError("downstream work remains blocked at the source hero gate")

    scene = bpy.context.scene
    architecture = bpy.data.collections.get(PHASE_A_COLLECTION)
    if architecture is None or architecture.get("get205_geometry_mode") != "real-source-assemblies-no-camera-visible-envelopes":
        raise RuntimeError("accepted Phase A source architecture collection is missing")
    geometry_before = source_geometry_snapshot(scene)
    if geometry_before["objects"] < 1000 or scene.get("get205_parcel_count") != 27:
        raise RuntimeError("accepted source architecture is incomplete")
    remove_previous_derived_collections(scene)
    configure_render(scene, manifest)
    clutter_collection = create_collection(scene, CLUTTER_COLLECTION)
    light_collection = create_collection(scene, LIGHT_COLLECTION)
    atmosphere_collection = create_collection(scene, ATMOSPHERE_COLLECTION)
    window_collection = create_collection(scene, WINDOW_COLLECTION)
    atmosphere_collection["get205_finish"] = manifest["phaseC"]["photographicFinish"]["depthFog"]
    materials = configure_ground_and_fixtures(scene)
    source_surface_report = tune_source_surfaces(scene)
    source_identity_report = apply_source_surface_identity(
        scene, manifest["phaseC"]["sourceSurfaceIdentity"]
    )
    windows_report = configure_existing_source_windows(scene, manifest, window_collection)
    assign_presence_materials(scene, materials)
    clutter_report = build_clutter(manifest, clutter_collection)
    fog_report = build_bounded_fog(atmosphere_collection)
    lights_report = configure_lights(scene, light_collection, manifest)
    geometry_after = source_geometry_snapshot(scene)
    if geometry_before != geometry_after:
        raise RuntimeError("Phase B/C changed accepted source geometry or transforms")
    if clutter_report["randomFillerObjects"] != 0:
        raise RuntimeError("random Phase B filler is prohibited")

    camera = bpy.data.objects.get("GET205 V6 frozen camera")
    if camera is None or camera.type != "CAMERA" or not camera.get("get205_frozen"):
        raise RuntimeError("frozen v6 camera is missing")
    legacy.set_camera(camera, manifest["camera"])
    scene.camera = camera
    scene["get205_ticket"] = "GET-205"
    scene["get205_stage"] = manifest["stage"]
    scene["get205_source_geometry_mode"] = manifest["source"]["geometryMode"]
    scene["get205_phase_a_scene_sha256"] = acceptedPhaseAScene["sha256"]
    scene["get205_camera_frozen"] = True
    scene["get205_phase_b_complete"] = True
    scene["get205_phase_c_complete"] = True
    scene["get205_future_state_pair"] = "18:45/post-21:30-runtime-owned"
    scene["get205_reference_pixels_used"] = False

    output_root = repo_root / manifest["outputs"]["root"]
    output_root.mkdir(parents=True, exist_ok=True)
    report = {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-source-hero-build",
        "ticket": "GET-205",
        "stage": manifest["stage"],
        "acceptedPhaseAScene": acceptedPhaseAScene,
        "sourceGeometryBefore": geometry_before,
        "sourceGeometryAfter": geometry_after,
        "sourceGeometryUnchanged": geometry_before == geometry_after,
        "cameraVisibleProceduralEnvelopeCount": 0,
        "generatedFacadeCount": 0,
        "sourceSurface": source_surface_report,
        "sourceSurfaceIdentity": source_identity_report,
        "windows": windows_report,
        "clutter": clutter_report,
        "lights": lights_report,
        "boundedDepthFog": fog_report,
        "presenceIds": manifest["phaseB"]["authoredPresence"],
        "randomAmbientPopulation": False,
        "photographicFinish": manifest["phaseC"]["photographicFinish"],
        "futureStateObligation": manifest["futureStateObligation"],
    }
    (output_root / manifest["outputs"]["buildReport"]).write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf-8"
    )
    scene_path = output_root / manifest["outputs"]["scene"]
    bpy.ops.wm.save_as_mainfile(filepath=str(scene_path), compress=True)
    if sha256_file(phase_a_path) != acceptedPhaseAScene["sha256"]:
        raise RuntimeError("accepted Phase A source changed during B/C build")
    print(
        f"GET-205 source hero built from immutable Phase A: {clutter_report['renderObjects']} clutter objects, "
        f"{windows_report['selectedObjects']} existing-source window meshes -> {scene_path}"
    )


if __name__ == "__main__":
    main()
