#!/usr/bin/env python3
"""Validate Blender plate pixels against the Level 0 isometric projection."""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector


SCRIPT_DIRECTORY = Path(__file__).resolve().parent
if str(SCRIPT_DIRECTORY) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIRECTORY))

import render_reference_native_v6_dense_r1_live_blue_hour as live_renderer  # noqa: E402


LIVE_MANIFEST = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1-live-blue-hour.json"
)
DENSE_MANIFEST = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1.json"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Validate dense-r1 plate registration")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--derive", action="store_true")
    parser.add_argument("--focus-x", type=float)
    parser.add_argument("--focus-y", type=float)
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    return parser.parse_args(argv)


def read_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def project(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    point: Vector,
    width: int,
    height: int,
) -> dict[str, float]:
    normalized = world_to_camera_view(scene, camera, point)
    return {
        "x": float(normalized.x) * width,
        "y": (1.0 - float(normalized.y)) * height,
    }


def derive_camera(
    scene: bpy.types.Scene,
    live: dict[str, Any],
    dense: dict[str, Any],
    focus: dict[str, float],
) -> tuple[bpy.types.Object, dict[str, Any]]:
    full = live["fullPlate"]
    width = int(full["width"])
    height = int(full["height"])
    projection = dense["edgeSafety"]["requiredMasterPixels"]
    unit = float(dense["coordinateSystem"]["unitMeters"])
    pixels_per_meter = float(projection["tileWidth"]) * math.sqrt(2.0) / unit
    target = full["targetLayout"]
    target_world = Vector((float(target["x"]) * unit, float(target["y"]) * unit, 0.0))
    elevation = math.radians(30.0)
    direction = Vector((
        math.cos(elevation) / math.sqrt(2.0),
        math.cos(elevation) / math.sqrt(2.0),
        math.sin(elevation),
    ))

    camera_data = bpy.data.cameras.new("GET205 dense-r1 derived plate camera data")
    camera_data.type = "ORTHO"
    camera_data.clip_end = 3000.0
    camera_data.ortho_scale = width / pixels_per_meter
    camera = bpy.data.objects.new("GET205 dense-r1 derived plate camera", camera_data)
    scene.collection.objects.link(camera)
    camera.location = target_world + direction * 520.0
    camera.rotation_euler = (target_world - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.scale.x = -1.0
    scene.camera = camera
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    bpy.context.view_layer.update()

    initial = project(scene, camera, target_world, width, height)
    right = (camera.matrix_world.to_3x3() @ Vector((1.0, 0.0, 0.0))).normalized()
    up = (camera.matrix_world.to_3x3() @ Vector((0.0, 1.0, 0.0))).normalized()
    origin = camera.location.copy()
    camera.location = origin + right
    bpy.context.view_layer.update()
    moved_right = project(scene, camera, target_world, width, height)
    camera.location = origin + up
    bpy.context.view_layer.update()
    moved_up = project(scene, camera, target_world, width, height)
    camera.location = origin
    bpy.context.view_layer.update()
    jacobian = Matrix((
        (moved_right["x"] - initial["x"], moved_up["x"] - initial["x"]),
        (moved_right["y"] - initial["y"], moved_up["y"] - initial["y"]),
    ))
    correction = jacobian.inverted() @ Vector((
        float(focus["x"]) - initial["x"],
        float(focus["y"]) - initial["y"],
    ))
    camera.location = origin + right * correction.x + up * correction.y
    bpy.context.view_layer.update()

    record = {
        "cam_location": [float(value) for value in camera.location],
        "cam_rotation_euler": [float(value) for value in camera.rotation_euler],
        "cam_scale": [float(value) for value in camera.scale],
        "ortho_scale": float(camera_data.ortho_scale),
        "full_resolution": [width, height],
        "ppm_at_renderZoom2": pixels_per_meter,
        "target_layout": target,
        "focus_pixel": focus,
        "derivation": "accepted-r8-isometric-family-and-runtime-64x32-basis",
    }
    return camera, record


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    live = read_json(repo_root / LIVE_MANIFEST)
    dense = read_json(repo_root / DENSE_MANIFEST)
    scene_path = live_renderer.verify(repo_root, {
        "path": live["source"]["blendPath"],
        "sha256": live["source"]["blendSha256"],
    })
    camera_path = None if args.derive else live_renderer.verify(repo_root, live["plateCamera"])
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the pinned dense-r1 source scene: {scene_path}")

    scene = bpy.context.scene
    full = live["fullPlate"]
    width = int(full["width"])
    height = int(full["height"])
    unit = float(dense["coordinateSystem"]["unitMeters"])
    projection = dense["edgeSafety"]["requiredMasterPixels"]
    tile_width = float(projection["tileWidth"])
    tile_height = float(projection["tileHeight"])
    target = full["targetLayout"]
    declared_focus = {
        "x": float(args.focus_x),
        "y": float(args.focus_y),
    } if args.derive and args.focus_x is not None and args.focus_y is not None else full["focusPixel"]
    if args.derive and (args.focus_x is None or args.focus_y is None):
        raise RuntimeError("--derive requires --focus-x and --focus-y")
    if args.derive:
        camera, camera_record = derive_camera(scene, live, dense, declared_focus)
    else:
        assert camera_path is not None
        camera_record = read_json(camera_path)
        camera = live_renderer.set_plate_camera(scene, camera_record)
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        scene.render.resolution_percentage = 100
        bpy.context.view_layer.update()

    samples = {}
    for name, dx, dy in (
        ("target", 0.0, 0.0),
        ("east", 1.0, 0.0),
        ("south", 0.0, 1.0),
    ):
        samples[name] = project(
            scene,
            camera,
            Vector(((float(target["x"]) + dx) * unit, (float(target["y"]) + dy) * unit, 0.0)),
            width,
            height,
        )

    actual_focus = samples["target"]
    deltas = {
        name: {
            "x": sample["x"] - actual_focus["x"],
            "y": sample["y"] - actual_focus["y"],
        }
        for name, sample in samples.items()
        if name != "target"
    }
    expected = {
        "east": {
            "x": tile_width,
            "y": tile_height,
        },
        "south": {
            "x": -tile_width,
            "y": tile_height,
        },
    }
    focus_error = {
        "x": float(declared_focus["x"]) - actual_focus["x"],
        "y": float(declared_focus["y"]) - actual_focus["y"],
    }
    maximum_basis_error = max(
        abs(deltas[name][axis] - expected[name][axis])
        for name in expected
        for axis in ("x", "y")
    )
    valid = (
        abs(focus_error["x"]) <= 0.5
        and abs(focus_error["y"]) <= 0.5
        and maximum_basis_error <= 0.5
    )
    report = {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-dense-r1-plate-registration",
        "ticket": "GET-205",
        "camera": camera_record,
        "fullPlate": full,
        "actualFocusPixel": actual_focus,
        "declaredFocusPixel": declared_focus,
        "focusErrorPixels": focus_error,
        "actualBasisPixels": deltas,
        "expectedBasisPixels": expected,
        "maximumBasisErrorPixels": maximum_basis_error,
        "valid": valid,
    }
    output_root = repo_root / live["outputs"]["root"]
    output_path = output_root / "live-blue-hour-registration.json"
    output_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    if not valid:
        raise RuntimeError("dense-r1 live plate registration failed")


if __name__ == "__main__":
    main()
