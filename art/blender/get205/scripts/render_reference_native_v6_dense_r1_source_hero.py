#!/usr/bin/env python3
"""Save-reopen preflight and one-frame render for the dense-r1 source hero."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy
from mathutils import Vector


SCRIPT_DIRECTORY = Path(__file__).resolve().parent
if str(SCRIPT_DIRECTORY) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIRECTORY))

import render_reference_native_v6_facade_hero as legacy  # noqa: E402


MANIFEST_RELATIVE_PATH = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1-source-hero.json"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render the GET-205 dense-r1 source hero")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--preflight-only", action="store_true")
    parser.add_argument("--source-mask-only", action="store_true")
    parser.add_argument("--preview-samples", type=int)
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


def audit_external_images(
    repo_root: Path,
    manifest: dict[str, Any],
    scene_path: Path,
) -> dict[str, Any]:
    durable_root = (repo_root / manifest["source"]["durableTextureRoot"]).resolve()
    images = []
    missing = []
    outside = []
    for image in bpy.data.images:
        if image.source != "FILE":
            continue
        if image.packed_file is not None:
            images.append({"image": image.name, "packed": True})
            continue
        path = Path(bpy.path.abspath(image.filepath, library=image.library)).expanduser()
        entry = {"image": image.name, "path": str(path), "users": int(image.users), "packed": False}
        if not path.is_file():
            missing.append(entry)
            continue
        try:
            path.resolve().relative_to(durable_root)
        except ValueError:
            outside.append(entry)
            continue
        entry["sha256"] = sha256_file(path)
        entry["bytes"] = path.stat().st_size
        images.append(entry)
    return {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-source-dependencies",
        "ticket": "GET-205",
        "stage": manifest["stage"],
        "scene": {
            "path": str(scene_path.relative_to(repo_root)),
            "sha256": sha256_file(scene_path),
            "bytes": scene_path.stat().st_size,
            "reopened": Path(bpy.data.filepath).resolve() == scene_path.resolve(),
        },
        "durableTextureRoot": manifest["source"]["durableTextureRoot"],
        "saveReopenRequired": manifest["source"]["saveReopenRequired"],
        "externalImageCount": len(images),
        "missingExternalImageCount": len(missing),
        "outsideDurableRootCount": len(outside),
        "missing": missing,
        "outsideDurableRoot": outside,
        "images": images,
        "valid": not missing and not outside,
    }


def configure_output(scene: bpy.types.Scene, manifest: dict[str, Any], output: Path) -> None:
    scene.render.resolution_x = int(manifest["camera"]["width"])
    scene.render.resolution_y = int(manifest["camera"]["height"])
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.render.filepath = str(output)
    output.parent.mkdir(parents=True, exist_ok=True)


def set_source_gate_camera(camera: bpy.types.Object, manifest: dict[str, Any]) -> None:
    contract = manifest["camera"]
    if contract["scaleSemantics"] != "blender-vertical-span-meters":
        raise RuntimeError("dense-r1 source camera scale semantics drifted")
    unit_meters = float(manifest["architecture"]["unitMeters"])
    elevation = math.radians(float(contract["elevationDegrees"]))
    target_layout = contract["targetLayout"]
    target = Vector((
        float(target_layout["x"]) * unit_meters,
        float(target_layout["y"]) * unit_meters,
        float(target_layout["z"]) * unit_meters,
    ))
    direction = Vector((
        math.cos(elevation) / math.sqrt(2),
        math.cos(elevation) / math.sqrt(2),
        math.sin(elevation),
    ))
    camera.location = target + direction * 520.0
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.scale.x = -1.0
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = float(contract["verticalSpanMeters"])
    camera.data.lens = 50


def emission_material(name: str, color: tuple[float, float, float, float]) -> bpy.types.Material:
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Color"].default_value = color
    emission.inputs["Strength"].default_value = 1.0
    output = nodes.new("ShaderNodeOutputMaterial")
    material.node_tree.links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return material


def render_source_identity_mask(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    manifest: dict[str, Any],
    output: Path,
) -> dict[str, Any]:
    object_states = {obj: bool(obj.hide_render) for obj in scene.objects}
    collection_states = {collection: bool(collection.hide_render) for collection in bpy.data.collections}
    view_layer = scene.view_layers[0]
    prior_override = view_layer.material_override
    prior_engine = scene.render.engine
    prior_transform = scene.view_settings.view_transform
    prior_look = scene.view_settings.look
    prior_exposure = scene.view_settings.exposure
    world = scene.world
    background = world.node_tree.nodes.get("Background") if world and world.node_tree else None
    background_state = None if background is None else (
        tuple(background.inputs["Color"].default_value),
        float(background.inputs["Strength"].default_value),
    )
    sources = [obj for obj in scene.objects if obj.get("get205_source_architecture") is True]
    playable = [obj for obj in sources if isinstance(obj.get("get205_parcel_id"), str)]
    perimeter = [obj for obj in sources if isinstance(obj.get("get205_backdrop_id"), str)]
    if not playable or not perimeter:
        raise RuntimeError("dense-r1 source identity mask lacks playable or perimeter architecture")
    try:
        for collection in bpy.data.collections:
            collection.hide_render = False
        for obj in scene.objects:
            if obj.type != "CAMERA":
                obj.hide_render = obj not in sources
        view_layer.material_override = emission_material(
            "GET205 dense-r1 source identity white", (1.0, 1.0, 1.0, 1.0)
        )
        if background is not None:
            background.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
            background.inputs["Strength"].default_value = 0.0
        scene.render.engine = "BLENDER_EEVEE"
        scene.view_settings.view_transform = "Standard"
        try:
            scene.view_settings.look = "Medium High Contrast"
        except TypeError:
            pass
        scene.view_settings.exposure = 0.0
        set_source_gate_camera(camera, manifest)
        configure_output(scene, manifest, output)
        bpy.context.view_layer.update()
        bpy.ops.render.render(write_still=True)
    finally:
        for obj, hidden in object_states.items():
            obj.hide_render = hidden
        for collection, hidden in collection_states.items():
            collection.hide_render = hidden
        view_layer.material_override = prior_override
        scene.render.engine = prior_engine
        scene.view_settings.view_transform = prior_transform
        try:
            scene.view_settings.look = prior_look
        except TypeError:
            pass
        scene.view_settings.exposure = prior_exposure
        if background is not None and background_state is not None:
            background.inputs["Color"].default_value = background_state[0]
            background.inputs["Strength"].default_value = background_state[1]
    metric = legacy.mask_metrics(output)
    return {
        "path": output.name,
        "sha256": sha256_file(output),
        "bytes": output.stat().st_size,
        "playableSourceObjectCount": len(playable),
        "perimeterSourceInstanceCount": len(perimeter),
        "pixels": metric["pixels"],
        "box": metric["box"],
        "evidence": "occlusion-aware-all-source-geometry-silhouette",
    }


def render_mission_masks(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    manifest: dict[str, Any],
    output_root: Path,
) -> dict[str, Any]:
    categories = [
        "barrier", "terminals", "transitPresence", "cafePresence", "drone", "sneakMouth"
    ]
    mesh_objects = [obj for obj in bpy.data.objects if obj.type == "MESH"]
    object_states = {
        obj: (bool(obj.hide_render), bool(obj.visible_camera)) for obj in scene.objects
    }
    collection_states = {collection: bool(collection.hide_render) for collection in bpy.data.collections}
    original_materials = {obj: list(obj.data.materials) for obj in mesh_objects}
    prior_engine = scene.render.engine
    prior_transform = scene.view_settings.view_transform
    prior_look = scene.view_settings.look
    prior_exposure = scene.view_settings.exposure
    world = scene.world
    background = world.node_tree.nodes.get("Background") if world and world.node_tree else None
    background_state = None if background is None else (
        tuple(background.inputs["Color"].default_value),
        float(background.inputs["Strength"].default_value),
    )
    white = emission_material("GET205 dense-r1 mission white", (1.0, 1.0, 1.0, 1.0))
    black = emission_material("GET205 dense-r1 mission black", (0.0, 0.0, 0.0, 1.0))
    mask_root = output_root / ".legibility-masks"
    mask_root.mkdir(parents=True, exist_ok=True)
    report: dict[str, Any] = {
        "id": f"{manifest['id']}-mission-masks",
        "evidence": "occlusion-aware-rendered-masks",
        "boxes": {},
        "sourceInstanceOcclusionReviewedInRawHero": True,
    }
    try:
        for collection in bpy.data.collections:
            collection.hide_render = False
        for obj in scene.objects:
            is_source_instance = (
                obj.instance_type == "COLLECTION"
                and bool(obj.get("get205_source_architecture"))
            )
            obj.hide_render = (
                bool(obj.get("get205_atmosphere_volume"))
                or obj.type not in {"MESH", "CAMERA"}
                and not is_source_instance
            )
        for obj in mesh_objects:
            obj.visible_camera = True
        if background is not None:
            background.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
            background.inputs["Strength"].default_value = 0.0
        scene.render.engine = "BLENDER_EEVEE"
        scene.view_settings.view_transform = "Standard"
        try:
            scene.view_settings.look = "Medium High Contrast"
        except TypeError:
            pass
        scene.view_settings.exposure = 0.0
        set_source_gate_camera(camera, manifest)
        for category in categories:
            for obj in mesh_objects:
                if obj.get("get205_atmosphere_volume"):
                    continue
                obj.data.materials.clear()
                obj.data.materials.append(
                    white if obj.get("get205_legibility_category") == category else black
                )
            path = mask_root / f"{category}.png"
            configure_output(scene, manifest, path)
            bpy.context.view_layer.update()
            bpy.ops.render.render(write_still=True)
            metric = legacy.mask_metrics(path)
            report[f"{category}Pixels"] = metric["pixels"]
            report["boxes"][category] = metric["box"]
    finally:
        for obj, (hidden, visible_camera) in object_states.items():
            obj.hide_render = hidden
            obj.visible_camera = visible_camera
        for obj, materials in original_materials.items():
            obj.data.materials.clear()
            for material in materials:
                obj.data.materials.append(material)
        for collection, hidden in collection_states.items():
            collection.hide_render = hidden
        scene.render.engine = prior_engine
        scene.view_settings.view_transform = prior_transform
        try:
            scene.view_settings.look = prior_look
        except TypeError:
            pass
        scene.view_settings.exposure = prior_exposure
        if background is not None and background_state is not None:
            background.inputs["Color"].default_value = background_state[0]
            background.inputs["Strength"].default_value = background_state[1]
    return report


def render_hidzu_preview(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    manifest: dict[str, Any],
    output: Path,
) -> dict[str, Any]:
    sign_objects = [obj for obj in scene.objects if obj.get("get205_hidzu_component")]
    if not sign_objects:
        raise RuntimeError("dense-r1 source scene has no dimensional HIDZU geometry")
    object_states = {obj: bool(obj.hide_render) for obj in scene.objects}
    collection_states = {collection: bool(collection.hide_render) for collection in bpy.data.collections}
    prior_engine = scene.render.engine
    try:
        for collection in bpy.data.collections:
            collection.hide_render = False
        for obj in scene.objects:
            if obj.type != "CAMERA":
                obj.hide_render = obj not in sign_objects and obj.type != "LIGHT"
        scene.render.engine = "BLENDER_EEVEE"
        set_source_gate_camera(camera, manifest)
        configure_output(scene, manifest, output)
        bpy.context.view_layer.update()
        bpy.ops.render.render(write_still=True)
    finally:
        for obj, hidden in object_states.items():
            obj.hide_render = hidden
        for collection, hidden in collection_states.items():
            collection.hide_render = hidden
        scene.render.engine = prior_engine
    tower_faces = sorted(
        [
            obj for obj in sign_objects
            if ".TOWER." in obj.name
            and obj.get("get205_hidzu_component") == "extruded-letters"
            and obj.type == "FONT"
        ],
        key=lambda obj: float(obj.location.z), reverse=True,
    )
    tower_copy = "".join(obj.data.body for obj in tower_faces)
    d_face = next((obj for obj in tower_faces if obj.data.body == "D"), None)
    d_world_width = float(d_face.dimensions.x) if d_face is not None else 0.0
    minimum_d_width = float(
        manifest["identity"]["hidzu"]["minimumProjectedDWorldWidthMeters"]
    )
    if d_world_width < minimum_d_width:
        raise RuntimeError(
            "HIDZU D is too narrow for gameplay-scale readability: "
            f"{d_world_width:.4f} m < {minimum_d_width:.4f} m"
        )
    component_counts: dict[str, int] = {}
    for obj in sign_objects:
        component = str(obj.get("get205_hidzu_component"))
        component_counts[component] = component_counts.get(component, 0) + 1
    return {
        "path": output.name,
        "sha256": sha256_file(output),
        "bytes": output.stat().st_size,
        "towerCopy": tower_copy,
        "font": manifest["identity"]["hidzu"]["font"],
        "readabilityRevision": manifest["identity"]["hidzu"]["readabilityRevision"],
        "dWorldWidthMeters": round(d_world_width, 6),
        "minimumDWorldWidthMeters": minimum_d_width,
        "componentCounts": component_counts,
        "dimensional": True,
        "bannerPlaneCount": len([obj for obj in sign_objects if obj.get("get205_banner_plane")]),
        "decalCount": len([obj for obj in sign_objects if obj.get("get205_decal")]),
        "nonMirroredGlyphProofRequired": True,
        "humanPreviewRequired": True,
    }


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = (
        args.manifest.expanduser().resolve()
        if args.manifest
        else repo_root / MANIFEST_RELATIVE_PATH
    )
    manifest = read_json(manifest_path)
    output_root = repo_root / manifest["outputs"]["root"]
    scene_path = output_root / manifest["outputs"]["scene"]
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the saved dense-r1 source scene before rendering: {scene_path}")
    if manifest["gates"]["blueHourSourceHeroAllowed"] is not True:
        raise RuntimeError("dense-r1 blue-hour source hero is not authorized")
    if any(manifest["gates"][key] for key in (
        "stateBakesAllowed", "runtimeMutationAllowed", "publicationAllowed"
    )):
        raise RuntimeError("states and runtime remain parked during the source hero gate")
    output_root.mkdir(parents=True, exist_ok=True)
    dependency = audit_external_images(repo_root, manifest, scene_path)
    (output_root / manifest["outputs"]["dependencyReport"]).write_text(
        json.dumps(dependency, indent=2) + "\n", encoding="utf-8"
    )
    if not dependency["valid"]:
        raise RuntimeError(
            "dense-r1 source render blocked by image dependencies: "
            f"{dependency['missingExternalImageCount']} missing, "
            f"{dependency['outsideDurableRootCount']} outside durable cache"
        )
    if args.preflight_only:
        print("GET-205 dense-r1 source save-reopen dependency preflight passed")
        return

    scene = bpy.context.scene
    camera = scene.camera or bpy.data.objects.get("GET205 V6 frozen camera")
    if camera is None or camera.type != "CAMERA":
        raise RuntimeError("dense-r1 source camera is missing")
    if args.preview_samples is not None:
        scene.cycles.samples = max(1, int(args.preview_samples))
    else:
        scene.cycles.samples = int(manifest["render"]["samples"])
    if args.source_mask_only:
        source_mask = render_source_identity_mask(
            scene, camera, manifest, output_root / manifest["outputs"]["sourceIdentityMask"]
        )
        print(
            f"GET-205 {manifest['id']} source mask rendered: "
            f"{source_mask['pixels']} source pixels"
        )
        return
    raw_path = output_root / manifest["outputs"]["rawHero"]
    set_source_gate_camera(camera, manifest)
    configure_output(scene, manifest, raw_path)
    scene.render.engine = "CYCLES"
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)
    source_mask = render_source_identity_mask(
        scene, camera, manifest, output_root / manifest["outputs"]["sourceIdentityMask"]
    )
    mission = render_mission_masks(scene, camera, manifest, output_root)
    glyph = render_hidzu_preview(
        scene, camera, manifest, output_root / manifest["outputs"]["hidzuGlyphPreview"]
    )
    report = {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-source-render",
        "ticket": "GET-205",
        "stage": manifest["stage"],
        "blender": bpy.app.version_string,
        "engine": "CYCLES",
        "device": "METAL",
        "samples": int(scene.cycles.samples),
        "camera": manifest["camera"],
        "rawHero": {
            "path": str(raw_path.relative_to(repo_root)),
            "sha256": sha256_file(raw_path),
            "bytes": raw_path.stat().st_size,
        },
        "dependencyPreflight": dependency,
        "sourceIdentityMask": source_mask,
        "missionMasks": mission,
        "hidzuGlyph": glyph,
        "blueHourSourceHero": True,
        "stateBakesAllowed": False,
        "runtimeMutationAllowed": False,
        "publicationAllowed": False,
    }
    (output_root / manifest["outputs"]["renderReport"]).write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf-8"
    )
    print(
        f"GET-205 {manifest['id']} rendered: "
        f"{source_mask['pixels']} source pixels, HIDZU={glyph['towerCopy']}"
    )


if __name__ == "__main__":
    main()
