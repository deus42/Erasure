#!/usr/bin/env python3
"""Fingerprint the immutable geometry for a selected GET-205 source scene."""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import bpy


SCRIPT_DIRECTORY = Path(__file__).resolve().parent
if str(SCRIPT_DIRECTORY) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIRECTORY))

import render_reference_native_v6_dense_r1_state_plate as state_renderer  # noqa: E402


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Fingerprint selected GET-205 state geometry")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--manifest", type=Path, required=True)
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


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest = read_json(args.manifest.expanduser().resolve())
    output_root = repo_root / manifest["outputs"]["root"]
    scene_path = output_root / manifest["outputs"]["scene"]
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the selected GET-205 source scene: {scene_path}")
    report = {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-state-geometry",
        "ticket": "GET-205",
        "sourceScene": {
            "path": str(scene_path.relative_to(repo_root)),
            "sha256": sha256_file(scene_path),
        },
        "geometry": state_renderer.geometry_signature(bpy.context.scene),
    }
    report_path = output_root / "state-geometry.json"
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
