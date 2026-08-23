#!/usr/bin/env python3
"""Save-reopen preflight and gated render for the GET-205 v6 source hero."""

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

import render_reference_native_v6_facade_hero as legacy  # noqa: E402
from render_reference_native_v6_facade_hero import (  # noqa: E402
    measure_legibility,
    render_identity_segmentation,
)
from render_reference_native_v6_source_hero_phase_a import (  # noqa: E402
    audit_external_images,
    render_source_only_mask,
)


HERO_MANIFEST = Path("art/blender/get205/manifests/reference-native-v6-source-hero.json")
LAYOUT_MANIFEST = Path("art/blender/get205/manifests/reference-native-v6.json")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render the GET-205 v6 source hero")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--preflight-only", action="store_true")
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


def source_parcel_objects(scene: bpy.types.Scene) -> list[bpy.types.Object]:
    return [
        obj for obj in scene.objects
        if obj.type == "MESH"
        and obj.get("get205_source_architecture") is True
        and isinstance(obj.get("get205_parcel_id"), str)
    ]


def show_only_source_architecture() -> None:
    source_ids = {obj.name for obj in source_parcel_objects(bpy.context.scene)}
    for collection in bpy.data.collections:
        collection.hide_render = not any(obj.name in source_ids for obj in collection.all_objects)


def render_window_authority_mask(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_manifest: dict[str, Any],
    output: Path,
) -> dict[str, Any]:
    meshes = [obj for obj in scene.objects if obj.type == "MESH"]
    selected = [obj for obj in meshes if obj.get("get205_window_authority") == "source-window-mesh-instances-bounded-relief"]
    if not selected:
        raise RuntimeError("existing source window authority mask has no selected meshes")
    original_materials = {obj: list(obj.data.materials) for obj in meshes}
    object_states = {obj: bool(obj.hide_render) for obj in scene.objects}
    collection_states = legacy.snapshot_collections(scene)
    diagnostic_state = legacy.diagnostic_render_state(scene)
    white = legacy.emission_material("GET205 source window authority white", (1.0, 1.0, 1.0, 1.0))
    black = legacy.emission_material("GET205 source window authority black", (0.0, 0.0, 0.0, 1.0))
    try:
        legacy.apply_diagnostic_render_state(scene)
        for obj in scene.objects:
            if obj.type != "MESH":
                obj.hide_render = True
            elif obj.get("get205_atmosphere_volume"):
                obj.hide_render = True
        for obj in meshes:
            if obj.get("get205_atmosphere_volume"):
                continue
            obj.data.materials.clear()
            obj.data.materials.append(white if obj in selected else black)
        legacy.set_camera(camera, camera_manifest)
        scene.render.engine = "BLENDER_EEVEE"
        scene.render.resolution_x = 1440
        scene.render.resolution_y = 900
        scene.render.filepath = str(output)
        bpy.ops.render.render(write_still=True)
    finally:
        for obj, slots in original_materials.items():
            obj.data.materials.clear()
            for slot in slots:
                obj.data.materials.append(slot)
        for obj, hidden in object_states.items():
            obj.hide_render = hidden
        legacy.restore_collections(collection_states)
        legacy.restore_diagnostic_render_state(scene, diagnostic_state)
    metric = legacy.mask_metrics(output)
    return {
        "path": output.name,
        "sha256": sha256_file(output),
        "selectedSourceLightMeshes": len(selected),
        "visiblePixels": metric["pixels"],
        "box": metric["box"],
    }


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = repo_root / HERO_MANIFEST
    layout_path = repo_root / LAYOUT_MANIFEST
    manifest = read_json(manifest_path)
    layout = read_json(layout_path)
    output_root = repo_root / manifest["outputs"]["root"]
    scene_path = output_root / manifest["outputs"]["scene"]
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the saved source hero scene before preflight/render: {scene_path}")
    if manifest["gates"]["blueHourHeroAllowed"] is not True:
        raise RuntimeError("blue-hour source hero render is not authorized")
    if any(manifest["gates"][key] for key in (
        "stateBakesAllowed", "cutoutsAllowed", "mobileProfileAllowed",
        "runtimeMutationAllowed", "publicationAllowed", "commitAuthorized",
    )):
        raise RuntimeError("downstream work must remain blocked during source hero render")
    output_root.mkdir(parents=True, exist_ok=True)
    dependency = audit_external_images(repo_root, manifest, scene_path)
    dependency["id"] = "get205-reference-native-v6-source-hero-dependencies"
    dependency_path = output_root / manifest["outputs"]["dependencyReport"]
    dependency_path.write_text(json.dumps(dependency, indent=2) + "\n", encoding="utf-8")
    if not dependency["valid"]:
        raise RuntimeError(
            "source hero render blocked by unresolved image dependencies: "
            f"{dependency['missingExternalImageCount']} missing, "
            f"{dependency['outsideDurableRootCount']} outside durable cache"
        )
    if args.preflight_only:
        print(f"GET-205 source hero save-reopen dependency preflight passed: {dependency_path}")
        return

    scene = bpy.context.scene
    camera = bpy.data.objects.get("GET205 V6 frozen camera")
    if camera is None or camera.type != "CAMERA" or not camera.get("get205_frozen"):
        raise RuntimeError("frozen v6 source hero camera is missing")
    if args.preview_samples is not None:
        scene.cycles.samples = max(1, int(args.preview_samples))
    else:
        scene.cycles.samples = int(manifest["render"]["samples"])

    raw_path = output_root / manifest["outputs"]["rawHero"]
    legacy.render_hero(scene, camera, manifest["camera"], raw_path)
    source_mask_path = output_root / manifest["outputs"]["sourceOnlyMask"]
    source_mask = render_source_only_mask(
        scene, camera, manifest["camera"], source_mask_path
    )
    window_authority = render_window_authority_mask(
        scene,
        camera,
        manifest["camera"],
        output_root / manifest["outputs"]["windowAuthorityMask"],
    )

    legacy.show_only_architecture = show_only_source_architecture
    legacy.relevant_parcel_objects = source_parcel_objects
    identity_path = output_root / manifest["outputs"]["identitySegmentation"]
    identity = render_identity_segmentation(
        scene,
        camera,
        manifest["camera"],
        [parcel["id"] for parcel in layout["parcels"]],
        identity_path,
        float(manifest["acceptance"]["missionLegibility"]["minimumIdentityFrameFraction"]),
        raw_path,
        manifest["acceptance"]["surfaceIdentity"],
    )
    identity["id"] = "get205-reference-native-v6-source-hero-identity-report"
    (output_root / manifest["outputs"]["identityReport"]).write_text(
        json.dumps(identity, indent=2) + "\n", encoding="utf-8"
    )
    atmosphere_objects = [obj for obj in scene.objects if obj.get("get205_atmosphere_volume")]
    atmosphere_visibility = {obj: bool(obj.hide_render) for obj in atmosphere_objects}
    try:
        for obj in atmosphere_objects:
            obj.hide_render = True
        legibility = measure_legibility(scene, camera, manifest["camera"], output_root)
    finally:
        for obj, hidden in atmosphere_visibility.items():
            obj.hide_render = hidden
    render_report = {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-source-hero-render",
        "ticket": "GET-205",
        "stage": manifest["stage"],
        "blender": bpy.app.version_string,
        "engine": "CYCLES",
        "device": "METAL",
        "samples": scene.cycles.samples,
        "camera": manifest["camera"],
        "dependencyPreflight": {
            "path": manifest["outputs"]["dependencyReport"],
            "valid": dependency["valid"],
        },
        "rawHero": {
            "path": str(raw_path.relative_to(repo_root)),
            "sha256": sha256_file(raw_path),
            "bytes": raw_path.stat().st_size,
        },
        "sourceOnlyMask": source_mask,
        "windowAuthority": window_authority,
        "identity": identity,
        "legibility": legibility,
        "phaseBClutter": True,
        "phaseCPhotographicFinish": True,
        "blueHourHero": True,
        "stateBakes": False,
        "cutouts": False,
        "mobileProfile": False,
        "runtimeMutation": False,
        "publication": False,
        "commitAuthorized": False,
    }
    (output_root / manifest["outputs"]["renderReport"]).write_text(
        json.dumps(render_report, indent=2) + "\n", encoding="utf-8"
    )
    print(
        "GET-205 source hero rendered after save-reopen preflight: "
        f"{identity['meaningfulVisibleCount']} meaningful identities, "
        f"{source_mask['sourceObjectCount']} source objects"
    )


if __name__ == "__main__":
    main()
