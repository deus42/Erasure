#!/usr/bin/env python3
"""Report projected screen bounds for dense-r2 parcel geometry."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    return parser.parse_args(argv)


def main() -> None:
    args = parse_args()
    scene = bpy.context.scene
    camera = scene.camera or bpy.data.objects.get("GET205 V6 provisional camera")
    if not camera or camera.type != "CAMERA":
        raise RuntimeError("dense-r2 projection inspection requires the greybox camera")

    parcels: dict[str, dict[str, float | int]] = {}
    for obj in scene.objects:
        parcel_id = obj.get("get205_parcel_id")
        if not parcel_id or obj.type != "MESH" or obj.hide_render:
            continue
        record = parcels.setdefault(str(parcel_id), {
            "left": 1e9,
            "top": 1e9,
            "right": -1e9,
            "bottom": -1e9,
            "minimumDepth": 1e9,
            "maximumDepth": -1e9,
            "objects": 0,
        })
        record["objects"] = int(record["objects"]) + 1
        for corner in obj.bound_box:
            projected = world_to_camera_view(
                scene,
                camera,
                obj.matrix_world @ Vector(corner),
            )
            record["left"] = min(float(record["left"]), projected.x)
            record["right"] = max(float(record["right"]), projected.x)
            record["top"] = min(float(record["top"]), 1.0 - projected.y)
            record["bottom"] = max(float(record["bottom"]), 1.0 - projected.y)
            record["minimumDepth"] = min(float(record["minimumDepth"]), projected.z)
            record["maximumDepth"] = max(float(record["maximumDepth"]), projected.z)

    report = {
        "schemaVersion": 1,
        "ticket": "GET-205",
        "camera": camera.name,
        "frame": {
            "width": scene.render.resolution_x,
            "height": scene.render.resolution_y,
        },
        "parcels": {
            parcel_id: {
                key: round(value, 6) if isinstance(value, float) else value
                for key, value in record.items()
            }
            for parcel_id, record in sorted(parcels.items())
        },
    }
    encoded = json.dumps(report, indent=2) + "\n"
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(encoded, encoding="utf-8")
    print(encoded, end="")


if __name__ == "__main__":
    main()
