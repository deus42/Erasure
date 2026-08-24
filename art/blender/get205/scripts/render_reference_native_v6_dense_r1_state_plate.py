#!/usr/bin/env python3
"""Render one immutable-geometry GET-205 lighting state."""

from __future__ import annotations

import argparse
import hashlib
import json
import struct
import sys
import time
from pathlib import Path
from typing import Any

import bpy
from mathutils import Vector


MANIFEST = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1-states.json"
)
WINDOW_MATERIALS = (
    "GET205 V6 source windows warm clustered",
    "GET205 V6 source windows cool-white clustered candidate",
    "GET205 V6 source windows cool-white sparse candidate",
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Render a selected GET-205 state plate")
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--state", choices=("dusk", "blue-hour", "curfew"), required=True)
    parser.add_argument("--scale", type=float, default=1.0)
    parser.add_argument("--samples", type=int)
    parser.add_argument("--metadata-only", action="store_true")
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


def verify(repo_root: Path, declaration: dict[str, Any]) -> Path:
    path = repo_root / declaration["path"]
    if not path.is_file():
        raise RuntimeError(f"missing pinned dense-r1 state input: {declaration['path']}")
    expected = declaration.get("sha256")
    if expected and sha256_file(path) != expected:
        raise RuntimeError(f"drifted pinned dense-r1 state input: {declaration['path']}")
    return path


def geometry_signature(scene: bpy.types.Scene) -> dict[str, Any]:
    digest = hashlib.sha256()
    objects = []
    for obj in sorted(scene.objects, key=lambda item: item.name):
        if obj.type not in {"MESH", "CURVE", "FONT"}:
            continue
        matrix_values = [value for row in obj.matrix_world for value in row]
        mesh = obj.data if obj.type == "MESH" else None
        record = {
            "name": obj.name,
            "type": obj.type,
            "matrix": [round(value, 7) for value in matrix_values],
            "vertices": len(mesh.vertices) if mesh else 0,
            "edges": len(mesh.edges) if mesh else 0,
            "polygons": len(mesh.polygons) if mesh else 0,
        }
        payload = json.dumps(record, sort_keys=True, separators=(",", ":")).encode()
        digest.update(struct.pack(">I", len(payload)))
        digest.update(payload)
        objects.append(record)
    return {"sha256": digest.hexdigest(), "objectCount": len(objects)}


def principled(material: bpy.types.Material) -> bpy.types.Node | None:
    if not material.use_nodes:
        return None
    return next(
        (node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"),
        None,
    )


def scale_emission(material_name: str, factor: float) -> bool:
    material = bpy.data.materials.get(material_name)
    node = principled(material) if material else None
    if not node:
        return False
    socket = node.inputs.get("Emission Strength")
    if socket is None:
        return False
    socket.default_value *= factor
    return True


def set_window_state(threshold: float, strength_scale: float) -> list[str]:
    changed = []
    for name in WINDOW_MATERIALS:
        material = bpy.data.materials.get(name)
        if not material or not material.use_nodes:
            continue
        for node in material.node_tree.nodes:
            if node.type == "MATH" and node.operation == "LESS_THAN" and node.name == "Math":
                node.inputs[1].default_value = threshold
        if scale_emission(name, strength_scale):
            changed.append(name)
    return changed


def apply_state(scene: bpy.types.Scene, state: str, settings: dict[str, float]) -> dict[str, Any]:
    changed_lights = []
    for obj in scene.objects:
        if obj.type != "LIGHT":
            continue
        name = obj.name.lower()
        scale = 1.0
        if "ambient readability" in name or "blue fill" in name or "cool moon" in name:
            scale = settings["ambientScale"]
        elif "warm pool" in name or "candidate pool" in name:
            scale = settings["warmPoolScale"]
        elif "candidate practical" in name:
            scale = settings["practicalScale"]
        elif "gate threat" in name or "roof warning" in name:
            scale = settings["redScale"]
        elif "device spill" in name:
            scale = settings["deviceSpillScale"]
        if scale != 1.0:
            obj.data.energy *= scale
            changed_lights.append({"name": obj.name, "scale": scale})

    changed_materials = set_window_state(
        settings["windowThreshold"], settings["windowStrengthScale"]
    )
    if scale_emission("GET205 V6 functional cyan", settings["cyanScale"]):
        changed_materials.append("GET205 V6 functional cyan")
    if scale_emission("GET205 V6 HIDZU source hero cyan face", settings["cyanScale"]):
        changed_materials.append("GET205 V6 HIDZU source hero cyan face")
    if scale_emission("GET205 V6 threat red", settings["redScale"]):
        changed_materials.append("GET205 V6 threat red")

    if scene.world and scene.world.use_nodes:
        for node in scene.world.node_tree.nodes:
            if node.type == "BACKGROUND":
                node.inputs["Strength"].default_value *= settings["worldStrengthScale"]
                break
    return {
        "state": state,
        "lights": changed_lights,
        "materials": sorted(set(changed_materials)),
        "settings": settings,
    }


def configure_camera(scene: bpy.types.Scene, record: dict[str, Any]) -> None:
    camera_data = bpy.data.cameras.new("GET205 dense-r1 state plate camera data")
    camera_data.type = "ORTHO"
    camera_data.clip_end = 3000.0
    camera_data.ortho_scale = float(record["ortho_scale"])
    camera = bpy.data.objects.new("GET205 dense-r1 state plate camera", camera_data)
    scene.collection.objects.link(camera)
    camera.location = Vector(record["cam_location"])
    camera.rotation_euler = record["cam_rotation_euler"]
    camera.scale = record["cam_scale"]
    scene.camera = camera


def configure_metal(scene: bpy.types.Scene) -> str:
    try:
        preferences = bpy.context.preferences.addons["cycles"].preferences
        preferences.compute_device_type = "METAL"
        preferences.get_devices()
        for device in preferences.devices:
            device.use = True
        scene.cycles.device = "GPU"
        return "METAL"
    except Exception as error:  # pragma: no cover - device specific
        print(f"GET-205 Metal setup failed; using CPU: {error}")
        scene.cycles.device = "CPU"
        return "CPU"


def hide_presence(scene: bpy.types.Scene) -> list[str]:
    hidden = []
    for collection in bpy.data.collections:
        if "PRESENCE" in collection.name.upper():
            collection.hide_render = True
            hidden.append(collection.name)
    for obj in scene.objects:
        if obj.get("get205_presence_slot") or obj.get("get205_runtime_actor"):
            obj.hide_render = True
            hidden.append(obj.name)
        if ".raw-source-" in obj.name:
            obj.hide_render = True
    return sorted(set(hidden))


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = args.manifest.expanduser().resolve() if args.manifest else repo_root / MANIFEST
    manifest = read_json(manifest_path)
    scene_path = verify(repo_root, {
        "path": manifest["source"]["scene"],
        "sha256": manifest["source"]["sha256"],
    })
    verify(repo_root, manifest["source"]["approvedHero"])
    verify(repo_root, manifest["source"]["blueHourPlate"])
    camera_path = verify(repo_root, manifest["source"]["camera"])
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the pinned {manifest['id']} scene: {scene_path}")
    if manifest["source"]["peopleBakedIntoPlate"]:
        raise RuntimeError("state plates must be people-free")

    scene = bpy.context.scene
    before = geometry_signature(scene)
    hidden_presence = hide_presence(scene)
    state_changes = apply_state(scene, args.state, manifest["states"][args.state])
    after = geometry_signature(scene)
    if before != after:
        raise RuntimeError(f"{manifest['id']} state authoring changed geometry or transforms")
    expected_geometry = manifest["source"].get("geometryFingerprint")
    if expected_geometry and before["sha256"] != expected_geometry:
        raise RuntimeError(
            f"{manifest['id']} source geometry drifted: "
            f"{before['sha256']} != {expected_geometry}"
        )

    output_root = repo_root / manifest["outputRoot"] / "runtime" / args.state
    output_root.mkdir(parents=True, exist_ok=True)
    suffix = "" if args.scale == 1 else f"-preview-{str(args.scale).replace('.', 'p')}"
    metadata_path = output_root / f"metadata{suffix}.json"
    report: dict[str, Any] = {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-{args.state}",
        "state": args.state,
        "sourceScene": manifest["source"]["scene"],
        "sourceSceneSha256": manifest["source"]["sha256"],
        "peopleBakedIntoPlate": False,
        "geometryBefore": before,
        "geometryAfter": after,
        "stateChanges": state_changes,
        "hiddenPresence": hidden_presence,
        "metadataOnly": args.metadata_only,
    }

    if not args.metadata_only:
        camera_record = read_json(camera_path)
        configure_camera(scene, camera_record)
        device = configure_metal(scene)
        scene.render.engine = "CYCLES"
        scene.cycles.samples = args.samples or int(manifest["render"]["samples"])
        scene.cycles.use_adaptive_sampling = True
        scene.cycles.use_denoising = True
        scene.render.film_transparent = True
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.color_mode = "RGBA"
        scene.render.resolution_x = round(manifest["plate"]["width"] * args.scale)
        scene.render.resolution_y = round(manifest["plate"]["height"] * args.scale)
        scene.render.resolution_percentage = 100
        output = output_root / (
            f"stable-plate-{manifest['plate']['width']}x{manifest['plate']['height']}"
            f"{suffix}.png"
        )
        scene.render.filepath = str(output)
        started = time.monotonic()
        bpy.ops.render.render(write_still=True)
        report["render"] = {
            "path": str(output.relative_to(repo_root)),
            "sha256": sha256_file(output),
            "bytes": output.stat().st_size,
            "width": scene.render.resolution_x,
            "height": scene.render.resolution_y,
            "samples": scene.cycles.samples,
            "device": device,
            "seconds": round(time.monotonic() - started, 3),
        }

    metadata_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
