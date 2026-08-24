#!/usr/bin/env python3
"""Build the neutral GET-205 dense-r1 greybox without touching v6 evidence."""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy


MANIFEST_RELATIVE_PATH = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1.json"
)
BASE_BUILDER_RELATIVE_PATH = Path(
    "art/blender/get205/scripts/build_reference_native_v6_greybox.py"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build GET-205 dense-r1 neutral greybox")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--camera-report", type=Path, required=True)
    parser.add_argument("--manifest", type=Path)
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


def load_base_builder(repo_root: Path):
    path = repo_root / BASE_BUILDER_RELATIVE_PATH
    spec = importlib.util.spec_from_file_location("get205_v6_greybox_base", path)
    if not spec or not spec.loader:
        raise RuntimeError(f"cannot load v6 greybox helper: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def overlaps(first: dict[str, float], second: dict[str, float]) -> bool:
    return (
        min(first["right"], second["right"]) > max(first["left"], second["left"])
        and min(first["bottom"], second["bottom"]) > max(first["top"], second["top"])
    )


def perimeter_cells(manifest: dict[str, Any], cell_size: float = 6.0):
    diamond = manifest["perimeterCity"]["requiredLayoutDiamond"]
    left = math.floor(min(point["x"] for point in diamond) / cell_size) * cell_size
    right = math.ceil(max(point["x"] for point in diamond) / cell_size) * cell_size
    top = math.floor(min(point["y"] for point in diamond) / cell_size) * cell_size
    bottom = math.ceil(max(point["y"] for point in diamond) / cell_size) * cell_size
    protected = [
        *manifest["densityContract"]["districtMask"],
        *[parcel["bounds"] for parcel in manifest["parcels"]],
    ]
    row = 0
    y = top
    while y < bottom:
        column = 0
        x = left
        while x < right:
            bounds = {
                "left": x,
                "top": y,
                "right": min(x + cell_size, right),
                "bottom": min(y + cell_size, bottom),
            }
            centre_x = (bounds["left"] + bounds["right"]) / 2
            centre_y = (bounds["top"] + bounds["bottom"]) / 2
            # Keep source-city mass at the lower/left and lower/right frame
            # edges, but leave the camera-facing mission corridor open. The
            # continuous non-walkable street domain below still prevents a
            # visible world edge at maximum zoom-out.
            foreground_depth = centre_x + centre_y
            foreground_mission_corridor = (
                55 < foreground_depth <= 82 and abs(centre_x - centre_y) < 24
            )
            if (
                not any(overlaps(bounds, region) for region in protected)
                and not foreground_mission_corridor
            ):
                floors = 3 + ((column * 3 + row * 2) % 5)
                yield f"perimeter.{row:02d}.{column:02d}", bounds, floors
            x += cell_size
            column += 1
        y += cell_size
        row += 1


def create_materials(base) -> dict[str, bpy.types.Material]:
    return {
        "foundation": base.create_material("GET205 dense foundation", (0.07, 0.085, 0.10, 1.0), 0.9),
        "road": base.create_material("GET205 dense road", (0.115, 0.135, 0.155, 1.0), 0.82),
        "sidewalk": base.create_material("GET205 dense sidewalk", (0.20, 0.23, 0.26, 1.0), 0.78),
        "shadow_route": base.create_material("GET205 dense shadow route", (0.075, 0.105, 0.115, 1.0), 0.9),
        "marking": base.create_material("GET205 dense street marking", (0.48, 0.50, 0.50, 1.0), 0.8),
        "roof": base.create_material("GET205 dense roof cap", (0.18, 0.22, 0.26, 1.0), 0.82),
        "landmark_accent": base.create_material("GET205 dense landmark crown", (0.40, 0.50, 0.58, 1.0), 0.66),
        "landmark_panel": base.create_material("GET205 dense blank identity panel", (0.17, 0.30, 0.36, 1.0), 0.58),
        "fixture": base.create_material("GET205 dense fixture", (0.45, 0.48, 0.49, 1.0), 0.65),
        "fixture_light": base.create_material("GET205 dense fixture light", (0.62, 0.63, 0.61, 1.0), 0.62),
        "fixture_dark": base.create_material("GET205 dense fixture dark", (0.19, 0.23, 0.26, 1.0), 0.75),
        "screen": base.create_material("GET205 dense functional screen", (0.12, 0.56, 0.66, 1.0), 0.42),
        "screen_muted": base.create_material("GET205 dense booth glazing", (0.19, 0.38, 0.43, 1.0), 0.38),
        "warning": base.create_material("GET205 dense gate warning", (0.63, 0.09, 0.10, 1.0), 0.52),
        "warning_dark": base.create_material("GET205 dense gate frame", (0.23, 0.16, 0.17, 1.0), 0.72),
        "presence": base.create_material("GET205 dense presence", (0.49, 0.39, 0.25, 1.0), 0.72),
        "presence_light": base.create_material("GET205 dense presence heads", (0.60, 0.51, 0.39, 1.0), 0.78),
        "drone": base.create_material("GET205 dense Needle", (0.27, 0.34, 0.38, 1.0), 0.48, 0.28),
        "overlay_public": base.create_material("GET205 dense overlay public", (0.08, 0.47, 0.66, 1.0), 0.5),
        "overlay_private": base.create_material("GET205 dense overlay private", (0.62, 0.12, 0.15, 1.0), 0.5),
        "overlay_sneak": base.create_material("GET205 dense overlay sneak", (0.08, 0.51, 0.37, 1.0), 0.5),
        "overlay_anchor": base.create_material("GET205 dense overlay anchor", (0.92, 0.72, 0.24, 1.0), 0.5),
        "key_destination": base.create_material("GET205 dense key destination", (0.17, 0.73, 0.86, 1.0), 0.45),
        "key_obstacle": base.create_material("GET205 dense key obstacle", (0.92, 0.16, 0.18, 1.0), 0.45),
        "key_blend": base.create_material("GET205 dense key blend", (0.91, 0.68, 0.23, 1.0), 0.45),
        "key_hack": base.create_material("GET205 dense key hack", (0.14, 0.78, 0.85, 1.0), 0.45),
        "key_sneak": base.create_material("GET205 dense key sneak", (0.14, 0.72, 0.43, 1.0), 0.45),
        "mask": base.create_material("GET205 dense mask", (1.0, 1.0, 1.0, 1.0), 1.0),
    }


def build_perimeter(manifest, collection, materials, base) -> int:
    count = 0
    for index, (identity, bounds, floors) in enumerate(perimeter_cells(manifest)):
        material = base.create_material(
            f"GET205 dense perimeter {index:03d}",
            (0.145 + (index % 4) * 0.018, 0.175 + (index % 3) * 0.014, 0.21, 1.0),
            0.88,
        )
        body = base.bounds_box(
            f"GET205.DENSE.BACKDROP.{identity}", bounds, 0.0,
            floors * base.FLOOR_HEIGHT_METERS, collection, material,
            inset_layout=0.10, bevel=0.08,
        )
        base.tag(body, get205_backdrop_id=identity, get205_unreachable=True)
        roof = base.bounds_box(
            f"GET205.DENSE.BACKDROP.{identity}.roof", bounds,
            floors * base.FLOOR_HEIGHT_METERS, 0.24, collection, materials["roof"],
            inset_layout=0.10, bevel=0.04,
        )
        base.tag(roof, get205_backdrop_id=identity, get205_unreachable=True)
        count += 1
    return count


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = (
        args.manifest.expanduser().resolve()
        if args.manifest
        else repo_root / MANIFEST_RELATIVE_PATH
    )
    manifest_relative_path = manifest_path.relative_to(repo_root)
    manifest = read_json(manifest_path)
    camera_report_path = args.camera_report.expanduser().resolve()
    camera_report = read_json(camera_report_path)
    if manifest["id"] not in {
        "get205-reference-native-v6-dense-r1",
        "get205-reference-native-v6-dense-r2",
    }:
        raise RuntimeError("dense greybox manifest identity drifted")
    if manifest["gates"]["neutralGreyboxAllowed"] is not True:
        raise RuntimeError("dense-r1 neutral greybox is not authorized")
    if any(manifest["gates"][gate] for gate in (
        "sourceArtAllowed", "runtimeMutationAllowed", "stateBakeAllowed", "publicationAllowed"
    )):
        raise RuntimeError("downstream GET-205 work must remain blocked")
    if not camera_report.get("valid") or camera_report.get("frozen") is not False:
        raise RuntimeError("dense-r1 camera report must be valid and provisional")

    base = load_base_builder(repo_root)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    architecture = base.create_collection("GET205_V6_ARCHITECTURE")
    backdrop = base.create_collection("GET205_V6_PERIMETER_BACKDROP")
    perimeter_ground = base.create_collection("GET205_DENSE_PERIMETER_GROUND")
    ground = base.create_collection("GET205_V6_GROUND")
    fixtures = base.create_collection("GET205_V6_FIXTURES")
    presence = base.create_collection("GET205_V6_PRESENCE")
    proof = base.create_collection("GET205_V6_PROOF_PLAYER")
    overlay = base.create_collection("GET205_V6_ROUTE_OVERLAY")
    answer_key = base.create_collection("GET205_V6_ANSWER_KEY")
    named_ground_mask = base.create_collection("GET205_DENSE_NAMED_GROUND_MASK")
    materials = create_materials(base)

    base.build_ground(manifest, ground, overlay, materials)
    diamond = manifest["perimeterCity"]["requiredLayoutDiamond"]
    perimeter_bounds = {
        "left": math.floor(min(point["x"] for point in diamond) / 6) * 6,
        "top": math.floor(min(point["y"] for point in diamond) / 6) * 6,
        "right": math.ceil(max(point["x"] for point in diamond) / 6) * 6,
        "bottom": math.ceil(max(point["y"] for point in diamond) / 6) * 6,
    }
    perimeter_base = base.bounds_box(
        "GET205.DENSE.PERIMETER.street-domain", perimeter_bounds, -0.30, 0.10,
        perimeter_ground, materials["foundation"], inset_layout=0.0,
    )
    base.tag(perimeter_base, get205_unreachable=True, get205_perimeter_ground=True)
    for surface in manifest["namedGroundSurfaces"]:
        base.bounds_box(
            f"GET205.DENSE.MASK.{surface['id']}", surface["bounds"], 0.32, 0.04,
            named_ground_mask, materials["mask"], inset_layout=0.0,
        )
    named_ground_mask.hide_render = True
    perimeter_count = build_perimeter(manifest, backdrop, materials, base)
    foreground_roofs = set(manifest["projectionPreflight"]["foregroundParcelIds"])
    for index, parcel in enumerate(manifest["parcels"]):
        base.build_parcel(parcel, index, architecture, materials, foreground_roofs)

    fixture_by_id = {fixture["id"]: fixture for fixture in manifest["fixtures"]}
    base.build_transit_shelter(fixture_by_id["fixture.transit-shelter"], fixtures, materials)
    base.build_cafe_terrace(fixture_by_id["fixture.cafe-terrace"], fixtures, materials)
    for fixture_id in (
        "fixture.terminal.outbound-transit",
        "fixture.terminal.cache-locker",
        "fixture.terminal.camera-loop",
    ):
        base.build_terminal(fixture_by_id[fixture_id], fixtures, materials)
    base.build_gate(manifest, fixtures, materials)
    base.build_presence(manifest, presence, materials)
    base.build_proof_player(manifest, proof, materials)
    base.build_route_markers(manifest, overlay, materials)
    base.build_answer_key(manifest, answer_key, materials)
    overlay.hide_render = True
    answer_key.hide_render = True

    camera = base.configure_scene(camera_report, materials)
    bpy.context.view_layer.update()
    output = manifest["outputs"]["greybox"]
    output_root = repo_root / output["root"]
    output_root.mkdir(parents=True, exist_ok=True)
    scene_path = output_root / output["scene"]
    bpy.ops.wm.save_as_mainfile(filepath=str(scene_path), check_existing=False)
    metadata = {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-greybox-build",
        "ticket": "GET-205",
        "stage": "density-greybox",
        "blender": bpy.app.version_string,
        "manifest": {"path": str(manifest_relative_path), "sha256": sha256_file(manifest_path)},
        "cameraReport": {"path": str(camera_report_path.relative_to(repo_root)), "sha256": sha256_file(camera_report_path)},
        "scene": {
            "path": str(scene_path.relative_to(repo_root)),
            "parcels": len(manifest["parcels"]),
            "perimeterParcels": perimeter_count,
            "fixtures": len(manifest["fixtures"]),
            "presence": len(manifest["runtimePresence"]),
            "rawFrameHasLabels": False,
            "randomAmbientAllocation": False,
            "facadeAuthoring": False,
            "lookDevelopment": False,
            "runtimeMutation": False,
        },
        "cameraObject": camera.name,
    }
    (output_root / "build-metadata.json").write_text(
        json.dumps(metadata, indent=2) + "\n", encoding="utf-8"
    )
    print(f"GET-205 {manifest['id']} neutral greybox built -> {scene_path}")


if __name__ == "__main__":
    main()
