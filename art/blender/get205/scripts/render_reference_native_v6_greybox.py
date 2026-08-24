#!/usr/bin/env python3
"""Render and inspect the GET-205 v6 reference-native raw greybox gate."""

from __future__ import annotations

import argparse
import colorsys
import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


MANIFEST_RELATIVE_PATH = Path("art/blender/get205/manifests/reference-native-v6.json")
UNIT_METERS = 3.0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render GET-205 v6 reference-native greybox")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--camera-report", type=Path, required=True)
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


def point_at(obj: bpy.types.Object, target: Vector) -> None:
    obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()


def set_contrast_look(scene: bpy.types.Scene, preferred: str) -> None:
    for candidate in (preferred, f"AgX - {preferred}", "AgX - Medium High Contrast", "None"):
        try:
            scene.view_settings.look = candidate
            return
        except TypeError:
            continue
    raise RuntimeError("no supported neutral contrast look")


def set_camera(
    camera: bpy.types.Object,
    report: dict[str, Any],
    width: int = 1440,
    height: int = 900,
    overview: bool = False,
) -> None:
    elevation = math.radians(float(report["elevationDegrees"]))
    if overview:
        target_layout = {"x": 20.5, "y": 20.5, "z": 2.25}
        orthographic_scale = 42.0
    else:
        target_layout = report["targetLayout"]
        orthographic_scale = float(report["orthographicScale"])
    target = Vector((
        float(target_layout["x"]) * UNIT_METERS,
        float(target_layout["y"]) * UNIT_METERS,
        float(target_layout["z"]) * UNIT_METERS,
    ))
    direction = Vector((
        math.cos(elevation) / math.sqrt(2),
        math.cos(elevation) / math.sqrt(2),
        math.sin(elevation),
    ))
    camera.location = target + direction * 520.0
    point_at(camera, target)
    camera.scale.x = -1.0
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = orthographic_scale * (width / height) * UNIT_METERS


def set_collection_state(name: str, visible: bool) -> None:
    collection = bpy.data.collections.get(name)
    if collection:
        collection.hide_render = not visible


def configure_normal_render(scene: bpy.types.Scene) -> None:
    scene.view_settings.view_transform = "AgX"
    set_contrast_look(scene, "Medium High Contrast")
    scene.view_settings.exposure = 0.65
    scene.view_settings.gamma = 1.0
    scene.render.image_settings.color_mode = "RGB"
    world = scene.world
    background = world.node_tree.nodes.get("Background") if world and world.node_tree else None
    if background:
        background.inputs["Color"].default_value = (0.035, 0.045, 0.055, 1.0)
        background.inputs["Strength"].default_value = 0.46


def render_frame(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_report: dict[str, Any],
    output: Path,
    width: int,
    height: int,
    overview: bool = False,
    route_overlay: bool = False,
    answer_key: bool = False,
) -> Path:
    set_collection_state("GET205_V6_ARCHITECTURE", True)
    set_collection_state("GET205_V6_PERIMETER_BACKDROP", True)
    set_collection_state("GET205_V6_GROUND", True)
    set_collection_state("GET205_V6_FIXTURES", True)
    set_collection_state("GET205_V6_PRESENCE", True)
    set_collection_state("GET205_V6_PROOF_PLAYER", True)
    set_collection_state("GET205_V6_ROUTE_OVERLAY", route_overlay)
    set_collection_state("GET205_V6_ANSWER_KEY", answer_key)
    configure_normal_render(scene)
    set_camera(camera, camera_report, width=width, height=height, overview=overview)
    answer_key_collection = bpy.data.collections.get("GET205_V6_ANSWER_KEY")
    for obj in answer_key_collection.objects if answer_key_collection else []:
        if obj.type == "FONT":
            obj.rotation_euler = (camera.location - obj.location).to_track_quat("Z", "Y").to_euler()
            obj.scale.x = -abs(obj.scale.x)
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)
    return output


def emission_material(name: str, color: tuple[float, float, float, float]) -> bpy.types.Material:
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Color"].default_value = color
    emission.inputs["Strength"].default_value = 1.0
    output = nodes.new("ShaderNodeOutputMaterial")
    material.node_tree.links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return material


def diagnostic_render_state(scene: bpy.types.Scene) -> dict[str, Any]:
    world = scene.world
    background = world.node_tree.nodes.get("Background") if world and world.node_tree else None
    return {
        "view_transform": scene.view_settings.view_transform,
        "look": scene.view_settings.look,
        "exposure": scene.view_settings.exposure,
        "gamma": scene.view_settings.gamma,
        "background_color": background.inputs["Color"].default_value[:] if background else None,
        "background_strength": background.inputs["Strength"].default_value if background else None,
    }


def apply_diagnostic_render_state(scene: bpy.types.Scene) -> None:
    scene.view_settings.view_transform = "Standard"
    set_contrast_look(scene, "Medium High Contrast")
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0
    world = scene.world
    background = world.node_tree.nodes.get("Background") if world and world.node_tree else None
    if background:
        background.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        background.inputs["Strength"].default_value = 0.0


def restore_diagnostic_render_state(scene: bpy.types.Scene, state: dict[str, Any]) -> None:
    scene.view_settings.view_transform = state["view_transform"]
    scene.view_settings.look = state["look"]
    scene.view_settings.exposure = state["exposure"]
    scene.view_settings.gamma = state["gamma"]
    world = scene.world
    background = world.node_tree.nodes.get("Background") if world and world.node_tree else None
    if background and state["background_color"] is not None:
        background.inputs["Color"].default_value = state["background_color"]
        background.inputs["Strength"].default_value = state["background_strength"]


def architecture_objects() -> list[bpy.types.Object]:
    collection = bpy.data.collections.get("GET205_V6_ARCHITECTURE")
    if not collection:
        raise RuntimeError("GET205_V6_ARCHITECTURE is missing")
    return [obj for obj in collection.all_objects if obj.type == "MESH"]


def hide_non_architecture() -> dict[str, bool]:
    states = {}
    for name in (
        "GET205_V6_GROUND",
        "GET205_V6_PERIMETER_BACKDROP",
        "GET205_V6_FIXTURES",
        "GET205_V6_PRESENCE",
        "GET205_V6_PROOF_PLAYER",
        "GET205_V6_ROUTE_OVERLAY",
        "GET205_V6_ANSWER_KEY",
    ):
        collection = bpy.data.collections.get(name)
        if collection:
            states[name] = collection.hide_render
            collection.hide_render = True
    architecture = bpy.data.collections.get("GET205_V6_ARCHITECTURE")
    if architecture:
        states[architecture.name] = architecture.hide_render
        architecture.hide_render = False
    return states


def restore_collection_states(states: dict[str, bool]) -> None:
    for name, hidden in states.items():
        collection = bpy.data.collections.get(name)
        if collection:
            collection.hide_render = hidden


def render_building_mask(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_report: dict[str, Any],
    output: Path,
) -> dict[str, Any]:
    states = hide_non_architecture()
    diagnostic_state = diagnostic_render_state(scene)
    view_layer = scene.view_layers[0]
    previous_override = view_layer.material_override
    try:
        apply_diagnostic_render_state(scene)
        view_layer.material_override = emission_material(
            "GET205 V6 building mask", (1.0, 1.0, 1.0, 1.0)
        )
        set_camera(camera, camera_report)
        scene.render.resolution_x = 1440
        scene.render.resolution_y = 900
        scene.render.filepath = str(output)
        bpy.ops.render.render(write_still=True)
    finally:
        view_layer.material_override = previous_override
        restore_collection_states(states)
        restore_diagnostic_render_state(scene, diagnostic_state)
    image = bpy.data.images.load(str(output), check_existing=False)
    pixels = np.asarray(image.pixels[:], dtype=np.float32).reshape((-1, 4))
    building_pixels = int(np.count_nonzero(np.max(pixels[:, :3], axis=1) > 0.5))
    bpy.data.images.remove(image)
    return {
        "buildingPixels": building_pixels,
        "framePixels": 1440 * 900,
        "buildingFrameFraction": building_pixels / (1440 * 900),
    }


def segmentation_palette(count: int) -> list[tuple[float, float, float, float]]:
    colors = []
    for index in range(count):
        hue = (index * 0.61803398875) % 1.0
        red, green, blue = colorsys.hsv_to_rgb(hue, 0.78, 0.92)
        colors.append((red, green, blue, 1.0))
    return colors


def render_identity_segmentation(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_report: dict[str, Any],
    parcel_ids: list[str],
    output: Path,
    minimum_fraction: float,
) -> dict[str, Any]:
    states = hide_non_architecture()
    diagnostic_state = diagnostic_render_state(scene)
    objects = architecture_objects()
    original_materials = {obj: list(obj.data.materials) for obj in objects}
    palette = segmentation_palette(len(parcel_ids))
    material_by_id = {
        parcel_id: emission_material(f"GET205 V6 identity mask {index:02d}", palette[index])
        for index, parcel_id in enumerate(parcel_ids)
    }
    try:
        apply_diagnostic_render_state(scene)
        for obj in objects:
            parcel_id = obj.get("get205_parcel_id")
            if parcel_id not in material_by_id:
                raise RuntimeError(f"architecture object lacks a canonical parcel ID: {obj.name}")
            obj.data.materials.clear()
            obj.data.materials.append(material_by_id[parcel_id])
        set_camera(camera, camera_report)
        scene.render.resolution_x = 1440
        scene.render.resolution_y = 900
        scene.render.filepath = str(output)
        bpy.ops.render.render(write_still=True)
    finally:
        for obj, materials in original_materials.items():
            obj.data.materials.clear()
            for material in materials:
                obj.data.materials.append(material)
        restore_collection_states(states)
        restore_diagnostic_render_state(scene, diagnostic_state)

    image = bpy.data.images.load(str(output), check_existing=False)
    pixels = np.asarray(image.pixels[:], dtype=np.float32).reshape((-1, 4))[:, :3]
    palette_array = np.asarray([color[:3] for color in palette], dtype=np.float32)
    visible = np.max(pixels, axis=1) > 0.08
    visible_indices = np.flatnonzero(visible)
    visible_pixels = pixels[visible]
    counts = np.zeros(len(parcel_ids), dtype=np.int64)
    owners = np.full(len(pixels), -1, dtype=np.int16)
    batch_size = 50000
    for start in range(0, len(visible_pixels), batch_size):
        batch = visible_pixels[start:start + batch_size]
        distances = np.sum((batch[:, None, :] - palette_array[None, :, :]) ** 2, axis=2)
        nearest = np.argmin(distances, axis=1)
        counts += np.bincount(nearest, minlength=len(parcel_ids))
        owners[visible_indices[start:start + batch_size]] = nearest
    bpy.data.images.remove(image)

    frame_pixels = 1440 * 900
    identities = []
    for index, parcel_id in enumerate(parcel_ids):
        fraction = int(counts[index]) / frame_pixels
        identity_indices = np.flatnonzero(owners == index)
        columns = identity_indices % 1440
        rows = 899 - identity_indices // 1440
        bounding_box = None
        directional_pixels = {
            "upperLeft": 0,
            "upperRight": 0,
            "lowerLeft": 0,
            "lowerRight": 0,
        }
        if len(identity_indices) > 0:
            bounding_box = {
                "left": round(float(np.min(columns)) / 1440, 6),
                "top": round(float(np.min(rows)) / 900, 6),
                "right": round(float(np.max(columns) + 1) / 1440, 6),
                "bottom": round(float(np.max(rows) + 1) / 900, 6),
            }
            upper = rows < 450
            left = columns < 720
            directional_pixels = {
                "upperLeft": int(np.count_nonzero(upper & left)),
                "upperRight": int(np.count_nonzero(upper & ~left)),
                "lowerLeft": int(np.count_nonzero(~upper & left)),
                "lowerRight": int(np.count_nonzero(~upper & ~left)),
            }
        identities.append({
            "id": parcel_id,
            "pixels": int(counts[index]),
            "frameFraction": fraction,
            "meaningful": fraction >= minimum_fraction,
            "maskColorLinear": [round(value, 6) for value in palette[index][:3]],
            "boundingBox": bounding_box,
            "directionalPixels": directional_pixels,
        })
    meaningful = [identity for identity in identities if identity["meaningful"]]
    return {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-identity-report",
        "ticket": "GET-205",
        "evidence": "occlusion-aware-rendered-masks",
        "frame": {"width": 1440, "height": 900, "pixels": frame_pixels},
        "minimumMeaningfulFrameFraction": minimum_fraction,
        "meaningfulVisibleCount": len(meaningful),
        "largestFrameFraction": max(identity["frameFraction"] for identity in identities),
        "largestIdentity": max(identities, key=lambda identity: identity["frameFraction"])["id"],
        "identities": identities,
    }


def measure_legibility(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_report: dict[str, Any],
) -> dict[str, Any]:
    categories = [
        "barrier",
        "terminals",
        "transitPresence",
        "cafePresence",
        "drone",
        "sneakMouth",
        "foregroundRoofs",
    ]
    scene_objects = list(scene.objects)
    white_material = emission_material("GET205 V6 legibility mask white", (1.0, 1.0, 1.0, 1.0))
    black_material = emission_material("GET205 V6 legibility mask black", (0.0, 0.0, 0.0, 1.0))
    diagnostic_state = diagnostic_render_state(scene)
    original_visibility = {obj: obj.hide_render for obj in scene_objects}
    mesh_objects = [obj for obj in scene_objects if obj.type == "MESH"]
    original_materials = {obj: list(obj.data.materials) for obj in mesh_objects}
    answer_key = bpy.data.collections.get("GET205_V6_ANSWER_KEY")
    route_overlay = bpy.data.collections.get("GET205_V6_ROUTE_OVERLAY")
    collection_states = {
        collection: collection.hide_render
        for collection in (answer_key, route_overlay)
        if collection is not None
    }
    for obj in scene.objects:
        category = obj.get("get205_legibility_category")
        if category:
            obj["get205_legibility_mask_member"] = category
    measured: dict[str, Any] = {"evidence": "occlusion-aware-rendered-masks", "boxes": {}}
    mask_root = Path(scene.render.filepath).parent / ".legibility-masks"
    mask_root.mkdir(parents=True, exist_ok=True)
    try:
        apply_diagnostic_render_state(scene)
        if answer_key:
            answer_key.hide_render = True
        if route_overlay:
            route_overlay.hide_render = False
        set_camera(camera, camera_report, width=1440, height=900)
        scene.render.resolution_x = 1440
        scene.render.resolution_y = 900
        for category in categories:
            for obj in mesh_objects:
                obj.data.materials.clear()
                obj.data.materials.append(
                    white_material
                    if obj.get("get205_legibility_mask_member") == category
                    else black_material
                )
            mask_path = mask_root / f"{category}.png"
            scene.render.filepath = str(mask_path)
            bpy.ops.render.render(write_still=True)
            image = bpy.data.images.load(str(mask_path), check_existing=False)
            pixels = np.asarray(image.pixels[:], dtype=np.float32).reshape((900, 1440, 4))
            visible = np.max(pixels[:, :, :3], axis=2) > 0.5
            count = int(np.count_nonzero(visible))
            ys, xs = np.nonzero(visible)
            measured[f"{category}Pixels"] = count
            measured["boxes"][category] = None if count == 0 else {
                "left": round(float(xs.min()) / 1440, 6),
                "top": round(float(ys.min()) / 900, 6),
                "right": round(float(xs.max() + 1) / 1440, 6),
                "bottom": round(float(ys.max() + 1) / 900, 6),
            }
            bpy.data.images.remove(image)
        foreground_box = measured["boxes"]["foregroundRoofs"]
        measured["foregroundRoofFrameHeightFraction"] = (
            0.0 if foreground_box is None else
            round(foreground_box["bottom"] - foreground_box["top"], 6)
        )
        per_roof_spans: list[dict[str, Any]] = []
        foreground_roof_ids = sorted({
            str(obj.get("get205_foreground_roof_id"))
            for obj in mesh_objects
            if obj.get("get205_foreground_roof_id")
        })
        for roof_id in foreground_roof_ids:
            for obj in mesh_objects:
                obj.data.materials.clear()
                obj.data.materials.append(
                    white_material
                    if obj.get("get205_foreground_roof_id") == roof_id
                    else black_material
                )
            mask_path = mask_root / f"foregroundRoof.{roof_id}.png"
            scene.render.filepath = str(mask_path)
            bpy.ops.render.render(write_still=True)
            image = bpy.data.images.load(str(mask_path), check_existing=False)
            pixels = np.asarray(image.pixels[:], dtype=np.float32).reshape((900, 1440, 4))
            visible = np.max(pixels[:, :, :3], axis=2) > 0.5
            ys, _ = np.nonzero(visible)
            span = 0.0 if len(ys) == 0 else float(ys.max() + 1 - ys.min()) / 900
            per_roof_spans.append({"id": roof_id, "frameHeightFraction": round(span, 6)})
            bpy.data.images.remove(image)
        measured["foregroundRoofParcelSpans"] = per_roof_spans
        measured["foregroundRoofMaximumParcelFrameHeightFraction"] = round(
            max((item["frameHeightFraction"] for item in per_roof_spans), default=0.0),
            6,
        )
    finally:
        for obj, hidden in original_visibility.items():
            obj.hide_render = hidden
            if "get205_legibility_mask_member" in obj:
                del obj["get205_legibility_mask_member"]
        for obj, materials in original_materials.items():
            obj.data.materials.clear()
            for material in materials:
                obj.data.materials.append(material)
        for collection, hidden in collection_states.items():
            collection.hide_render = hidden
        restore_diagnostic_render_state(scene, diagnostic_state)
    return measured


def verify_camera_projection(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    camera_report: dict[str, Any],
) -> list[dict[str, Any]]:
    set_camera(camera, camera_report)
    bpy.context.view_layer.update()
    facts = []
    for fact in camera_report["facts"]:
        point = fact["evidencePoint"]
        projected = world_to_camera_view(
            scene,
            camera,
            Vector((point["x"] * UNIT_METERS, point["y"] * UNIT_METERS, point["z"] * UNIT_METERS)),
        )
        actual = {"x": float(projected.x), "y": 1.0 - float(projected.y)}
        expected = fact["normalizedPosition"]
        facts.append({
            "id": fact["id"],
            "expected": expected,
            "actual": {"x": round(actual["x"], 6), "y": round(actual["y"], 6)},
            "delta": {
                "x": round(actual["x"] - expected["x"], 6),
                "y": round(actual["y"] - expected["y"], 6),
            },
            "matches": abs(actual["x"] - expected["x"]) <= 0.002 and
                abs(actual["y"] - expected["y"]) <= 0.002,
        })
    return facts


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = repo_root / MANIFEST_RELATIVE_PATH
    manifest = read_json(manifest_path)
    camera_report_path = args.camera_report.expanduser().resolve()
    camera_report = read_json(camera_report_path)
    output = manifest["outputs"]["greybox"]
    output_root = repo_root / output["root"]
    scene_path = output_root / output["scene"]
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the built v6 scene before rendering: {scene_path}")

    scene = bpy.context.scene
    camera = bpy.data.objects.get("GET205 V6 provisional camera")
    if not camera or camera.type != "CAMERA":
        raise RuntimeError("GET-205 v6 provisional camera is missing")
    raw_frame_has_labels = False
    if any(obj.get("get205_answer_key_label") for obj in bpy.context.scene.objects
           if not obj.users_collection[0].hide_render):
        raise RuntimeError("answer-key label leaked into the raw render collections")

    raw = render_frame(
        scene, camera, camera_report, output_root / output["rawHero"], 1440, 900
    )
    overview = render_frame(
        scene, camera, camera_report, output_root / output["overview"], 1920, 1080,
        overview=True,
    )
    route = render_frame(
        scene, camera, camera_report, output_root / output["routeOverlay"], 1440, 900,
        route_overlay=True,
    )
    key = render_frame(
        scene, camera, camera_report, output_root / output["hiddenMissionKey"], 1440, 900,
        answer_key=True,
    )
    mask = render_building_mask(
        scene, camera, camera_report, output_root / output["buildingMask"]
    )
    identity = render_identity_segmentation(
        scene,
        camera,
        camera_report,
        [parcel["id"] for parcel in manifest["parcels"]],
        output_root / output["identitySegmentation"],
        float(manifest["identityContributionGate"]["minimumFrameFractionPerIdentity"]),
    )
    identity_path = output_root / output["identityReport"]
    identity_path.write_text(json.dumps(identity, indent=2) + "\n", encoding="utf-8")

    blender_projection = verify_camera_projection(scene, camera, camera_report)
    legibility = measure_legibility(scene, camera, camera_report)
    camera_report["blenderVersion"] = bpy.app.version_string
    camera_report["blenderProjection"] = blender_projection
    camera_report["blenderProjectionValid"] = all(fact["matches"] for fact in blender_projection)
    camera_report_path.write_text(json.dumps(camera_report, indent=2) + "\n", encoding="utf-8")

    build_metadata_path = output_root / "build-metadata.json"
    build_metadata = read_json(build_metadata_path)
    evidence = {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-greybox-evidence",
        "ticket": "GET-205",
        "camera": camera_report,
        "scene": build_metadata["scene"],
        "identity": {
            "meaningfulVisibleCount": identity["meaningfulVisibleCount"],
            "largestFrameFraction": identity["largestFrameFraction"],
            "largestIdentity": identity["largestIdentity"],
            "evidence": identity["evidence"],
        },
        "buildingMask": mask,
        "legibility": legibility,
        "rawFrameHasLabels": raw_frame_has_labels,
    }
    (output_root / "render-evidence.json").write_text(
        json.dumps(evidence, indent=2) + "\n", encoding="utf-8"
    )
    rendered = [
        raw,
        overview,
        route,
        key,
        output_root / output["buildingMask"],
        output_root / output["identitySegmentation"],
    ]
    metadata = {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-greybox-render",
        "ticket": "GET-205",
        "stage": "requester-raw-greybox-gate",
        "blender": bpy.app.version_string,
        "manifest": {"path": str(MANIFEST_RELATIVE_PATH), "sha256": sha256_file(manifest_path)},
        "scene": {"path": str(scene_path.relative_to(repo_root)), "sha256": sha256_file(scene_path)},
        "cameraReport": {
            "path": str(camera_report_path.relative_to(repo_root)),
            "sha256": sha256_file(camera_report_path),
            "frozen": False,
        },
        "renders": [
            {
                "path": str(path.relative_to(repo_root)),
                "sha256": sha256_file(path),
                "bytes": path.stat().st_size,
            }
            for path in rendered
        ],
        "rawFrameHasLabels": raw_frame_has_labels,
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
        "GET-205 v6 raw greybox rendered: "
        f"{identity['meaningfulVisibleCount']} meaningful identities; "
        f"largest {identity['largestIdentity']}={identity['largestFrameFraction']:.4f}; "
        f"building fraction={mask['buildingFrameFraction']:.4f}"
    )


if __name__ == "__main__":
    main()
