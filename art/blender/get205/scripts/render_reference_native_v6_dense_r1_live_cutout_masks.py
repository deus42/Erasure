#!/usr/bin/env python3
"""Render deterministic full-plate masks for the dense-r1 live cutouts."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
import sys
from pathlib import Path
from typing import Any

import bpy
import numpy as np


SCRIPT_DIRECTORY = Path(__file__).resolve().parent
if str(SCRIPT_DIRECTORY) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIRECTORY))

import render_reference_native_v6_dense_r1_source_hero as source_renderer  # noqa: E402
import render_reference_native_v6_dense_r1_live_blue_hour as live_renderer  # noqa: E402


SOURCE_MANIFEST = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1-source-hero.json"
)
LIVE_MANIFEST = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1-live-blue-hour.json"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render dense-r1 live cutout masks")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--source-manifest", type=Path)
    parser.add_argument("--scale", type=float, default=0.5)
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


def object_identity(obj: bpy.types.Object) -> str:
    return str(
        obj.get("get205_dense_r1_identity")
        or obj.get("get205_parcel_id")
        or obj.get("get205_backdrop_id")
        or ""
    )


def depth_bounds(
    cluster_id: str,
    dense_layout: dict[str, Any],
    provenance: dict[str, Any],
) -> dict[str, float]:
    for parcel in dense_layout["parcels"]:
        if parcel["id"] == cluster_id:
            return parcel["bounds"]
    for entry in provenance["perimeter"]:
        if entry["id"] == cluster_id:
            return entry["bounds"]
    raise RuntimeError(f"cutout cluster lacks authored bounds: {cluster_id}")


def crop_from_metric(metric: dict[str, Any], width: int, height: int) -> dict[str, int]:
    box = metric["box"]
    if metric["pixels"] <= 0 or box is None:
        raise RuntimeError("cutout mask rendered no visible pixels")
    pad = 6
    left = max(0, math.floor(float(box["left"]) * width) - pad)
    top = max(0, math.floor(float(box["top"]) * height) - pad)
    right = min(width, math.ceil(float(box["right"]) * width) + pad)
    bottom = min(height, math.ceil(float(box["bottom"]) * height) + pad)
    return {
        "left": left,
        "top": top,
        "width": right - left,
        "height": bottom - top,
    }


def mask_metrics(path: Path) -> dict[str, Any]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = (int(value) for value in image.size)
    pixels = np.asarray(image.pixels[:], dtype=np.float32).reshape((height, width, 4))
    visible = np.max(pixels[:, :, :3], axis=2) > 0.5
    count = int(np.count_nonzero(visible))
    ys, xs = np.nonzero(visible)
    bpy.data.images.remove(image)
    if count == 0:
        return {"pixels": 0, "box": None}

    # Blender exposes image rows bottom-up while PNG/PIL crop coordinates are
    # top-down. The previous 1440 diagnostic passed the raw row indices through
    # as top coordinates, vertically inverting every foreground crop.
    top = height - int(ys.max() + 1)
    bottom = height - int(ys.min())
    return {
        "pixels": count,
        "box": {
            "left": round(float(xs.min()) / width, 9),
            "top": round(float(top) / height, 9),
            "right": round(float(xs.max() + 1) / width, 9),
            "bottom": round(float(bottom) / height, 9),
        },
    }


def configure_mask_output(
    scene: bpy.types.Scene,
    width: int,
    height: int,
    output: Path,
) -> None:
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 100
    scene.render.film_transparent = False
    scene.render.filepath = str(output)
    output.parent.mkdir(parents=True, exist_ok=True)


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    source_manifest_path = (
        args.source_manifest.expanduser().resolve()
        if args.source_manifest else repo_root / SOURCE_MANIFEST
    )
    live_manifest_path = (
        args.manifest.expanduser().resolve() if args.manifest else repo_root / LIVE_MANIFEST
    )
    source_manifest = read_json(source_manifest_path)
    live_manifest = read_json(live_manifest_path)
    dense_layout = read_json(repo_root / source_manifest["authority"]["denseManifest"]["path"])
    output_root = repo_root / live_manifest["outputs"]["root"]
    provenance = read_json(output_root / source_manifest["outputs"]["provenanceReport"])
    scene_path = live_renderer.verify(repo_root, {
        "path": live_manifest["source"]["blendPath"],
        "sha256": live_manifest["source"]["blendSha256"],
    })
    camera_path = live_renderer.verify(repo_root, live_manifest["plateCamera"])
    ray_path = live_renderer.verify(repo_root, live_manifest["rayTest"])
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the dense-r1 source scene before masks: {scene_path}")
    ray_report = read_json(ray_path)
    if [entry["id"] for entry in ray_report["occluders"]] != [
        entry["id"] for entry in live_manifest["cutoutClusters"]
    ]:
        raise RuntimeError("live cutout declarations drifted from the ray-test report")

    scene = bpy.context.scene
    camera_record = read_json(camera_path)
    live_renderer.set_plate_camera(scene, camera_record)
    full_plate = live_manifest["fullPlate"]
    width = int(full_plate["width"])
    height = int(full_plate["height"])
    mask_scale = max(0.25, min(1.0, float(args.scale)))
    mask_width = max(1, round(width * mask_scale))
    mask_height = max(1, round(height * mask_scale))
    mask_root = output_root / ".live-cutout-masks"
    mask_root.mkdir(parents=True, exist_ok=True)

    object_states = {obj: bool(obj.hide_render) for obj in scene.objects}
    collection_states = {
        collection: bool(collection.hide_render) for collection in bpy.data.collections
    }
    view_layer = scene.view_layers[0]
    original_override = view_layer.material_override
    original_engine = scene.render.engine
    original_transform = scene.view_settings.view_transform
    original_look = scene.view_settings.look
    original_exposure = scene.view_settings.exposure
    world = scene.world
    background = world.node_tree.nodes.get("Background") if world and world.node_tree else None
    background_state = None if background is None else (
        tuple(background.inputs["Color"].default_value),
        float(background.inputs["Strength"].default_value),
    )

    for collection in bpy.data.collections:
        collection.hide_render = False
    white = source_renderer.emission_material(
        "GET205 dense-r1 live cutout white", (1.0, 1.0, 1.0, 1.0)
    )
    view_layer.material_override = white
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "Medium High Contrast"
    scene.view_settings.exposure = 0.0
    if background is not None:
        background.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        background.inputs["Strength"].default_value = 0.0

    reports = []
    scene_objects = list(scene.objects)
    for declaration in live_manifest["cutoutClusters"]:
        cluster_id = declaration["id"]
        selected = [obj for obj in scene_objects if object_identity(obj) == cluster_id]
        if not selected:
            raise RuntimeError(f"cutout cluster has no source objects: {cluster_id}")
        for obj in scene_objects:
            obj.hide_render = obj.type != "CAMERA" and obj not in selected
        for obj in selected:
            obj.hide_render = False
            if obj.instance_type == "COLLECTION" and obj.instance_collection is not None:
                # The template collection is immutable and already render-visible.
                # Blender 5.0.1 can crash when all_objects is traversed between
                # repeated dependency-graph renders, so the instance empty is the
                # only state this mask pass owns.
                obj.hide_render = False
        safe_id = re.sub(r"[^a-z0-9-]+", "-", cluster_id.lower()).strip("-")
        mask_path = mask_root / f"{safe_id}.png"
        configure_mask_output(scene, mask_width, mask_height, mask_path)
        bpy.context.view_layer.update()
        bpy.ops.render.render(write_still=True)
        metric = mask_metrics(mask_path)
        bounds = depth_bounds(cluster_id, dense_layout, provenance)
        reports.append({
            "id": cluster_id,
            "source": declaration["source"],
            "mask": {
                "path": str(mask_path.relative_to(repo_root)),
                "sha256": sha256_file(mask_path),
                "bytes": mask_path.stat().st_size,
                "pixels": metric["pixels"],
            },
            "crop": crop_from_metric(metric, width, height),
            "depthAnchor": {
                "x": float(bounds["right"]),
                "y": float(bounds["bottom"]),
            },
        })

    for obj, hidden in object_states.items():
        obj.hide_render = hidden
    for collection, hidden in collection_states.items():
        collection.hide_render = hidden
    view_layer.material_override = original_override
    scene.render.engine = original_engine
    scene.view_settings.view_transform = original_transform
    try:
        scene.view_settings.look = original_look
    except TypeError:
        pass
    scene.view_settings.exposure = original_exposure
    if background is not None and background_state is not None:
        background.inputs["Color"].default_value = background_state[0]
        background.inputs["Strength"].default_value = background_state[1]

    report = {
        "schemaVersion": 1,
        "id": f"{live_manifest['id']}-cutout-masks",
        "ticket": "GET-205",
        "camera": camera_record,
        "fullPlate": full_plate,
        "renderZoom": full_plate["renderZoom"],
        "maskRaster": {
            "width": mask_width,
            "height": mask_height,
            "scale": mask_scale,
            "resampling": "bilinear-registration-preserving",
        },
        "rayTest": {
            "path": live_manifest["rayTest"]["path"],
            "sha256": live_manifest["rayTest"]["sha256"],
            "bodyRayCount": ray_report["bodyRayCount"],
            "fixedLayerCap": None,
        },
        "clusters": reports,
    }
    report_path = output_root / "live-cutout-masks.json"
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(f"GET-205 {live_manifest['id']} cutout masks rendered: {len(reports)} -> {report_path}")


if __name__ == "__main__":
    main()
