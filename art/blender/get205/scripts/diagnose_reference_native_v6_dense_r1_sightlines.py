#!/usr/bin/env python3
"""Report exact camera-ray occluders for dense-r1 mission visibility regions."""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


UNIT_METERS = 3.0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--camera-report", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    return parser.parse_args(argv)


def sample_bounds(bounds: dict[str, float], columns: int = 9, rows: int = 5):
    for row in range(rows):
        for column in range(columns):
            yield {
                "x": bounds["left"] + (column + 0.5) * (bounds["right"] - bounds["left"]) / columns,
                "y": bounds["top"] + (row + 0.5) * (bounds["bottom"] - bounds["top"]) / rows,
            }


def main() -> None:
    args = parse_args()
    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    camera = json.loads(args.camera_report.read_text(encoding="utf-8"))
    elevation = math.radians(float(camera["elevationDegrees"]))
    view_from_target = Vector((
        math.cos(elevation) / math.sqrt(2),
        math.cos(elevation) / math.sqrt(2),
        math.sin(elevation),
    ))
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    regions = {
        "sneak-mouth": next(
            surface["bounds"] for surface in manifest["walkableSurfaces"]
            if surface["id"] == "route.sneak-seam-a"
        ),
        "transit-apron": next(
            fixture["bounds"] for fixture in manifest["fixtures"]
            if fixture["id"] == "fixture.transit-shelter"
        ),
        "cafe-patio": next(
            fixture["bounds"] for fixture in manifest["fixtures"]
            if fixture["id"] == "fixture.cafe-terrace"
        ),
    }
    report = {"schemaVersion": 1, "ticket": "GET-205", "regions": {}}
    for region_id, bounds in regions.items():
        blockers: dict[str, int] = {}
        clear = 0
        samples = []
        for point in sample_bounds(bounds):
            target = Vector((point["x"] * UNIT_METERS, point["y"] * UNIT_METERS, 0.32))
            origin = target + view_from_target * 520.0
            hit, _, _, _, obj, _ = scene.ray_cast(
                depsgraph, origin, -view_from_target, distance=519.9
            )
            owner = None
            if hit and obj:
                owner = (
                    obj.get("get205_parcel_id") or
                    obj.get("get205_backdrop_id") or
                    obj.get("get205_fixture_id") or
                    obj.name
                )
                blockers[str(owner)] = blockers.get(str(owner), 0) + 1
            else:
                clear += 1
            samples.append({"point": point, "blocker": owner})
        report["regions"][region_id] = {
            "bounds": bounds,
            "sampleCount": len(samples),
            "clear": clear,
            "blocked": len(samples) - clear,
            "blockers": blockers,
            "samples": samples,
        }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        region_id: {
            "clear": region["clear"],
            "blocked": region["blocked"],
            "blockers": region["blockers"],
        }
        for region_id, region in report["regions"].items()
    }, indent=2))


if __name__ == "__main__":
    main()
