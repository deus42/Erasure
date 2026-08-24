#!/usr/bin/env python3
"""Derive aligned people-free state sources from one approved mask set."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
from pathlib import Path
from typing import Any

from PIL import Image


REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
CONTRACT_PATH = (
    REPOSITORY_ROOT
    / "art/blender/get205/manifests/reference-native-v6-dense-r1-states.json"
)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def safe_name(identity: str) -> str:
    return re.sub(r"[^a-z0-9-]+", "-", identity.lower()).strip("-")


def verify(path: Path, expected: str | None = None) -> None:
    if not path.is_file():
        raise RuntimeError(f"missing GET-205 state source: {path}")
    if expected and sha256_file(path) != expected:
        raise RuntimeError(f"drifted GET-205 state source: {path}")


def alpha_sha256(image: Image.Image) -> str:
    return hashlib.sha256(image.getchannel("A").tobytes()).hexdigest()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build selected GET-205 state sources")
    parser.add_argument("--manifest", type=Path)
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    contract_path = args.manifest.expanduser().resolve() if args.manifest else CONTRACT_PATH
    contract = json.loads(contract_path.read_text(encoding="utf-8"))
    source = contract["source"]
    output_root = REPOSITORY_ROOT / contract["outputRoot"] / "runtime"
    blue_source = REPOSITORY_ROOT / source["blueHourPlate"]["path"]
    verify(blue_source, source["blueHourPlate"]["sha256"])
    mask_report_path = REPOSITORY_ROOT / source["cutoutMasks"]["path"]
    verify(mask_report_path)
    mask_report = json.loads(mask_report_path.read_text(encoding="utf-8"))
    clusters = mask_report["clusters"]
    if len(clusters) != source["cutoutMasks"]["count"]:
        raise RuntimeError(f"{contract['id']} cutout count drifted")

    plate_name = f"stable-plate-{contract['plate']['width']}x{contract['plate']['height']}.png"
    blue_target = output_root / "blue-hour" / plate_name
    blue_target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(blue_source, blue_target)

    expected_size = (contract["plate"]["width"], contract["plate"]["height"])
    state_reports: dict[str, Any] = {}
    canonical_placement: str | None = None
    for state in contract["states"]:
        state_root = output_root / state
        plate_path = state_root / plate_name
        verify(plate_path)
        plate = Image.open(plate_path).convert("RGBA")
        if plate.size != expected_size:
            raise RuntimeError(f"{state} plate size drifted: {plate.size}")

        foreground_root = state_root / "foreground"
        foreground_root.mkdir(parents=True, exist_ok=True)
        entries = []
        for cluster in clusters:
            crop = cluster["crop"]
            box = (
                int(crop["left"]),
                int(crop["top"]),
                int(crop["left"] + crop["width"]),
                int(crop["top"] + crop["height"]),
            )
            mask_path = REPOSITORY_ROOT / cluster["mask"]["path"]
            verify(mask_path, cluster["mask"]["sha256"])
            mask = Image.open(mask_path).convert("L")
            scale_x = mask.width / plate.width
            scale_y = mask.height / plate.height
            extent = (
                box[0] * scale_x,
                box[1] * scale_y,
                box[2] * scale_x,
                box[3] * scale_y,
            )
            alpha = mask.transform(
                (int(crop["width"]), int(crop["height"])),
                Image.Transform.EXTENT,
                extent,
                resample=Image.Resampling.BILINEAR,
            )
            if alpha.getbbox() is None:
                raise RuntimeError(f"empty state foreground: {cluster['id']}")
            foreground = plate.crop(box).convert("RGBA")
            foreground.putalpha(alpha)
            output = foreground_root / f"{safe_name(cluster['id'])}.png"
            foreground.save(output, "PNG", optimize=True)
            entries.append({
                "clusterId": cluster["id"],
                "path": str(output.relative_to(REPOSITORY_ROOT)),
                "sha256": sha256_file(output),
                "bytes": output.stat().st_size,
                "alphaSha256": alpha_sha256(foreground),
                "crop": crop,
                "depthAnchor": cluster["depthAnchor"],
                "targetLayout": contract["plate"]["targetLayout"],
                "renderZoom": contract["plate"]["renderZoom"],
                "colorSource": "registered-stable-runtime-plate",
                "fullPlate": contract["plate"],
            })

        placement = json.dumps([
            {
                "clusterId": entry["clusterId"],
                "crop": entry["crop"],
                "depthAnchor": entry["depthAnchor"],
                "targetLayout": entry["targetLayout"],
                "renderZoom": entry["renderZoom"],
                "fullPlate": entry["fullPlate"],
            }
            for entry in entries
        ], sort_keys=True)
        if canonical_placement is None:
            canonical_placement = placement
        elif canonical_placement != placement:
            raise RuntimeError(f"{state} foreground placement drifted")
        metadata_path = state_root / "foreground-layers.json"
        metadata_path.write_text(json.dumps(entries, indent=2) + "\n", encoding="utf-8")
        state_reports[state] = {
            "plate": {
                "path": str(plate_path.relative_to(REPOSITORY_ROOT)),
                "sha256": sha256_file(plate_path),
                "bytes": plate_path.stat().st_size,
                "width": plate.width,
                "height": plate.height,
            },
            "foregroundCount": len(entries),
            "foregroundTransferBytes": sum(entry["bytes"] for entry in entries),
            "placementSha256": hashlib.sha256(placement.encode()).hexdigest(),
        }

    report = {
        "schemaVersion": 1,
        "id": f"{contract['id']}-sources",
        "states": state_reports,
        "geometryFingerprint": source["geometryFingerprint"],
        "peopleBakedIntoPlate": False,
    }
    report_path = REPOSITORY_ROOT / contract["outputRoot"] / "state-source-report.json"
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
