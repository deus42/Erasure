#!/usr/bin/env python3
"""Render the dense-r1 greybox identity mask at the source-gate camera."""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import sys
from pathlib import Path
from typing import Any

import bpy


SOURCE_MANIFEST_RELATIVE_PATH = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1-source-hero.json"
)
BASE_RENDERER_RELATIVE_PATH = Path(
    "art/blender/get205/scripts/render_reference_native_v6_greybox.py"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render the GET-205 dense-r1 source-gate mask")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--target-sum-delta", type=float, default=0.0)
    parser.add_argument("--output", type=Path)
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


def load_base_renderer(repo_root: Path):
    path = repo_root / BASE_RENDERER_RELATIVE_PATH
    spec = importlib.util.spec_from_file_location("get205_v6_greybox_renderer", path)
    if not spec or not spec.loader:
        raise RuntimeError(f"cannot load v6 greybox renderer helper: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = (
        args.manifest.expanduser().resolve()
        if args.manifest
        else repo_root / SOURCE_MANIFEST_RELATIVE_PATH
    )
    manifest = read_json(manifest_path)
    if args.target_sum_delta:
        manifest["camera"]["targetLayout"]["x"] += args.target_sum_delta / 2.0
        manifest["camera"]["targetLayout"]["y"] += args.target_sum_delta / 2.0
    dense_manifest = read_json(repo_root / manifest["authority"]["denseManifest"]["path"])
    expected_scene = repo_root / manifest["authority"]["denseScene"]["path"]
    if Path(bpy.data.filepath).resolve() != expected_scene.resolve():
        raise RuntimeError(f"open the pinned dense-r1 greybox before rendering: {expected_scene}")

    camera_contract = manifest["camera"]
    if camera_contract["scaleSemantics"] != "blender-vertical-span-meters":
        raise RuntimeError("dense-r1 source-gate camera scale semantics drifted")
    width = int(camera_contract["width"])
    height = int(camera_contract["height"])
    unit_meters = float(manifest["architecture"]["unitMeters"])
    # The historical greybox helper multiplies a layout span by aspect and unit size.
    # Compensate here so Blender receives the explicitly authored vertical span.
    renderer_report = {
        "elevationDegrees": camera_contract["elevationDegrees"],
        "targetLayout": camera_contract["targetLayout"],
        "orthographicScale": (
            float(camera_contract["verticalSpanMeters"]) / (float(width) / float(height)) / unit_meters
        ),
        "frameId": "dense-r1-source-gate",
        "facts": [],
    }
    renderer = load_base_renderer(repo_root)
    scene = bpy.context.scene
    camera = bpy.data.objects.get("GET205 V6 provisional camera")
    if camera is None or camera.type != "CAMERA":
        raise RuntimeError("dense-r1 provisional greybox camera is missing")
    output_root = repo_root / manifest["outputs"]["root"]
    output_root.mkdir(parents=True, exist_ok=True)
    output = (
        args.output.expanduser().resolve()
        if args.output
        else output_root / manifest["outputs"].get(
            "sourceGateGreyboxMask", "dense-r1-source-gate-greybox-mask-1440x900.png"
        )
    )

    perimeter_ground = bpy.data.collections.get("GET205_DENSE_PERIMETER_GROUND")
    perimeter_ground_state = perimeter_ground.hide_render if perimeter_ground else None
    try:
        if perimeter_ground:
            perimeter_ground.hide_render = True
        identity = renderer.render_identity_segmentation(
            scene,
            camera,
            renderer_report,
            [parcel["id"] for parcel in dense_manifest["parcels"]],
            output,
            float(dense_manifest["identityContributionGate"]["minimumFrameFractionPerIdentity"]),
        )
    finally:
        if perimeter_ground and perimeter_ground_state is not None:
            perimeter_ground.hide_render = perimeter_ground_state

    report = {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-source-gate-mask",
        "ticket": "GET-205",
        "camera": camera_contract,
        "path": (
            str(output.relative_to(repo_root))
            if output.is_relative_to(repo_root)
            else str(output)
        ),
        "sha256": sha256_file(output),
        "bytes": output.stat().st_size,
        "identity": identity,
    }
    report_path = output.with_name(f"{output.stem}-report.json")
    report_path.write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf-8"
    )
    print(
        f"GET-205 {manifest['id']} source-gate mask rendered: "
        f"{sum(entry['pixels'] for entry in identity['identities'])} pixels -> {output}"
    )


if __name__ == "__main__":
    main()
