#!/usr/bin/env python3
"""Render the neutral GET-205 dense-r1 density gate."""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import sys
from copy import deepcopy
from pathlib import Path
from typing import Any

import bpy
import numpy as np


MANIFEST_RELATIVE_PATH = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1.json"
)
BASE_RENDERER_RELATIVE_PATH = Path(
    "art/blender/get205/scripts/render_reference_native_v6_greybox.py"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render GET-205 dense-r1 neutral greybox")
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


def load_base_renderer(repo_root: Path):
    path = repo_root / BASE_RENDERER_RELATIVE_PATH
    spec = importlib.util.spec_from_file_location("get205_v6_greybox_renderer", path)
    if not spec or not spec.loader:
        raise RuntimeError(f"cannot load v6 greybox renderer helper: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def scaled_report(report: dict[str, Any], scale: float, frame_id: str) -> dict[str, Any]:
    result = deepcopy(report)
    result["orthographicScale"] = scale
    result["frameId"] = frame_id
    result["facts"] = []
    return result


def render_collection_mask(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    report: dict[str, Any],
    renderer,
    collection_name: str,
    output: Path,
) -> dict[str, Any]:
    collection_states = {collection: collection.hide_render for collection in bpy.data.collections}
    diagnostic_state = renderer.diagnostic_render_state(scene)
    view_layer = scene.view_layers[0]
    previous_override = view_layer.material_override
    try:
        for collection in bpy.data.collections:
            collection.hide_render = collection.name != collection_name
        renderer.apply_diagnostic_render_state(scene)
        view_layer.material_override = renderer.emission_material(
            f"GET205 dense mask {collection_name}", (1.0, 1.0, 1.0, 1.0)
        )
        renderer.set_camera(camera, report, width=1440, height=900)
        scene.render.resolution_x = 1440
        scene.render.resolution_y = 900
        scene.render.resolution_percentage = 100
        scene.render.filepath = str(output)
        output.parent.mkdir(parents=True, exist_ok=True)
        bpy.context.view_layer.update()
        bpy.ops.render.render(write_still=True)
    finally:
        view_layer.material_override = previous_override
        for collection, hidden in collection_states.items():
            collection.hide_render = hidden
        renderer.restore_diagnostic_render_state(scene, diagnostic_state)

    image = bpy.data.images.load(str(output), check_existing=False)
    pixels = np.asarray(image.pixels[:], dtype=np.float32).reshape((-1, 4))
    visible_pixels = int(np.count_nonzero(np.max(pixels[:, :3], axis=1) > 0.5))
    bpy.data.images.remove(image)
    return {
        "collection": collection_name,
        "pixels": visible_pixels,
        "framePixels": 1440 * 900,
        "frameFraction": visible_pixels / (1440 * 900),
    }


def image_quadrant_coverage(path: Path) -> dict[str, float]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = np.asarray(image.pixels[:], dtype=np.float32).reshape((height, width, 4))
    visible = np.flipud(np.max(pixels[:, :, :3], axis=2) > 0.08)
    bpy.data.images.remove(image)
    middle_x = width // 2
    middle_y = height // 2
    return {
        "upperLeft": float(np.mean(visible[:middle_y, :middle_x])),
        "upperRight": float(np.mean(visible[:middle_y, middle_x:])),
        "lowerLeft": float(np.mean(visible[middle_y:, :middle_x])),
        "lowerRight": float(np.mean(visible[middle_y:, middle_x:])),
        "leftHalf": float(np.mean(visible[:, :middle_x])),
        "lowerHalf": float(np.mean(visible[middle_y:, :])),
    }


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
    output = manifest["outputs"]["greybox"]
    output_root = repo_root / output["root"]
    scene_path = output_root / output["scene"]
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the built dense-r1 scene before rendering: {scene_path}")
    if manifest["gates"]["sourceArtAllowed"] is not False:
        raise RuntimeError("source art must remain blocked at the density gate")

    renderer = load_base_renderer(repo_root)
    scene = bpy.context.scene
    camera = bpy.data.objects.get("GET205 V6 provisional camera")
    if not camera or camera.type != "CAMERA":
        raise RuntimeError("dense-r1 provisional camera is missing")

    normal_report = deepcopy(camera_report)
    desktop_zoom = float(manifest["cameraDerivation"]["firstDesktopTrial"]["zoom"])
    maximum_zoom = float(manifest["edgeSafety"]["maximumZoomOutTrial"])
    mobile_zoom = float(manifest["cameraDerivation"]["mobileTrial"]["zoom"])
    maximum_report = scaled_report(
        camera_report,
        float(camera_report["orthographicScale"]) * desktop_zoom / maximum_zoom,
        "maximum-zoom-out",
    )
    mobile_report = scaled_report(
        camera_report,
        float(camera_report["orthographicScale"]) * desktop_zoom / mobile_zoom,
        "mobile-sanity",
    )

    rendered_paths = []
    rendered_paths.append(renderer.render_frame(
        scene, camera, normal_report, output_root / output["normalPlay"], 1440, 900
    ))
    rendered_paths.append(renderer.render_frame(
        scene, camera, maximum_report, output_root / output["maximumZoomOut"], 1440, 900
    ))
    rendered_paths.append(renderer.render_frame(
        scene, camera, mobile_report, output_root / output["mobileSanity"], 390, 844
    ))
    rendered_paths.append(renderer.render_frame(
        scene, camera, normal_report, output_root / output["routeOverlay"], 1440, 900,
        route_overlay=True,
    ))
    rendered_paths.append(renderer.render_frame(
        scene, camera, normal_report, output_root / output["hiddenMissionKey"], 1440, 900,
        answer_key=True,
    ))

    perimeter_ground = bpy.data.collections.get("GET205_DENSE_PERIMETER_GROUND")
    perimeter_ground_state = perimeter_ground.hide_render if perimeter_ground else None
    try:
        if perimeter_ground:
            perimeter_ground.hide_render = True
        identity = renderer.render_identity_segmentation(
            scene,
            camera,
            normal_report,
            [parcel["id"] for parcel in manifest["parcels"]],
            output_root / output["identitySegmentation"],
            float(manifest["identityContributionGate"]["minimumFrameFractionPerIdentity"]),
        )
    finally:
        if perimeter_ground and perimeter_ground_state is not None:
            perimeter_ground.hide_render = perimeter_ground_state
    (output_root / output["identityReport"]).write_text(
        json.dumps(identity, indent=2) + "\n", encoding="utf-8"
    )
    directional_density = image_quadrant_coverage(
        output_root / output["identitySegmentation"]
    )
    legibility = renderer.measure_legibility(scene, camera, normal_report)
    named_ground = render_collection_mask(
        scene, camera, normal_report, renderer,
        "GET205_DENSE_NAMED_GROUND_MASK", output_root / output["namedGroundMask"],
    )
    perimeter = render_collection_mask(
        scene, camera, maximum_report, renderer,
        "GET205_V6_PERIMETER_BACKDROP", output_root / output["perimeterMask"],
    )
    rendered_paths.extend([
        output_root / output["identitySegmentation"],
        output_root / output["namedGroundMask"],
        output_root / output["perimeterMask"],
    ])

    build_metadata = read_json(output_root / "build-metadata.json")
    evidence = {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-greybox-evidence",
        "ticket": "GET-205",
        "stage": "density-greybox",
        "camera": {
            **camera_report,
            "normalPlay": {
                "viewport": {"width": 1440, "height": 900},
                "runtimeZoomTrial": desktop_zoom,
                "actorBodyPx": manifest["cameraDerivation"]["firstDesktopTrial"]["actorBodyPx"],
            },
            "maximumZoomOut": {
                "viewport": {"width": 1440, "height": 900},
                "runtimeZoomTrial": maximum_zoom,
                "orthographicScale": maximum_report["orthographicScale"],
            },
            "mobileSanity": {
                "viewport": {"width": 390, "height": 844},
                "runtimeZoomTrial": mobile_zoom,
                "actorBodyPx": manifest["cameraDerivation"]["mobileTrial"]["actorBodyPx"],
            },
        },
        "scene": build_metadata["scene"],
        "identity": {
            "meaningfulVisibleCount": identity["meaningfulVisibleCount"],
            "largestFrameFraction": identity["largestFrameFraction"],
            "largestIdentity": identity["largestIdentity"],
            "evidence": identity["evidence"],
            "directionalDensity": directional_density,
        },
        "legibility": legibility,
        "namedGroundMask": named_ground,
        "perimeterMask": perimeter,
        "rawFrameHasLabels": False,
        "downstreamBlocked": {
            "sourceArt": manifest["gates"]["sourceArtAllowed"] is False,
            "runtime": manifest["gates"]["runtimeMutationAllowed"] is False,
            "states": manifest["gates"]["stateBakeAllowed"] is False,
            "publication": manifest["gates"]["publicationAllowed"] is False,
        },
    }
    (output_root / "render-evidence.json").write_text(
        json.dumps(evidence, indent=2) + "\n", encoding="utf-8"
    )
    metadata = {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-greybox-render",
        "ticket": "GET-205",
        "stage": "requester-density-greybox-gate",
        "blender": bpy.app.version_string,
        "manifest": {"path": str(manifest_relative_path), "sha256": sha256_file(manifest_path)},
        "scene": {"path": str(scene_path.relative_to(repo_root)), "sha256": sha256_file(scene_path)},
        "renders": [
            {
                "path": str(path.relative_to(repo_root)),
                "sha256": sha256_file(path),
                "bytes": path.stat().st_size,
            }
            for path in rendered_paths
        ],
        "neutralGreyboxOnly": True,
        "facadeAuthoring": False,
        "lookDevelopment": False,
        "runtimeMutation": False,
        "publication": False,
    }
    (output_root / output["metadata"]).write_text(
        json.dumps(metadata, indent=2) + "\n", encoding="utf-8"
    )
    print(
        f"GET-205 {manifest['id']} greybox rendered: "
        f"{identity['meaningfulVisibleCount']} meaningful playable identities; "
        f"largest={identity['largestIdentity']}:{identity['largestFrameFraction']:.4f}; "
        f"perimeter max-zoom fraction={perimeter['frameFraction']:.4f}"
    )


if __name__ == "__main__":
    main()
