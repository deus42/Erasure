"""Cool/warm balance ruler for Block 1 look acceptance (W1).

Frozen yardstick: only Deus changes this file. Same thresholds as the
2026-10-18 measurements in docs/superpowers/plans/2026-10-18-block-1-implementation-plan.md.

Usage:
  uv run --with pillow --with numpy python -I palette_balance.py IMAGE [IMAGE ...]

For each image prints JSON: chromatic warm and cool shares (percent of all
pixels) and the cool share among warm+cool pixels. Target for W1 (step B):
coolShare 72 +/- 3.
"""
import colorsys
import json
import sys

import numpy as np
from PIL import Image

SAT_MIN = 0.18
VAL_MIN = 0.12
THUMB = 640


def measure(path: str) -> dict:
    image = Image.open(path).convert("RGB")
    image.thumbnail((THUMB, THUMB))
    rgb = np.asarray(image).reshape(-1, 3).astype(float) / 255
    hsv = np.array([colorsys.rgb_to_hsv(*pixel) for pixel in rgb])
    hue, sat, val = hsv[:, 0] * 360, hsv[:, 1], hsv[:, 2]
    chroma = (sat > SAT_MIN) & (val > VAL_MIN)
    warm = chroma & ((hue >= 345) | (hue < 50))
    cool = chroma & (hue >= 165) & (hue < 260)
    warm_pct = warm.mean() * 100
    cool_pct = cool.mean() * 100
    total = warm_pct + cool_pct
    return {
        "image": path,
        "neutralPct": round((~chroma).mean() * 100, 1),
        "warmPct": round(warm_pct, 1),
        "coolPct": round(cool_pct, 1),
        "coolShare": round(cool_pct / total * 100, 1) if total else None,
    }


if __name__ == "__main__":
    for argument in sys.argv[1:]:
        print(json.dumps(measure(argument)))
