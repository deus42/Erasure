#!/usr/bin/env python3
"""Build the registered full-plate background and ray-derived live cutouts."""

from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

from PIL import Image


REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
SOURCE_ROOT = (
    REPOSITORY_ROOT
    / "art/references/get205/.generated/reference-native-v6-dense-r1-source-hero"
)
LIVE_MANIFEST_PATH = (
    REPOSITORY_ROOT
    / "art/blender/get205/manifests/reference-native-v6-dense-r1-live-blue-hour.json"
)
MASK_REPORT_PATH = SOURCE_ROOT / "live-cutout-masks.json"
PUBLIC_ROOT = (
    REPOSITORY_ROOT
    / "the-getaway/public/environment/level0/get205-reference-native-v6-dense-r1-diagnostic"
)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def safe_name(identity: str) -> str:
    return re.sub(r"[^a-z0-9-]+", "-", identity.lower()).strip("-")


def main() -> None:
    live_manifest = json.loads(LIVE_MANIFEST_PATH.read_text(encoding="utf-8"))
    report = json.loads(MASK_REPORT_PATH.read_text(encoding="utf-8"))
    full_plate = live_manifest["fullPlate"]
    plate_path = SOURCE_ROOT / live_manifest["outputs"]["plate"]
    render_report_path = SOURCE_ROOT / live_manifest["outputs"]["renderReport"]
    render_report = json.loads(render_report_path.read_text(encoding="utf-8"))
    if sha256_file(plate_path) != render_report["plate"]["sha256"]:
        raise RuntimeError("live plate drifted from its render report")
    if report["fullPlate"] != full_plate:
        raise RuntimeError("cutout mask registration drifted from the live plate")
    if [cluster["id"] for cluster in report["clusters"]] != [
        cluster["id"] for cluster in live_manifest["cutoutClusters"]
    ]:
        raise RuntimeError("cutout mask order drifted from the live manifest")

    plate = Image.open(plate_path).convert("RGBA")
    expected_size = (int(full_plate["width"]), int(full_plate["height"]))
    if plate.size != expected_size:
        raise RuntimeError(f"live plate size drifted: {plate.size} != {expected_size}")
    background = Image.new("RGB", plate.size, (3, 7, 11))
    background.paste(plate, mask=plate.getchannel("A"))
    background_path = PUBLIC_ROOT / "blue-hour-full.webp"
    background_path.parent.mkdir(parents=True, exist_ok=True)
    background.save(background_path, "WEBP", quality=90, method=6)
    foreground_root = PUBLIC_ROOT / "foreground"
    foreground_root.mkdir(parents=True, exist_ok=True)
    layers = []
    for cluster in report["clusters"]:
        crop = cluster["crop"]
        box = (
            int(crop["left"]),
            int(crop["top"]),
            int(crop["left"] + crop["width"]),
            int(crop["top"] + crop["height"]),
        )
        mask_path = REPOSITORY_ROOT / cluster["mask"]["path"]
        mask = Image.open(mask_path).convert("L")
        expected_mask_size = (
            int(report["maskRaster"]["width"]),
            int(report["maskRaster"]["height"]),
        )
        if mask.size != expected_mask_size:
            raise RuntimeError(
                f"cutout mask size drifted for {cluster['id']}: "
                f"{mask.size} != {expected_mask_size}"
            )
        scale_x = mask.width / plate.width
        scale_y = mask.height / plate.height
        extent = (
            box[0] * scale_x,
            box[1] * scale_y,
            box[2] * scale_x,
            box[3] * scale_y,
        )
        mask = mask.transform(
            (int(crop["width"]), int(crop["height"])),
            Image.Transform.EXTENT,
            extent,
            resample=Image.Resampling.BILINEAR,
        )
        if mask.getbbox() is None:
            raise RuntimeError(f"cutout mask is empty after crop: {cluster['id']}")
        cutout = plate.crop(box).convert("RGBA")
        cutout.putalpha(mask)
        filename = f"{safe_name(cluster['id'])}.webp"
        output = foreground_root / filename
        cutout.save(output, "WEBP", quality=94, method=6, exact=True)
        layers.append({
            "id": f"foreground.{cluster['id']}",
            "clusterId": cluster["id"],
            "path": str(output.relative_to(REPOSITORY_ROOT / "the-getaway/public")),
            "sha256": sha256_file(output),
            "bytes": output.stat().st_size,
            "left": crop["left"],
            "top": crop["top"],
            "width": crop["width"],
            "height": crop["height"],
            "depthAnchor": cluster["depthAnchor"],
        })
    output_report = SOURCE_ROOT / "live-cutout-layers.json"
    output_report.write_text(json.dumps({
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-dense-r1-live-cutout-layers",
        "ticket": "GET-205",
        "plate": {
            "path": str(plate_path.relative_to(REPOSITORY_ROOT)),
            "sha256": sha256_file(plate_path),
            "width": plate.width,
            "height": plate.height,
        },
        "background": {
            "id": "background.full",
            "path": str(background_path.relative_to(REPOSITORY_ROOT / "the-getaway/public")),
            "sha256": sha256_file(background_path),
            "bytes": background_path.stat().st_size,
            "left": 0,
            "top": 0,
            "width": background.width,
            "height": background.height,
        },
        "foregrounds": layers,
    }, indent=2) + "\n", encoding="utf-8")
    print(f"GET-205 dense-r1 live cutouts built: {len(layers)} -> {output_report}")


if __name__ == "__main__":
    main()
