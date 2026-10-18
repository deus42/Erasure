"""Render five approval-gated GET-205 blue-hour look samples.

Each sample reopens the same recoverable v4 scene, preserves the registered
geometry and camera, applies source-level material/light changes, and renders
one people-free 1440x900 Cycles frame. Production masters, cutouts, and runtime
publication remain forbidden until requester approval.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any, Iterable

import bpy
from mathutils import Vector


REPO_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_MANIFEST = (
    REPO_ROOT / "art/blender/get205/manifests/wet-blue-black-v4-samples.json"
)
CAMERA_NAME = "GET204 City registered camera"
SCALE_PROOF_COLLECTION = "GET204_MISSION_DISTRICT_SCALE_PROOF"
WET_GROUND_MATERIALS = (
    "GET204 City restrained asphalt",
    "GET204 City asphalt repair",
    "GET204 City damp concrete",
    "GET204 City inhabited block paving",
    "GET204 City patched alley",
    "GET204 City worn curb",
    "GET204 City road marking",
)
GROUND_BASE_COLORS = {
    "GET204 City restrained asphalt": (0.016, 0.021, 0.026),
    "GET204 City asphalt repair": (0.012, 0.017, 0.021),
    "GET204 City damp concrete": (0.052, 0.061, 0.069),
    "GET204 City inhabited block paving": (0.043, 0.05, 0.056),
    "GET204 City patched alley": (0.014, 0.02, 0.025),
    "GET204 City worn curb": (0.07, 0.074, 0.075),
    "GET204 City road marking": (0.22, 0.21, 0.18),
}
FACADE_MATERIALS = (
    "BlackPanels",
    "BlackPanelsLong",
    "BrownPanels",
    "DecorGPanels",
    "MetalBlack",
    "MetalPanels",
    "MetalStriated",
    "Panels",
    "Props",
    "SolarPanels",
    "Tar",
    "WhitePanels",
    "Ads",
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--sample-id", action="append", default=[])
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    return parser.parse_args(argv)


def load_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def rounded(values: Iterable[float], digits: int = 7) -> list[float]:
    return [round(float(value), digits) for value in values]


def clamp(value: float, minimum: float, maximum: float) -> float:
    return max(minimum, min(maximum, value))


def active_shader(material_name: str) -> bpy.types.Node:
    material = bpy.data.materials.get(material_name)
    if material is None or material.node_tree is None:
        raise RuntimeError(f"Required material is missing: {material_name}")
    shader = next(
        (node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"),
        None,
    )
    if shader is None:
        raise RuntimeError(f"Principled shader is missing: {material_name}")
    return shader


def set_shader_input(
    material_name: str,
    input_name: str,
    value: Any,
) -> None:
    socket = active_shader(material_name).inputs.get(input_name)
    if socket is None:
        raise RuntimeError(f"{material_name} has no {input_name} input")
    socket.default_value = value


def cluster_geometry_snapshot() -> dict[str, Any]:
    grouped: dict[str, list[dict[str, Any]]] = {}
    for obj in bpy.data.objects:
        cluster_id = obj.get("get204_cluster_id")
        if not cluster_id:
            continue
        record: dict[str, Any] = {
            "name": obj.name,
            "type": obj.type,
            "matrixWorld": rounded(value for row in obj.matrix_world for value in row),
        }
        if obj.type == "MESH":
            record.update(
                {
                    "vertices": len(obj.data.vertices),
                    "edges": len(obj.data.edges),
                    "polygons": len(obj.data.polygons),
                }
            )
        grouped.setdefault(str(cluster_id), []).append(record)
    for records in grouped.values():
        records.sort(key=lambda record: str(record["name"]))
    payload = json.dumps(grouped, sort_keys=True, separators=(",", ":")).encode(
        "utf-8"
    )
    return {
        "clusterCount": len(grouped),
        "clusterIds": sorted(grouped),
        "sha256": hashlib.sha256(payload).hexdigest(),
    }


def configure_cycles(scene: bpy.types.Scene, render: dict[str, Any]) -> list[dict[str, Any]]:
    scene.render.engine = str(render["engine"])
    addon = bpy.context.preferences.addons.get("cycles")
    if addon is None:
        raise RuntimeError("Cycles addon is unavailable")
    preferences = addon.preferences
    preferences.compute_device_type = str(render["computeDevice"])
    preferences.get_devices()
    devices = []
    metal_enabled = False
    for device in preferences.devices:
        device.use = device.type == str(render["computeDevice"])
        metal_enabled = metal_enabled or bool(device.use)
        devices.append({"name": device.name, "type": device.type, "use": bool(device.use)})
    if not metal_enabled:
        raise RuntimeError("No Metal Cycles device is available")

    scene.cycles.device = "GPU"
    scene.cycles.samples = int(render["samples"])
    scene.cycles.use_adaptive_sampling = bool(render["adaptiveSampling"])
    scene.cycles.adaptive_threshold = float(render["adaptiveThreshold"])
    scene.cycles.use_denoising = bool(render["denoising"])
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 6
    scene.cycles.transmission_bounces = 4
    scene.cycles.transparent_max_bounces = 4
    scene.cycles.use_light_tree = True
    scene.render.use_persistent_data = True
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    return devices


def point_at(obj: bpy.types.Object, target: Vector) -> None:
    obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()


def aim_registered_camera(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    entry: dict[str, Any],
) -> None:
    unit = 3.0
    tile_width = 64.0
    elevation = math.radians(float(entry["elevationDegrees"]))
    zoom = float(entry["renderZoom"])
    pixels_per_meter = (tile_width / 2.0) * math.sqrt(2.0) / unit
    layout_follow_offset = 80.0 / (
        pixels_per_meter * zoom * math.sin(elevation) * math.sqrt(2.0) * unit
    )
    target_layout = entry["targetLayout"]
    target = Vector(
        (
            (float(target_layout["x"]) - layout_follow_offset) * unit,
            (float(target_layout["y"]) - layout_follow_offset) * unit,
            4.0,
        )
    )
    azimuth = math.radians(float(entry["azimuthDegrees"]))
    direction = Vector(
        (
            math.cos(elevation) * math.cos(azimuth),
            math.cos(elevation) * math.sin(azimuth),
            math.sin(elevation),
        )
    )
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = int(entry["height"]) / (pixels_per_meter * zoom)
    camera.location = target + direction * 780.0
    point_at(camera, target)
    camera.scale.x = -abs(camera.scale.x)
    scene.camera = camera
    scene.render.resolution_x = int(entry["width"])
    scene.render.resolution_y = int(entry["height"])
    scene.render.resolution_percentage = 100
    scene.render.pixel_aspect_x = 1.0
    scene.render.pixel_aspect_y = 1.0
    bpy.context.view_layer.update()


def tune_world_and_lights(scene: bpy.types.Scene, look: dict[str, Any]) -> None:
    world = scene.world
    if world is None or world.node_tree is None:
        raise RuntimeError("Authored world node tree is unavailable")
    background = next(
        (node for node in world.node_tree.nodes if node.type == "BACKGROUND"),
        None,
    )
    if background is None:
        raise RuntimeError("Authored world background is unavailable")
    background.inputs["Color"].default_value = tuple(look["worldColor"])
    background.inputs["Strength"].default_value = float(look["worldStrength"])
    world.color = tuple(look["worldColor"])[:3]

    for obj in bpy.data.objects:
        if obj.type != "LIGHT":
            continue
        light = obj.data
        if obj.name == "GET204 City upper-left key":
            light.energy = float(look["keyEnergy"])
            light.color = (0.34, 0.52, 0.82)
        elif obj.name == "GET204 City cool institutional fill":
            light.energy = float(look["fillEnergy"])
            light.color = (0.18, 0.36, 0.64)
        elif ".light." in obj.name:
            light.energy = float(look["warmLightEnergy"])
            light.color = (1.0, 0.58, 0.27)
            if hasattr(light, "shadow_soft_size"):
                light.shadow_soft_size = float(look["warmLightRadius"])
        elif ".practical." in obj.name:
            light.energy = float(look["practicalEnergy"])
            light.color = (1.0, 0.5, 0.2)
            if hasattr(light, "shadow_soft_size"):
                light.shadow_soft_size = float(look["practicalRadius"])
        elif obj.name == "GET204.CITY.contact-stall.public.light":
            light.energy = float(look["contactEnergy"])
            light.color = (1.0, 0.44, 0.15)
            if hasattr(light, "shadow_soft_size"):
                light.shadow_soft_size = float(look["contactRadius"])


def tune_ground(look: dict[str, Any]) -> None:
    color_scale = tuple(float(value) for value in look["groundColorScale"])
    albedo_spread = float(look["groundAlbedoSpread"])
    for material_name in WET_GROUND_MATERIALS:
        material = bpy.data.materials.get(material_name)
        if material is None or material.node_tree is None:
            raise RuntimeError(f"Wet source material is missing: {material_name}")
        nodes = material.node_tree.nodes
        base_ramp = nodes.get("Color Ramp")
        roughness_ramp = nodes.get("Color Ramp.001")
        macro = nodes.get("Noise Texture")
        micro = nodes.get("Noise Texture.001")
        micro_mix = nodes.get("Mix (Legacy)")
        micro_roughness = nodes.get("Map Range")
        bump = nodes.get("Bump")
        if None in (
            base_ramp,
            roughness_ramp,
            macro,
            micro,
            micro_mix,
            micro_roughness,
            bump,
        ):
            raise RuntimeError(f"Wet shader contract is incomplete: {material_name}")

        base_color = GROUND_BASE_COLORS[material_name]
        elements = sorted(base_ramp.color_ramp.elements, key=lambda item: item.position)
        denominator = max(1, len(elements) - 1)
        for index, element in enumerate(elements):
            normalized = index / denominator
            variation = 1.0 + ((normalized * 2.0) - 1.0) * albedo_spread
            if material_name == "GET204 City road marking":
                channel_scale = (float(look["markingValueScale"]),) * 3
            else:
                channel_scale = color_scale
            element.color = tuple(
                clamp(base_color[channel] * channel_scale[channel] * variation, 0.0, 1.0)
                if channel < 3
                else 1.0
                for channel in range(4)
            )

        roughness_elements = sorted(
            roughness_ramp.color_ramp.elements,
            key=lambda item: item.position,
        )
        for index, element in enumerate(roughness_elements):
            scale = (
                float(look["puddleRoughnessScale"])
                if index < 2
                else float(look["baseRoughnessScale"])
            )
            value = clamp(float(element.color[0]) * scale, 0.015, 0.65)
            element.color = (value, value, value, 1.0)
        macro.inputs["Scale"].default_value *= float(look["macroScaleMultiplier"])
        micro.inputs["Scale"].default_value *= float(look["microScaleMultiplier"])
        micro_mix.inputs[0].default_value = float(look["microColorMix"])
        micro_roughness.inputs["To Max"].default_value = float(
            look["microRoughnessMax"]
        )
        bump.inputs["Strength"].default_value *= float(look["bumpStrengthMultiplier"])
        bump.inputs["Distance"].default_value *= float(look["bumpDistanceMultiplier"])
        shader = active_shader(material_name)
        shader.inputs["Coat Weight"].default_value *= float(look["coatWeightScale"])
        shader.inputs["Specular IOR Level"].default_value = 0.46

    puddle_shader = active_shader("GET204 City rain puddle")
    puddle_shader.inputs["Roughness"].default_value = clamp(
        0.02 * float(look["puddleRoughnessScale"]), 0.02, 0.08
    )
    puddle_shader.inputs["Coat Weight"].default_value *= float(
        look["coatWeightScale"]
    )
    substrate = active_shader("GET204 City district substrate")
    substrate.inputs["Base Color"].default_value = tuple(
        GROUND_BASE_COLORS["GET204 City asphalt repair"][channel]
        * color_scale[channel]
        * 0.72
        if channel < 3
        else 1.0
        for channel in range(4)
    )
    substrate.inputs["Roughness"].default_value = 0.42
    substrate.inputs["Coat Weight"].default_value = 0.05


def tune_facades(look: dict[str, Any]) -> None:
    shadow_floor = tuple(float(value) for value in look["facadeShadowFloor"])
    for material_name in FACADE_MATERIALS:
        material = bpy.data.materials.get(material_name)
        if material is None or material.node_tree is None:
            raise RuntimeError(f"Facade source material is missing: {material_name}")
        for node in material.node_tree.nodes:
            if node.name.endswith("desaturate"):
                node.inputs["Saturation"].default_value = clamp(
                    float(node.inputs["Saturation"].default_value)
                    * float(look["facadeSaturationScale"]),
                    0.0,
                    2.0,
                )
                node.inputs["Value"].default_value = clamp(
                    float(node.inputs["Value"].default_value)
                    * float(look["facadeValueScale"]),
                    0.0,
                    2.0,
                )
            elif node.name.endswith("cool multiply"):
                node.inputs[0].default_value = clamp(
                    float(node.inputs[0].default_value)
                    * float(look["facadeTintScale"]),
                    0.0,
                    1.0,
                )
            elif node.name.endswith("wet roughness"):
                node.inputs["To Min"].default_value = clamp(
                    float(node.inputs["To Min"].default_value)
                    * float(look["facadeRoughnessMinScale"]),
                    0.08,
                    0.7,
                )
                node.inputs["To Max"].default_value = clamp(
                    float(node.inputs["To Max"].default_value)
                    * float(look["facadeRoughnessMaxScale"]),
                    0.12,
                    0.8,
                )
        shader = active_shader(material_name)
        base_socket = shader.inputs["Base Color"]
        incoming = next(
            (
                link
                for link in material.node_tree.links
                if link.to_socket == base_socket
            ),
            None,
        )
        if incoming is not None:
            source_output = incoming.from_socket
            material.node_tree.links.remove(incoming)
            lift = material.node_tree.nodes.new("ShaderNodeMixRGB")
            lift.name = f"GET205 sample {material_name} facadeShadowFloor"
            lift.blend_type = "ADD"
            lift.inputs[0].default_value = 1.0
            lift.inputs[2].default_value = shadow_floor
            lift.use_clamp = True
            material.node_tree.links.new(source_output, lift.inputs[1])
            material.node_tree.links.new(lift.outputs["Color"], base_socket)
        else:
            base_socket.default_value = tuple(
                clamp(
                    float(base_socket.default_value[channel]) + shadow_floor[channel],
                    0.0,
                    1.0,
                )
                if channel < 3
                else 1.0
                for channel in range(4)
            )


def tune_emissives(look: dict[str, Any]) -> None:
    warm_values = {
        "GET205 v4 window amber active": (
            float(look["windowActiveEmission"]),
            (1.0, 0.56, 0.26, 1.0),
        ),
        "GET205 v4 window amber dim": (
            float(look["windowDimEmission"]),
            (0.72, 0.3, 0.075, 1.0),
        ),
        "GET205 v4 glass window amber active": (
            float(look["glassActiveEmission"]),
            (1.0, 0.58, 0.28, 1.0),
        ),
        "GET205 v4 glass window amber dim": (
            float(look["glassDimEmission"]),
            (0.58, 0.24, 0.055, 1.0),
        ),
    }
    for material_name, (strength, color) in warm_values.items():
        set_shader_input(material_name, "Emission Color", color)
        set_shader_input(material_name, "Emission Strength", strength)

    for material_name in (
        "GET204 City device cyan",
        "GET205 identity technology cyan",
    ):
        shader = active_shader(material_name)
        shader.inputs["Emission Strength"].default_value *= float(
            look["cyanEmissionScale"]
        )
    threat = active_shader("GET204 City threat crimson")
    threat.inputs["Emission Strength"].default_value *= float(
        look["redEmissionScale"]
    )
    sodium = active_shader("GET204 City sodium practical")
    sodium.inputs["Emission Color"].default_value = (1.0, 0.5, 0.2, 1.0)
    sodium.inputs["Emission Strength"].default_value = 4.8


def hidden_scale_proof_objects() -> list[bpy.types.Object]:
    return [
        obj
        for obj in bpy.context.scene.objects
        if any(
            collection.name == SCALE_PROOF_COLLECTION
            for collection in obj.users_collection
        )
    ]


def render_sample(
    scene: bpy.types.Scene,
    output: Path,
) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    scene.render.filepath = str(output)
    hidden = hidden_scale_proof_objects()
    prior = {obj.name: bool(obj.hide_render) for obj in hidden}
    for obj in hidden:
        obj.hide_render = True
    try:
        bpy.ops.render.render(write_still=True)
    finally:
        for obj in hidden:
            obj.hide_render = prior[obj.name]


def validate_manifest(manifest: dict[str, Any]) -> None:
    if manifest.get("stage") != "blue-hour-hero-look-samples":
        raise RuntimeError("Sample renderer accepts only the blue-hour look-sample stage")
    gates = manifest.get("gates", {})
    if not bool(gates.get("requesterHeroApprovalRequired")):
        raise RuntimeError("Sample renderer requires requester hero approval")
    for forbidden in (
        "productionMastersAllowed",
        "foregroundCutoutsAllowed",
        "runtimeMutationAllowed",
    ):
        if bool(gates.get(forbidden)):
            raise RuntimeError(f"Sample renderer refuses enabled gate: {forbidden}")
    camera = manifest.get("camera", {})
    if (
        int(camera.get("width", 0)) != 1440
        or int(camera.get("height", 0)) != 900
        or bool(camera.get("peopleBakedIntoPlate"))
        or camera.get("hideClusterIds") != []
    ):
        raise RuntimeError("Samples must remain the people-free 1440x900 hero view")
    if len(manifest.get("samples", [])) != 5:
        raise RuntimeError("Exactly five look samples are required")
    for sample in manifest["samples"]:
        if bool(sample.get("peopleBakedIntoPlate")) or bool(
            sample.get("postProcessRecolor")
        ):
            raise RuntimeError("Samples must be people-free source renders")


def main() -> None:
    args = parse_args()
    manifest_path = args.manifest.resolve()
    manifest = load_json(manifest_path)
    validate_manifest(manifest)

    source_scene = (REPO_ROOT / manifest["source"]["scene"]).resolve()
    if not source_scene.is_file():
        raise RuntimeError(f"Recoverable v4 source is missing: {source_scene}")
    actual_source_sha = sha256(source_scene)
    if actual_source_sha != manifest["source"]["sha256"]:
        raise RuntimeError(
            f"v4 source hash mismatch: expected {manifest['source']['sha256']}, "
            f"got {actual_source_sha}"
        )

    requested = set(args.sample_id)
    samples = [
        sample
        for sample in manifest["samples"]
        if not requested or sample["id"] in requested
    ]
    if requested and requested != {sample["id"] for sample in samples}:
        missing = sorted(requested - {sample["id"] for sample in samples})
        raise RuntimeError(f"Unknown sample IDs: {missing}")

    output_root = (REPO_ROOT / manifest["outputRoot"]).resolve()
    records = []
    for sample in samples:
        bpy.ops.wm.open_mainfile(filepath=str(source_scene))
        before = cluster_geometry_snapshot()
        if before["sha256"] != manifest["source"]["geometryFingerprint"]:
            raise RuntimeError(
                f"Geometry fingerprint drift before {sample['id']}: {before['sha256']}"
            )

        scene = bpy.context.scene
        devices = configure_cycles(scene, manifest["render"])
        camera = bpy.data.objects.get(CAMERA_NAME)
        if camera is None or camera.type != "CAMERA":
            raise RuntimeError(f"Registered camera is missing: {CAMERA_NAME}")
        aim_registered_camera(scene, camera, manifest["camera"])

        look = sample["look"]
        scene.view_settings.exposure = float(look["exposure"])
        tune_world_and_lights(scene, look)
        tune_ground(look)
        tune_facades(look)
        tune_emissives(look)

        after = cluster_geometry_snapshot()
        if after != before:
            raise RuntimeError(f"Look sample changed registered geometry: {sample['id']}")

        output = output_root / sample["output"]
        render_sample(scene, output)
        records.append(
            {
                "id": sample["id"],
                "label": sample["label"],
                "primaryVariableClass": sample["primaryVariableClass"],
                "deltaNotes": sample["deltaNotes"],
                "output": str(output.relative_to(REPO_ROOT)),
                "sha256": sha256(output),
                "bytes": output.stat().st_size,
                "geometryFingerprint": after["sha256"],
                "camera": manifest["camera"],
                "render": manifest["render"],
                "devices": devices,
                "peopleBakedIntoPlate": False,
                "postProcessRecolor": False,
            }
        )
        print(f"GET-205 sample complete: {sample['id']} ({records[-1]['sha256']})")

    metadata_path = output_root / "samples/metadata.json"
    metadata_path.parent.mkdir(parents=True, exist_ok=True)
    metadata_path.write_text(
        json.dumps(
            {
                "schemaVersion": 1,
                "id": manifest["id"],
                "stage": manifest["stage"],
                "manifest": str(manifest_path.relative_to(REPO_ROOT)),
                "source": {
                    **manifest["source"],
                    "actualSha256": actual_source_sha,
                },
                "samples": records,
                "gates": manifest["gates"],
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
