#!/usr/bin/env python3
"""Render the registered dense-r1 people-free live blue-hour plate."""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import bpy
from mathutils import Vector


MANIFEST = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1-live-blue-hour.json"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render dense-r1 live blue hour")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--scale", type=float, default=1.0)
    parser.add_argument("--samples", type=int)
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


def verify(repo_root: Path, declaration: dict[str, Any]) -> Path:
    path = repo_root / declaration["path"]
    if not path.is_file():
        raise RuntimeError(f"missing pinned dense-r1 live input: {declaration['path']}")
    if sha256_file(path) != declaration["sha256"]:
        raise RuntimeError(f"drifted pinned dense-r1 live input: {declaration['path']}")
    return path


def set_plate_camera(scene: bpy.types.Scene, record: dict[str, Any]) -> bpy.types.Object:
    camera_data = bpy.data.cameras.new("GET205 dense-r1 live plate camera data")
    camera_data.type = "ORTHO"
    camera_data.clip_end = 3000.0
    camera_data.ortho_scale = float(record["ortho_scale"])
    camera = bpy.data.objects.new("GET205 dense-r1 live plate camera", camera_data)
    scene.collection.objects.link(camera)
    camera.location = Vector(record["cam_location"])
    camera.rotation_euler = record["cam_rotation_euler"]
    camera.scale = record["cam_scale"]
    scene.camera = camera
    return camera


def configure_metal(scene: bpy.types.Scene) -> str:
    try:
        preferences = bpy.context.preferences.addons["cycles"].preferences
        preferences.compute_device_type = "METAL"
        preferences.get_devices()
        for device in preferences.devices:
            device.use = True
        scene.cycles.device = "GPU"
        return "METAL"
    except Exception as error:  # pragma: no cover - Blender/device specific
        print(f"GET-205 Metal setup failed; using CPU: {error}")
        scene.cycles.device = "CPU"
        return "CPU"


def hide_runtime_presence(scene: bpy.types.Scene) -> list[str]:
    hidden = []
    for collection in bpy.data.collections:
        if "PRESENCE" in collection.name.upper():
            collection.hide_render = True
            hidden.append(collection.name)
    for obj in scene.objects:
        if obj.get("get205_presence_slot") or obj.get("get205_runtime_actor"):
            obj.hide_render = True
            hidden.append(obj.name)
    return sorted(set(hidden))


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = args.manifest.expanduser().resolve() if args.manifest else repo_root / MANIFEST
    manifest = read_json(manifest_path)
    scene_path = verify(repo_root, {
        "path": manifest["source"]["blendPath"],
        "sha256": manifest["source"]["blendSha256"],
    })
    verify(repo_root, {
        "path": manifest["source"]["approvedHeroPath"],
        "sha256": manifest["source"]["approvedHeroSha256"],
    })
    camera_path = verify(repo_root, manifest["plateCamera"])
    ray_report_path = verify(repo_root, manifest["rayTest"])
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the pinned dense-r1 source scene: {scene_path}")
    if manifest["source"]["peopleBakedIntoPlate"]:
        raise RuntimeError("dense-r1 live plate must remain people-free")

    camera_record = read_json(camera_path)
    ray_report = read_json(ray_report_path)
    if ray_report["occluderCount"] != len(manifest["cutoutClusters"]):
        raise RuntimeError("live cutout declarations drifted from the ray-test report")
    if [entry["id"] for entry in ray_report["occluders"]] != [
        entry["id"] for entry in manifest["cutoutClusters"]
    ]:
        raise RuntimeError("live cutout order drifted from the ray-test report")

    scale = max(0.02, min(1.0, float(args.scale)))
    samples = max(1, int(args.samples or manifest["render"]["samples"]))
    full = manifest["fullPlate"]
    scene = bpy.context.scene
    set_plate_camera(scene, camera_record)
    hidden_presence = hide_runtime_presence(scene)
    device = configure_metal(scene)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = bool(manifest["render"]["adaptiveSampling"])
    scene.cycles.use_denoising = bool(manifest["render"]["denoising"])
    scene.render.film_transparent = bool(manifest["render"]["filmTransparent"])
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.resolution_x = max(1, round(int(full["width"]) * scale))
    scene.render.resolution_y = max(1, round(int(full["height"]) * scale))
    scene.render.resolution_percentage = 100

    output_root = repo_root / manifest["outputs"]["root"]
    output_root.mkdir(parents=True, exist_ok=True)
    if scale == 1.0:
        output = output_root / manifest["outputs"]["plate"]
        report_path = output_root / manifest["outputs"]["renderReport"]
    else:
        scale_label = str(scale).replace(".", "p")
        output = output_root / f"{manifest['id']}-preview-{scale_label}.png"
        report_path = output_root / f"live-blue-hour-render-report-preview-{scale_label}.json"
    scene.render.filepath = str(output)
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)

    report = {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-render",
        "ticket": "GET-205",
        "stage": manifest["stage"],
        "blender": bpy.app.version_string,
        "engine": "CYCLES",
        "device": device,
        "samples": samples,
        "scale": scale,
        "peopleBakedIntoPlate": False,
        "hiddenPresence": hidden_presence,
        "camera": camera_record,
        "registration": manifest["fullPlate"],
        "rayTest": {
            "bodyRayCount": ray_report["bodyRayCount"],
            "occluderCount": ray_report["occluderCount"],
        },
        "plate": {
            "path": str(output.relative_to(repo_root)),
            "sha256": sha256_file(output),
            "bytes": output.stat().st_size,
            "width": scene.render.resolution_x,
            "height": scene.render.resolution_y,
        },
    }
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(
        f"GET-205 {manifest['id']} rendered: "
        f"{scene.render.resolution_x}x{scene.render.resolution_y}, "
        f"{samples} samples, {device} -> {output}"
    )


if __name__ == "__main__":
    main()
