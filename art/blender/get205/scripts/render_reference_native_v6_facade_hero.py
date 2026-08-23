#!/usr/bin/env python3
"""Render the single GET-205 v6 source-derived blue-hour facade hero and masks."""

from __future__ import annotations

import argparse
import colorsys
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import bpy
import numpy as np


SCRIPT_DIRECTORY = Path(__file__).resolve().parent
if str(SCRIPT_DIRECTORY) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIRECTORY))

from build_reference_native_v6_greybox import UNIT_METERS  # noqa: E402
from render_reference_native_v6_greybox import (  # noqa: E402
    apply_diagnostic_render_state,
    diagnostic_render_state,
    emission_material,
    restore_diagnostic_render_state,
    set_camera,
)


HERO_MANIFEST = Path("art/blender/get205/manifests/reference-native-v6-facade-hero.json")
LAYOUT_MANIFEST = Path("art/blender/get205/manifests/reference-native-v6.json")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render the GET-205 v6 facade hero")
    parser.add_argument("--repo-root", type=Path, required=True)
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


def render_hero(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_manifest: dict[str, Any],
    output: Path,
) -> None:
    set_camera(camera, camera_manifest)
    scene.render.engine = "CYCLES"
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(output)
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)


def segmentation_palette(count: int) -> list[tuple[float, float, float, float]]:
    colors = []
    for index in range(count):
        hue = (index * 0.61803398875) % 1.0
        colors.append((*colorsys.hsv_to_rgb(hue, 0.78, 0.92), 1.0))
    return colors


def relevant_parcel_objects(scene: bpy.types.Scene) -> list[bpy.types.Object]:
    return [
        obj for obj in scene.objects
        if obj.type == "MESH" and isinstance(obj.get("get205_parcel_id"), str)
    ]


def snapshot_collections(scene: bpy.types.Scene) -> dict[bpy.types.Collection, bool]:
    return {collection: collection.hide_render for collection in bpy.data.collections}


def restore_collections(states: dict[bpy.types.Collection, bool]) -> None:
    for collection, hidden in states.items():
        collection.hide_render = hidden


def show_only_architecture() -> None:
    for collection in bpy.data.collections:
        collection.hide_render = collection.name != "GET205_V6_ARCHITECTURE"


def render_building_silhouette(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_manifest: dict[str, Any],
    output: Path,
) -> dict[str, Any]:
    collection_states = snapshot_collections(scene)
    diagnostic_state = diagnostic_render_state(scene)
    object_states = {
        obj: (obj.hide_render, obj.visible_camera)
        for obj in scene.objects
    }
    objects = [
        obj for obj in scene.objects
        if obj.type == "MESH" and isinstance(obj.get("get205_parcel_id"), str)
    ]
    original_materials = {obj: list(obj.data.materials) for obj in objects}
    white = emission_material("GET205 V6 facade building mask white", (1.0, 1.0, 1.0, 1.0))
    try:
        apply_diagnostic_render_state(scene)
        show_only_architecture()
        for obj in scene.objects:
            obj.hide_render = obj not in objects
        for obj in objects:
            obj.data.materials.clear()
            obj.data.materials.append(white)
        set_camera(camera, camera_manifest)
        scene.render.engine = "BLENDER_EEVEE"
        scene.render.resolution_x = 1440
        scene.render.resolution_y = 900
        scene.render.filepath = str(output)
        bpy.ops.render.render(write_still=True)
    finally:
        for obj, slots in original_materials.items():
            obj.data.materials.clear()
            for material in slots:
                obj.data.materials.append(material)
        for obj, (hidden, visible_camera) in object_states.items():
            obj.hide_render = hidden
            obj.visible_camera = visible_camera
        restore_collections(collection_states)
        restore_diagnostic_render_state(scene, diagnostic_state)
    metric = mask_metrics(output)
    return {
        "path": output.name,
        "sha256": sha256_file(output),
        "bytes": output.stat().st_size,
        "pixels": metric["pixels"],
        "box": metric["box"],
    }


def render_identity_segmentation(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_manifest: dict[str, Any],
    parcel_ids: list[str],
    output: Path,
    minimum_fraction: float,
    raw_hero: Path,
    surface_contract: dict[str, Any],
) -> dict[str, Any]:
    collection_states = snapshot_collections(scene)
    diagnostic_state = diagnostic_render_state(scene)
    object_states = {obj: obj.hide_render for obj in scene.objects}
    objects = relevant_parcel_objects(scene)
    original_materials = {obj: list(obj.data.materials) for obj in objects}
    palette = segmentation_palette(len(parcel_ids))
    materials = {
        parcel_id: emission_material(f"GET205 V6 facade identity mask {index:02d}", palette[index])
        for index, parcel_id in enumerate(parcel_ids)
    }
    try:
        apply_diagnostic_render_state(scene)
        show_only_architecture()
        for obj in scene.objects:
            obj.hide_render = obj not in objects
        for obj in objects:
            obj.data.materials.clear()
            obj.data.materials.append(materials[obj["get205_parcel_id"]])
        set_camera(camera, camera_manifest)
        scene.render.engine = "BLENDER_EEVEE"
        scene.render.resolution_x = 1440
        scene.render.resolution_y = 900
        scene.render.filepath = str(output)
        bpy.ops.render.render(write_still=True)
    finally:
        for obj, slots in original_materials.items():
            obj.data.materials.clear()
            for material in slots:
                obj.data.materials.append(material)
        for obj, hidden in object_states.items():
            obj.hide_render = hidden
        restore_collections(collection_states)
        restore_diagnostic_render_state(scene, diagnostic_state)

    image = bpy.data.images.load(str(output), check_existing=False)
    pixels = np.asarray(image.pixels[:], dtype=np.float32).reshape((-1, 4))[:, :3]
    palette_array = np.asarray([color[:3] for color in palette], dtype=np.float32)
    visible_indices = np.flatnonzero(np.max(pixels, axis=1) > 0.08)
    visible_pixels = pixels[visible_indices]
    counts = np.zeros(len(parcel_ids), dtype=np.int64)
    labels = np.full(len(pixels), -1, dtype=np.int16)
    for start in range(0, len(visible_pixels), 50000):
        batch = visible_pixels[start:start + 50000]
        distances = np.sum((batch[:, None, :] - palette_array[None, :, :]) ** 2, axis=2)
        assignments = np.argmin(distances, axis=1)
        labels[visible_indices[start:start + len(batch)]] = assignments
        counts += np.bincount(assignments, minlength=len(parcel_ids))
    bpy.data.images.remove(image)

    raw_image = bpy.data.images.load(str(raw_hero), check_existing=False)
    raw_pixels = np.asarray(raw_image.pixels[:], dtype=np.float32).reshape((-1, 4))[:, :3]
    bpy.data.images.remove(raw_image)
    frame_pixels = 1440 * 900
    identities = []
    feature_rows: list[tuple[str, np.ndarray]] = []
    minimum_surface_pixels = int(surface_contract["minimumSurfacePixelsPerIdentity"])
    for index, parcel_id in enumerate(parcel_ids):
        parcel_pixels = raw_pixels[labels == index]
        if len(parcel_pixels):
            luminance = (
                parcel_pixels[:, 0] * 0.2126
                + parcel_pixels[:, 1] * 0.7152
                + parcel_pixels[:, 2] * 0.0722
            )
            # Exclude practicals and bright windows: surface identity must be
            # visible in the non-emissive cladding, not inferred from light color.
            surface_pixels = parcel_pixels[luminance <= 0.22]
        else:
            surface_pixels = parcel_pixels
        surface_pixel_count = int(len(surface_pixels))
        feature = None
        if surface_pixel_count:
            surface_luminance = (
                surface_pixels[:, 0] * 0.2126
                + surface_pixels[:, 1] * 0.7152
                + surface_pixels[:, 2] * 0.0722
            )
            mean_rgb = np.mean(surface_pixels, axis=0)
            std_rgb = np.std(surface_pixels, axis=0)
            chroma = np.max(surface_pixels, axis=1) - np.min(surface_pixels, axis=1)
            feature = np.concatenate((
                mean_rgb * 2.0,
                std_rgb * 1.35,
                np.asarray([
                    np.percentile(surface_luminance, 10) * 1.4,
                    np.percentile(surface_luminance, 50) * 1.2,
                    np.percentile(surface_luminance, 90),
                    np.mean(chroma) * 1.4,
                ]),
            )).astype(np.float32)
        identity = {
            "id": parcel_id,
            "pixels": int(counts[index]),
            "frameFraction": int(counts[index]) / frame_pixels,
            "meaningful": int(counts[index]) / frame_pixels >= minimum_fraction,
            "surfacePixels": surface_pixel_count,
            "surfaceSignature": None if feature is None else [round(float(value), 6) for value in feature],
        }
        identities.append(identity)
        if identity["meaningful"] and surface_pixel_count >= minimum_surface_pixels and feature is not None:
            feature_rows.append((parcel_id, feature))

    clusters: list[dict[str, Any]] = []
    same_surface_distance = float(surface_contract["maximumSignatureDistanceForSameSurface"])
    for parcel_id, feature in sorted(feature_rows, key=lambda item: item[0]):
        match = next((
            cluster for cluster in clusters
            if float(np.linalg.norm(feature - cluster["feature"])) <= same_surface_distance
        ), None)
        if match is None:
            clusters.append({"representative": parcel_id, "members": [parcel_id], "feature": feature})
        else:
            match["members"].append(parcel_id)
    surface_clusters = [
        {"representative": cluster["representative"], "members": cluster["members"]}
        for cluster in clusters
    ]
    return {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-facade-hero-identity-report",
        "ticket": "GET-205",
        "evidence": "occlusion-aware-rendered-masks",
        "frame": {"width": 1440, "height": 900, "pixels": frame_pixels},
        "minimumMeaningfulFrameFraction": minimum_fraction,
        "meaningfulVisibleCount": len([item for item in identities if item["meaningful"]]),
        "largestFrameFraction": max(item["frameFraction"] for item in identities),
        "largestIdentity": max(identities, key=lambda item: item["frameFraction"])["id"],
        "surfaceEvidence": surface_contract["evidence"],
        "surfaceMinimumPixelsPerIdentity": minimum_surface_pixels,
        "surfaceMaximumSignatureDistanceForSameSurface": same_surface_distance,
        "surfaceEligibleIdentityCount": len(feature_rows),
        "surfaceDistinctIdentityCount": len(surface_clusters),
        "surfaceClusters": surface_clusters,
        "identities": identities,
    }


def mask_metrics(path: Path) -> dict[str, Any]:
    image = bpy.data.images.load(str(path), check_existing=False)
    pixels = np.asarray(image.pixels[:], dtype=np.float32).reshape((900, 1440, 4))
    visible = np.max(pixels[:, :, :3], axis=2) > 0.5
    count = int(np.count_nonzero(visible))
    ys, xs = np.nonzero(visible)
    bpy.data.images.remove(image)
    return {
        "pixels": count,
        "box": None if count == 0 else {
            "left": round(float(xs.min()) / 1440, 6),
            "top": round(float(ys.min()) / 900, 6),
            "right": round(float(xs.max() + 1) / 1440, 6),
            "bottom": round(float(ys.max() + 1) / 900, 6),
        },
    }


def measure_legibility(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_manifest: dict[str, Any],
    output_root: Path,
) -> dict[str, Any]:
    categories = [
        "barrier", "terminals", "transitPresence", "cafePresence",
        "drone", "sneakMouth", "foregroundRoofs",
    ]
    mesh_objects = [obj for obj in scene.objects if obj.type == "MESH"]
    original_materials = {obj: list(obj.data.materials) for obj in mesh_objects}
    original_camera_visibility = {obj: obj.visible_camera for obj in mesh_objects}
    collection_states = snapshot_collections(scene)
    diagnostic_state = diagnostic_render_state(scene)
    white = emission_material("GET205 V6 facade mask white", (1.0, 1.0, 1.0, 1.0))
    black = emission_material("GET205 V6 facade mask black", (0.0, 0.0, 0.0, 1.0))
    mask_root = output_root / ".legibility-masks"
    mask_root.mkdir(parents=True, exist_ok=True)
    measured: dict[str, Any] = {"evidence": "occlusion-aware-rendered-masks", "boxes": {}}
    try:
        apply_diagnostic_render_state(scene)
        for collection in bpy.data.collections:
            collection.hide_render = collection.name == "GET205_V6_LIGHTS"
        for obj in scene.objects:
            if obj.type != "MESH":
                obj.hide_render = True
        set_camera(camera, camera_manifest)
        scene.render.engine = "BLENDER_EEVEE"
        scene.render.resolution_x = 1440
        scene.render.resolution_y = 900
        for category in categories:
            for obj in mesh_objects:
                obj.visible_camera = (
                    True
                    if category == "foregroundRoofs" and obj.get("get205_foreground_roof_id")
                    else original_camera_visibility[obj]
                )
                obj.data.materials.clear()
                obj.data.materials.append(
                    white if obj.get("get205_legibility_category") == category else black
                )
            mask_path = mask_root / f"{category}.png"
            scene.render.filepath = str(mask_path)
            bpy.ops.render.render(write_still=True)
            metric = mask_metrics(mask_path)
            measured[f"{category}Pixels"] = metric["pixels"]
            measured["boxes"][category] = metric["box"]

        per_roof = []
        roof_ids = sorted({
            str(obj.get("get205_foreground_roof_id"))
            for obj in mesh_objects if obj.get("get205_foreground_roof_id")
        })
        for roof_id in roof_ids:
            for obj in mesh_objects:
                obj.visible_camera = (
                    True
                    if obj.get("get205_foreground_roof_id") == roof_id
                    else original_camera_visibility[obj]
                )
                obj.data.materials.clear()
                obj.data.materials.append(
                    white if obj.get("get205_foreground_roof_id") == roof_id else black
                )
            mask_path = mask_root / f"foregroundRoof.{roof_id}.png"
            scene.render.filepath = str(mask_path)
            bpy.ops.render.render(write_still=True)
            metric = mask_metrics(mask_path)
            span = 0.0 if metric["box"] is None else metric["box"]["bottom"] - metric["box"]["top"]
            per_roof.append({"id": roof_id, "frameHeightFraction": round(span, 6)})
        measured["foregroundRoofParcelSpans"] = per_roof
        measured["foregroundRoofMaximumParcelFrameHeightFraction"] = max(
            (item["frameHeightFraction"] for item in per_roof), default=0.0
        )
    finally:
        for obj, slots in original_materials.items():
            obj.visible_camera = original_camera_visibility[obj]
            obj.data.materials.clear()
            for material in slots:
                obj.data.materials.append(material)
        restore_collections(collection_states)
        restore_diagnostic_render_state(scene, diagnostic_state)
    return measured


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = repo_root / HERO_MANIFEST
    layout_path = repo_root / LAYOUT_MANIFEST
    manifest = read_json(manifest_path)
    layout = read_json(layout_path)
    output_root = repo_root / manifest["outputs"]["root"]
    scene_path = output_root / manifest["outputs"]["scene"]
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the built facade hero scene before rendering: {scene_path}")
    if manifest["gates"]["heroFrameAllowed"] is not True:
        raise RuntimeError("hero-frame render is not authorized")
    if any(manifest["gates"][gate] for gate in (
        "stateBakesAllowed", "cutoutsAllowed", "mobileProfileAllowed",
        "runtimeMutationAllowed", "publicationAllowed", "commitAuthorized",
    )):
        raise RuntimeError("downstream work must remain blocked during hero render")
    scene = bpy.context.scene
    camera = bpy.data.objects.get("GET205 V6 frozen camera")
    if camera is None or camera.type != "CAMERA":
        raise RuntimeError("frozen v6 hero camera is missing")
    output_root.mkdir(parents=True, exist_ok=True)

    raw_path = output_root / manifest["outputs"]["rawHero"]
    render_hero(scene, camera, manifest["camera"], raw_path)
    building_mask_path = output_root / manifest["outputs"]["buildingMask"]
    building_mask = render_building_silhouette(
        scene,
        camera,
        manifest["camera"],
        building_mask_path,
    )
    identity_path = output_root / "identity-segmentation.png"
    identity = render_identity_segmentation(
        scene,
        camera,
        manifest["camera"],
        [parcel["id"] for parcel in layout["parcels"]],
        identity_path,
        float(manifest["acceptance"]["missionLegibility"]["minimumIdentityFrameFraction"]),
        raw_path,
        manifest["acceptance"]["surfaceIdentity"],
    )
    (output_root / manifest["outputs"]["identityReport"]).write_text(
        json.dumps(identity, indent=2) + "\n", encoding="utf-8"
    )
    legibility = measure_legibility(scene, camera, manifest["camera"], output_root)
    render_metadata = {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-facade-hero-render",
        "ticket": "GET-205",
        "stage": "blue-hour-facade-hero-gate",
        "blender": bpy.app.version_string,
        "engine": "CYCLES",
        "device": "METAL",
        "samples": scene.cycles.samples,
        "camera": manifest["camera"],
        "rawHero": {
            "path": str(raw_path.relative_to(repo_root)),
            "sha256": sha256_file(raw_path),
            "bytes": raw_path.stat().st_size,
        },
        "buildingMask": building_mask,
        "identity": identity,
        "legibility": legibility,
        "stateBakes": False,
        "cutouts": False,
        "mobileProfile": False,
        "runtimeMutation": False,
        "publication": False,
        "commitAuthorized": False,
    }
    (output_root / "render-metadata.json").write_text(
        json.dumps(render_metadata, indent=2) + "\n", encoding="utf-8"
    )
    print(
        "GET-205 v6 facade hero rendered: "
        f"{identity['meaningfulVisibleCount']} meaningful identities; "
        f"largest {identity['largestIdentity']}={identity['largestFrameFraction']:.4f}"
    )


if __name__ == "__main__":
    main()
