#!/usr/bin/env python3
"""Save-reopen preflight and cheap renders for GET-205 v6 Phase A."""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import bpy


SCRIPT_DIRECTORY = Path(__file__).resolve().parent
if str(SCRIPT_DIRECTORY) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIRECTORY))

from build_reference_native_v6_greybox import set_camera  # noqa: E402


PHASE_A_MANIFEST = Path(
    "art/blender/get205/manifests/reference-native-v6-source-hero-phase-a.json"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render the GET-205 v6 Phase A source hero")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--preflight-only", action="store_true")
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
    durable_root = (repo_root / manifest["durability"]["durableTextureRoot"]).resolve()
    images = []
    missing = []
    outside_durable_root = []
    for image in bpy.data.images:
        if image.source != "FILE":
            continue
        if image.packed_file is not None:
            images.append({"image": image.name, "packed": True})
            continue
        path = Path(bpy.path.abspath(image.filepath, library=image.library)).expanduser()
        entry = {
            "image": image.name,
            "path": str(path),
            "users": int(image.users),
            "packed": False,
        }
        if not path.is_file():
            missing.append(entry)
            continue
        try:
            path.resolve().relative_to(durable_root)
        except ValueError:
            outside_durable_root.append(entry)
            continue
        entry["sha256"] = sha256_file(path)
        entry["bytes"] = path.stat().st_size
        images.append(entry)
    maximum_missing = int(manifest["durability"]["maximumMissingExternalImages"])
    valid = len(missing) <= maximum_missing and not outside_durable_root
    return {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-source-hero-phase-a-dependencies",
        "ticket": "GET-205",
        "stage": manifest["stage"],
        "scene": {
            "path": str(scene_path.relative_to(repo_root)),
            "sha256": sha256_file(scene_path),
            "bytes": scene_path.stat().st_size,
            "reopened": Path(bpy.data.filepath).resolve() == scene_path.resolve(),
        },
        "durableTextureRoot": manifest["durability"]["durableTextureRoot"],
        "saveReopenRequired": manifest["durability"]["saveReopenRequired"],
        "maximumMissingExternalImages": maximum_missing,
        "externalImageCount": len(images),
        "missingExternalImageCount": len(missing),
        "outsideDurableRootCount": len(outside_durable_root),
        "missing": missing,
        "outsideDurableRoot": outside_durable_root,
        "images": images,
        "valid": valid,
    }


def configure_output(scene: bpy.types.Scene, output: Path) -> None:
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.render.filepath = str(output)
    output.parent.mkdir(parents=True, exist_ok=True)


def render_composition(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_manifest: dict[str, Any],
    output: Path,
) -> dict[str, Any]:
    set_camera(camera, camera_manifest)
    configure_output(scene, output)
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)
    return {
        "path": output.name,
        "sha256": sha256_file(output),
        "bytes": output.stat().st_size,
        "width": 1440,
        "height": 900,
        "engine": "BLENDER_EEVEE",
        "purpose": "cheap-unlit-source-architecture-composition-gate",
    }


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


def render_source_only_mask(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_manifest: dict[str, Any],
    output: Path,
) -> dict[str, Any]:
    object_states = {obj: bool(obj.hide_render) for obj in scene.objects}
    view_layer = scene.view_layers[0]
    prior_override = view_layer.material_override
    world = scene.world
    background = world.node_tree.nodes.get("Background") if world and world.node_tree else None
    prior_background = None if background is None else (
        tuple(background.inputs["Color"].default_value),
        float(background.inputs["Strength"].default_value),
    )
    prior_transform = scene.view_settings.view_transform
    prior_look = scene.view_settings.look
    prior_exposure = scene.view_settings.exposure
    sources = [obj for obj in scene.objects if obj.get("get205_source_architecture") is True]
    if not sources:
        raise RuntimeError("Phase A source-only mask has no real source architecture")
    try:
        for obj in scene.objects:
            if obj.type in {"MESH", "CURVE", "FONT", "SURFACE", "META"}:
                obj.hide_render = obj not in sources
        view_layer.material_override = emission_material(
            "GET205 Phase A source-only mask white", (1.0, 1.0, 1.0, 1.0)
        )
        if background is not None:
            background.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
            background.inputs["Strength"].default_value = 0.0
        scene.view_settings.view_transform = "Standard"
        try:
            scene.view_settings.look = "Medium High Contrast"
        except TypeError:
            pass
        scene.view_settings.exposure = 0.0
        set_camera(camera, camera_manifest)
        configure_output(scene, output)
        bpy.context.view_layer.update()
        bpy.ops.render.render(write_still=True)
    finally:
        for obj, hidden in object_states.items():
            obj.hide_render = hidden
        view_layer.material_override = prior_override
        if background is not None and prior_background is not None:
            background.inputs["Color"].default_value = prior_background[0]
            background.inputs["Strength"].default_value = prior_background[1]
        scene.view_settings.view_transform = prior_transform
        try:
            scene.view_settings.look = prior_look
        except TypeError:
            pass
        scene.view_settings.exposure = prior_exposure
    return {
        "path": output.name,
        "sha256": sha256_file(output),
        "bytes": output.stat().st_size,
        "sourceObjectCount": len(sources),
        "evidence": "source-only-occlusion-aware-rendered-building-silhouette-masks",
    }


def render_glyph_preview(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_manifest: dict[str, Any],
    output: Path,
) -> dict[str, Any]:
    object_states = {obj: bool(obj.hide_render) for obj in scene.objects}
    sign_objects = [obj for obj in scene.objects if obj.get("get205_hidzu_dimensional") is True]
    try:
        for obj in scene.objects:
            if obj.type in {"MESH", "CURVE", "FONT", "SURFACE", "META"}:
                obj.hide_render = obj not in sign_objects
        set_camera(camera, camera_manifest)
        configure_output(scene, output)
        bpy.context.view_layer.update()
        bpy.ops.render.render(write_still=True)
    finally:
        for obj, hidden in object_states.items():
            obj.hide_render = hidden

    component_counts: dict[str, int] = {}
    for obj in sign_objects:
        component = str(obj.get("get205_hidzu_component", "missing"))
        component_counts[component] = component_counts.get(component, 0) + 1
    tower_faces = sorted(
        [
            obj for obj in sign_objects
            if obj.get("get205_hidzu_location") == "tower"
            and obj.get("get205_hidzu_component") == "extruded-letters"
        ],
        key=lambda obj: float(obj.location.z),
        reverse=True,
    )
    tower_copy = "".join(str(obj.get("get205_required_glyph", "")) for obj in tower_faces)
    required_glyphs = [obj for obj in sign_objects if obj.get("get205_required_glyph")]
    camera_mirrors_x = float(camera.scale.x) < 0
    glyphs_compensate_x = bool(required_glyphs) and all(float(obj.scale.x) < 0 for obj in required_glyphs)
    return {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-source-hero-phase-a-hidzu-glyphs",
        "ticket": "GET-205",
        "path": output.name,
        "sha256": sha256_file(output),
        "bytes": output.stat().st_size,
        "camera": camera_manifest,
        "frozenCamera": bool(camera_manifest["frozen"]),
        "cameraMirrorsX": camera_mirrors_x,
        "glyphObjectsCompensateX": glyphs_compensate_x,
        "nonMirroredTransformProof": camera_mirrors_x and glyphs_compensate_x,
        "towerCopy": tower_copy,
        "componentCounts": component_counts,
        "bannerPlaneCount": len([obj for obj in sign_objects if obj.get("get205_banner_plane")]),
        "decalCount": len([obj for obj in sign_objects if obj.get("get205_decal")]),
        "humanPreviewRequired": True,
    }


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = repo_root / PHASE_A_MANIFEST
    manifest = read_json(manifest_path)
    output_root = repo_root / manifest["outputs"]["root"]
    scene_path = output_root / manifest["outputs"]["scene"]
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the saved Phase A scene before preflight/render: {scene_path}")
    output_root.mkdir(parents=True, exist_ok=True)
    dependency = audit_external_images(repo_root, manifest, scene_path)
    dependency_path = output_root / manifest["outputs"]["dependencyReport"]
    dependency_path.write_text(json.dumps(dependency, indent=2) + "\n", encoding="utf-8")
    if not dependency["valid"]:
        raise RuntimeError(
            "Phase A render blocked by unresolved image dependencies: "
            f"{dependency['missingExternalImageCount']} missing, "
            f"{dependency['outsideDurableRootCount']} outside durable cache"
        )
    if args.preflight_only:
        print(f"GET-205 Phase A save-reopen dependency preflight passed: {dependency_path}")
        return
    if manifest["gates"]["phaseACompositionRenderAllowed"] is not True:
        raise RuntimeError("Phase A composition render is not authorized")
    scene = bpy.context.scene
    camera = bpy.data.objects.get("GET205 V6 frozen camera")
    if camera is None or camera.type != "CAMERA":
        raise RuntimeError("frozen v6 camera is missing from the Phase A derivative")
    composition = render_composition(
        scene,
        camera,
        manifest["camera"],
        output_root / manifest["outputs"]["rawComposition"],
    )
    source_mask = render_source_only_mask(
        scene,
        camera,
        manifest["camera"],
        output_root / manifest["outputs"]["sourceOnlyMask"],
    )
    glyph = render_glyph_preview(
        scene,
        camera,
        manifest["camera"],
        output_root / manifest["outputs"]["glyphPreview"],
    )
    glyph_path = output_root / manifest["outputs"]["glyphReport"]
    glyph_path.write_text(json.dumps(glyph, indent=2) + "\n", encoding="utf-8")
    render_report = {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-source-hero-phase-a-render",
        "ticket": "GET-205",
        "stage": manifest["stage"],
        "dependencyPreflight": {
            "path": manifest["outputs"]["dependencyReport"],
            "valid": dependency["valid"],
        },
        "composition": composition,
        "sourceOnlyMask": source_mask,
        "glyph": glyph,
        "phaseBClutter": False,
        "phaseCPhotographicFinish": False,
        "blueHourHero": False,
        "stateBakes": False,
        "cutouts": False,
        "mobileProfile": False,
        "runtimeMutation": False,
        "publication": False,
        "commitAuthorized": False,
    }
    (output_root / "render-report.json").write_text(
        json.dumps(render_report, indent=2) + "\n", encoding="utf-8"
    )
    print(
        "GET-205 Phase A rendered after save-reopen preflight: "
        f"{composition['path']}, {source_mask['sourceObjectCount']} source objects"
    )


if __name__ == "__main__":
    main()
