"""Render approved GET-205 dusk, blue-hour, and curfew source states.

Every state is rebuilt from the hash-locked v4 source, receives the approved
merge look plus bounded export corrections, removes only declared connected
components, and emits aligned preview or production layers.
"""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import bmesh
import bpy


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from build_four_block_baked_treatment import render_foreground_layers  # noqa: E402
from render_wet_blue_black_merge import (  # noqa: E402
    add_emissive_ground_response,
    assign_fixture_component,
    component_index,
    enforce_continuous_district_sheen,
)
from render_wet_blue_black_samples import (  # noqa: E402
    CAMERA_NAME,
    WET_GROUND_MATERIALS,
    active_shader,
    aim_registered_camera,
    cluster_geometry_snapshot,
    configure_cycles,
    load_json,
    render_sample,
    sha256,
    tune_emissives,
    tune_facades,
    tune_ground,
    tune_world_and_lights,
)


REPO_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_MANIFEST = REPO_ROOT / "art/blender/get205/manifests/wet-blue-black-v4-states.json"
STATE_IDS = ("dusk", "blue-hour", "curfew")
GROUND_FLOOR_MATERIALS = WET_GROUND_MATERIALS + (
    "GET204 City rain puddle",
    "GET204 City sidewalk seams",
    "GET204 City drain metal",
    "GET204 City district substrate",
)
WINDOW_VARIANT_MATERIALS = {
    "active": "GET205 v4 window amber active",
    "dim": "GET205 v4 window amber dim",
    "off": "GET205 v4 window off",
}
GLASS_WINDOW_VARIANT_MATERIALS = {
    "active": "GET205 v4 glass window amber active",
    "dim": "GET205 v4 glass window amber dim",
    "off": "Glass",
}
PREFERRED_GLASS_WINDOW_CLUSTERS = {
    "cluster.logistics.landmark",
    "cluster.logistics.threshold",
    "cluster.public.kiosk",
    "cluster.public.market",
    "cluster.public.transit",
    "cluster.safehouse.home",
    "cluster.service.workshop",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--state", action="append", choices=STATE_IDS, default=[])
    parser.add_argument(
        "--mode",
        choices=("preview", "production", "foregrounds", "all", "safehouse-inspection"),
        default="preview",
    )
    parser.add_argument("--skip-cleanup", action="store_true")
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    return parser.parse_args(argv)


def require_hash(path: Path, expected: str, label: str) -> None:
    if not path.is_file():
        raise RuntimeError(f"Missing {label}: {path}")
    actual = sha256(path)
    if actual != expected:
        raise RuntimeError(f"{label} hash mismatch: expected {expected}, got {actual}")


def validate_manifest(manifest: dict[str, Any], *, allow_empty_cleanup: bool) -> None:
    if manifest.get("stage") != "post-hero-approved-state-export":
        raise RuntimeError("State renderer requires the post-hero-approved export stage")
    if manifest.get("scope") != {
        "geometryMutationAllowed": False,
        "topologyMutationAllowed": False,
        "cameraMutationAllowed": False,
        "densityReopened": False,
        "peopleBakedIntoPlate": False,
        "connectedComponentCleanupOnly": True,
    }:
        raise RuntimeError("State export scope is not geometry-frozen")
    state_ids = tuple(entry.get("id") for entry in manifest.get("states", []))
    if state_ids != STATE_IDS:
        raise RuntimeError(f"State export order mismatch: {state_ids}")
    if not allow_empty_cleanup and manifest.get("cleanup", {}).get("targetIds") != [
        "safehouse-court-vent-ring-assembly-a",
        "safehouse-court-vent-ring-assembly-b",
        "wait-rest-rooftop-hvac-clutter",
    ]:
        raise RuntimeError("Production state export requires the approved cleanup targets")


def merged_look(
    merge_manifest: dict[str, Any],
    state_entry: dict[str, Any],
) -> dict[str, Any]:
    look = copy.deepcopy(merge_manifest["look"])
    look.update(
        {
            key: value
            for key, value in state_entry["look"].items()
            if key not in {"fixtureEmissionScale", "reflectionEnergyScale"}
        }
    )
    return look


def state_merge_manifest(
    merge_manifest: dict[str, Any],
    state_entry: dict[str, Any],
) -> dict[str, Any]:
    state_manifest = copy.deepcopy(merge_manifest)
    emission_scale = float(state_entry["look"]["fixtureEmissionScale"])
    reflection_scale = float(state_entry["look"]["reflectionEnergyScale"])
    for fixture in state_manifest["fixtureSigns"]:
        fixture["material"]["emissionStrength"] *= emission_scale
        fixture["reflectionLight"]["energy"] *= reflection_scale
    for reflection in state_manifest["deviceReflectionLights"]:
        reflection["energy"] *= reflection_scale
    state_manifest["bollardReflection"]["energy"] *= reflection_scale
    return state_manifest


def apply_ground_shadow_floor(correction: dict[str, Any]) -> None:
    floor = tuple(float(value) for value in correction["groundShadowFloor"]) + (1.0,)
    factor = float(correction["groundShadowFloorMix"])
    emission_strength = float(correction["groundShadowEmissionStrength"])
    for material_name in GROUND_FLOOR_MATERIALS:
        material = bpy.data.materials.get(material_name)
        if material is None or material.node_tree is None:
            raise RuntimeError(f"Ground material is missing: {material_name}")
        shader = active_shader(material_name)
        base_socket = shader.inputs["Base Color"]
        incoming = next(
            (link for link in material.node_tree.links if link.to_socket == base_socket),
            None,
        )
        lift = material.node_tree.nodes.new("ShaderNodeMixRGB")
        lift.name = f"GET205 state {material_name} groundShadowFloor"
        lift.blend_type = "ADD"
        lift.inputs[0].default_value = factor
        lift.inputs[2].default_value = floor
        lift.use_clamp = True
        if incoming is not None:
            source_output = incoming.from_socket
            material.node_tree.links.remove(incoming)
            material.node_tree.links.new(source_output, lift.inputs[1])
        else:
            lift.inputs[1].default_value = base_socket.default_value
        material.node_tree.links.new(lift.outputs["Color"], base_socket)
        shader.inputs["Emission Color"].default_value = floor
        shader.inputs["Emission Strength"].default_value = emission_strength


def variant_materials(definitions: dict[str, str]) -> dict[str, bpy.types.Material]:
    materials: dict[str, bpy.types.Material] = {}
    for variant, material_name in definitions.items():
        material = bpy.data.materials.get(material_name)
        if material is None:
            raise RuntimeError(f"Window variant material is missing: {material_name}")
        materials[variant] = material
    return materials


def cutoff_variant(bucket: int, active_cutoff: int, dim_cutoff: int) -> str:
    if not 0 <= active_cutoff <= dim_cutoff:
        raise RuntimeError(
            f"Invalid window population cutoffs: active={active_cutoff}, dim={dim_cutoff}"
        )
    if bucket < active_cutoff:
        return "active"
    if bucket < dim_cutoff:
        return "dim"
    return "off"


def ensure_material_index(
    obj: bpy.types.Object,
    material: bpy.types.Material,
) -> int:
    existing = next(
        (index for index, candidate in enumerate(obj.data.materials) if candidate == material),
        None,
    )
    if existing is not None:
        return existing
    obj.data.materials.append(material)
    return len(obj.data.materials) - 1


def apply_window_population(population: dict[str, Any]) -> dict[str, Any]:
    object_active_cutoff = int(population["objectActiveCutoff"])
    object_dim_cutoff = int(population["objectDimCutoff"])
    glass_active_preferred = int(population["glassActiveCutoffPreferred"])
    glass_active_default = int(population["glassActiveCutoffDefault"])
    glass_dim_cutoff = int(population["glassDimCutoff"])
    if object_dim_cutoff > 10 or glass_dim_cutoff > 100:
        raise RuntimeError("Window population cutoffs exceed their deterministic buckets")

    window_materials = variant_materials(WINDOW_VARIANT_MATERIALS)
    window_material_names = set(WINDOW_VARIANT_MATERIALS.values())
    object_counts = {variant: 0 for variant in window_materials}
    for obj in sorted(bpy.data.objects, key=lambda candidate: candidate.name):
        if obj.type != "MESH":
            continue
        matching_slots = [
            index
            for index, slot in enumerate(obj.material_slots)
            if slot.material is not None and slot.material.name in window_material_names
        ]
        if not matching_slots:
            continue
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        bucket = int(hashlib.sha256(obj.name.encode("utf-8")).hexdigest()[:8], 16) % 10
        variant = cutoff_variant(bucket, object_active_cutoff, object_dim_cutoff)
        for slot_index in matching_slots:
            obj.material_slots[slot_index].material = window_materials[variant]
        object_counts[variant] += 1

    glass_materials = variant_materials(GLASS_WINDOW_VARIANT_MATERIALS)
    glass_material_names = set(GLASS_WINDOW_VARIANT_MATERIALS.values())
    glass_counts = {variant: 0 for variant in glass_materials}
    for obj in sorted(bpy.data.objects, key=lambda candidate: candidate.name):
        if obj.type != "MESH" or not any(
            material is not None and material.name in glass_material_names
            for material in obj.data.materials
        ):
            continue
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        union_find, records = component_index(obj)
        polygons_by_root: dict[int, list[bpy.types.MeshPolygon]] = {}
        for polygon in obj.data.polygons:
            if polygon.vertices:
                root = union_find.find(int(polygon.vertices[0]))
                polygons_by_root.setdefault(root, []).append(polygon)
        target_indices = {
            variant: ensure_material_index(obj, material)
            for variant, material in glass_materials.items()
        }
        cluster_id = str(obj.get("get204_cluster_id", ""))
        for record in records.values():
            root = int(record["root"])
            polygons = polygons_by_root.get(root, [])
            if not polygons or not any(
                obj.data.materials[polygon.material_index].name in glass_material_names
                for polygon in polygons
            ):
                continue
            minimum = [float(value) for value in record["worldBounds"]["min"]]
            maximum = [float(value) for value in record["worldBounds"]["max"]]
            dimensions = [maximum[index] - minimum[index] for index in range(3)]
            fingerprint = (
                f"{obj.name}|{minimum}|{maximum}|{record['vertexCount']}|{len(polygons)}"
            )
            bucket = int(
                hashlib.sha256(fingerprint.encode("utf-8")).hexdigest()[:8], 16
            ) % 100
            active_cutoff = (
                glass_active_preferred
                if cluster_id in PREFERRED_GLASS_WINDOW_CLUSTERS
                else glass_active_default
            )
            if max(dimensions) > 6.0:
                active_cutoff = 0
            variant = cutoff_variant(bucket, active_cutoff, glass_dim_cutoff)
            for polygon in polygons:
                polygon.material_index = target_indices[variant]
            glass_counts[variant] += 1

    return {
        "contract": population,
        "objectVariants": object_counts,
        "glassComponents": glass_counts,
    }


def aggregate_hash(hashes: list[str]) -> str:
    return hashlib.sha256("\n".join(sorted(hashes)).encode("ascii")).hexdigest()


def aggregate_bounds(records: list[dict[str, Any]]) -> dict[str, list[float]]:
    return {
        "min": [
            round(min(float(record["worldBounds"]["min"][axis]) for record in records), 5)
            for axis in range(3)
        ],
        "max": [
            round(max(float(record["worldBounds"]["max"][axis]) for record in records), 5)
            for axis in range(3)
        ],
    }


def remove_connected_components(cleanup: dict[str, Any]) -> list[dict[str, Any]]:
    if cleanup.get("wholeObjectDeletionAllowed") is not False:
        raise RuntimeError("Cleanup contract must prohibit whole-object deletion")
    resolved_by_object: dict[str, list[dict[str, Any]]] = {}
    removed: list[dict[str, Any]] = []
    component_cache: dict[str, dict[str, dict[str, Any]]] = {}
    for target in cleanup.get("targets", []):
        target_selections = []
        target_records = []
        for selection in target.get("selections", []):
            object_name = str(selection["sourceObject"])
            obj = bpy.data.objects.get(object_name)
            if obj is None or obj.type != "MESH":
                raise RuntimeError(f"Cleanup source object is missing: {object_name}")
            if object_name not in component_cache:
                _, component_cache[object_name] = component_index(obj)
            records = component_cache[object_name]
            hashes = [str(value) for value in selection["componentSha256s"]]
            missing = set(hashes) - set(records)
            if missing:
                raise RuntimeError(
                    f"Cleanup fingerprints are missing on {object_name}: {sorted(missing)}"
                )
            actual_records = [records[fingerprint] for fingerprint in hashes]
            if len(actual_records) != int(selection["componentCount"]):
                raise RuntimeError(f"Cleanup component-count mismatch for {selection['sha256']}")
            if sum(int(record["vertexCount"]) for record in actual_records) != int(
                selection["vertexCount"]
            ):
                raise RuntimeError(f"Cleanup vertex-count mismatch for {selection['sha256']}")
            if aggregate_hash(hashes) != selection["sha256"]:
                raise RuntimeError(f"Cleanup selection hash mismatch for {selection['sha256']}")
            if aggregate_bounds(actual_records) != selection["worldBounds"]:
                raise RuntimeError(f"Cleanup bounds mismatch for {selection['sha256']}")
            resolved_by_object.setdefault(object_name, []).extend(actual_records)
            target_records.extend(actual_records)
            target_selections.append(selection)
        if len(target_records) != int(target["componentCount"]):
            raise RuntimeError(f"Cleanup target count mismatch for {target['id']}")
        if sum(int(record["vertexCount"]) for record in target_records) != int(
            target["vertexCount"]
        ):
            raise RuntimeError(f"Cleanup target vertex mismatch for {target['id']}")
        if aggregate_hash([str(selection["sha256"]) for selection in target_selections]) != target[
            "sha256"
        ]:
            raise RuntimeError(f"Cleanup target hash mismatch for {target['id']}")
        if aggregate_bounds(target_records) != target["worldBounds"]:
            raise RuntimeError(f"Cleanup target bounds mismatch for {target['id']}")
        removed.append(target)

    for object_name, object_records in resolved_by_object.items():
        obj = bpy.data.objects.get(object_name)
        assert obj is not None and obj.type == "MESH"
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        vertex_indices = {
            int(index)
            for record in object_records
            for index in record["vertexIndices"]
        }
        mesh = obj.data
        editable = bmesh.new()
        editable.from_mesh(mesh)
        editable.verts.ensure_lookup_table()
        vertices = [editable.verts[index] for index in sorted(vertex_indices)]
        bmesh.ops.delete(editable, geom=vertices, context="VERTS")
        editable.to_mesh(mesh)
        editable.free()
        mesh.update()
    return removed


def transform_snapshot() -> dict[str, Any]:
    records = []
    for obj in bpy.data.objects:
        cluster_id = obj.get("get204_cluster_id")
        if not cluster_id:
            continue
        records.append(
            {
                "name": obj.name,
                "clusterId": cluster_id,
                "location": [round(float(value), 7) for value in obj.location],
                "rotation": [round(float(value), 7) for value in obj.rotation_euler],
                "scale": [round(float(value), 7) for value in obj.scale],
            }
        )
    return {"objects": sorted(records, key=lambda record: record["name"])}


def apply_state(
    manifest: dict[str, Any],
    merge_manifest: dict[str, Any],
    state_entry: dict[str, Any],
) -> dict[str, Any]:
    scene = bpy.context.scene
    look = merged_look(merge_manifest, state_entry)
    scene.use_nodes = False
    scene.view_settings.exposure = float(look["exposure"])
    tune_world_and_lights(scene, look)
    tune_ground(look)
    enforce_continuous_district_sheen(look)
    apply_ground_shadow_floor(manifest["exportCorrections"])
    tune_facades(look)
    tune_emissives(look)
    window_population = apply_window_population(state_entry["windowPopulation"])
    state_manifest = state_merge_manifest(merge_manifest, state_entry)
    fixtures = [
        assign_fixture_component(entry) for entry in state_manifest["fixtureSigns"]
    ]
    reflections = add_emissive_ground_response(state_manifest)
    bpy.context.view_layer.update()
    return {
        "look": look,
        "windowPopulation": window_population,
        "fixtures": fixtures,
        "reflectionLights": reflections,
    }


def output_path(pattern: str, state_id: str, root: Path) -> Path:
    return root / pattern.replace("{state}", state_id)


def render_state(
    manifest: dict[str, Any],
    merge_manifest: dict[str, Any],
    cleanup_contract: dict[str, Any],
    state_entry: dict[str, Any],
    mode: str,
    skip_cleanup: bool,
) -> None:
    source = (REPO_ROOT / manifest["source"]["scene"]).resolve()
    bpy.ops.wm.open_mainfile(filepath=str(source))
    before_geometry = cluster_geometry_snapshot()
    before_transforms = transform_snapshot()
    if before_geometry["sha256"] != manifest["source"]["geometryFingerprint"]:
        raise RuntimeError(f"Source geometry drift: {before_geometry['sha256']}")

    render_contract = manifest["render"][
        "production" if mode in {"production", "foregrounds", "all"} else "preview"
    ]
    devices = configure_cycles(bpy.context.scene, render_contract)
    camera = bpy.data.objects.get(CAMERA_NAME)
    if camera is None or camera.type != "CAMERA":
        raise RuntimeError(f"Registered camera is missing: {CAMERA_NAME}")
    camera_contract = manifest["camera"][
        "safehouseInspection" if mode == "safehouse-inspection" else
        "production" if mode in {"production", "foregrounds", "all"} else
        "preview"
    ]
    aim_registered_camera(bpy.context.scene, camera, camera_contract)
    state_record = apply_state(manifest, merge_manifest, state_entry)
    removed = [] if skip_cleanup else remove_connected_components(cleanup_contract)
    bpy.context.view_layer.update()
    after_transforms = transform_snapshot()
    if after_transforms != before_transforms:
        raise RuntimeError("State authoring changed registered transforms")
    after_geometry = cluster_geometry_snapshot()

    state_id = str(state_entry["id"])
    root = (REPO_ROOT / manifest["output"]["root"]).resolve()
    outputs: list[Path] = []
    foregrounds: list[dict[str, Any]] = []
    if mode in {"preview", "safehouse-inspection"}:
        pattern = manifest["output"]["previewPattern"]
        if mode == "safehouse-inspection":
            pattern = "inspection/{state}-safehouse-1440x900.png"
        output = output_path(pattern, state_id, root)
        render_sample(bpy.context.scene, output)
        outputs.append(output)
    if mode in {"production", "all"}:
        output = output_path(manifest["output"]["stablePlatePattern"], state_id, root)
        render_sample(bpy.context.scene, output)
        outputs.append(output)
    if mode in {"foregrounds", "all"}:
        stable_path = output_path(
            manifest["output"]["stablePlatePattern"], state_id, root
        )
        if not stable_path.is_file():
            raise RuntimeError(f"State stable plate is required before foregrounds: {stable_path}")
        source_recipe = load_json(REPO_ROOT / manifest["source"]["recipe"])
        stable_view = {
            **manifest["camera"]["production"],
            "output": str(stable_path.relative_to(root)),
        }
        foreground_manifest = {
            "output": {
                "foregroundRoot": manifest["output"]["foregroundRootPattern"].replace(
                    "{state}", state_id
                ),
                "foregroundMetadata": manifest["output"][
                    "foregroundMetadataPattern"
                ].replace("{state}", state_id),
            }
        }
        foregrounds = render_foreground_layers(
            bpy.context.scene,
            camera,
            source_recipe,
            stable_view,
            root,
            foreground_manifest,
        )

    if mode in {"production", "foregrounds", "all"}:
        scene_path = output_path(manifest["output"]["scenePattern"], state_id, root)
        scene_path.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(scene_path), compress=True)
    metadata_pattern = (
        manifest["output"]["foregroundRunMetadataPattern"]
        if mode == "foregrounds"
        else manifest["output"]["metadataPattern"]
    )
    metadata_path = output_path(metadata_pattern, state_id, root)
    metadata_path.parent.mkdir(parents=True, exist_ok=True)
    record = {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-{state_id}",
        "state": state_id,
        "authoredMinute": state_entry["authoredMinute"],
        "source": manifest["source"],
        "approvedHero": manifest["approvedHero"],
        "mode": mode,
        "camera": camera_contract,
        "render": render_contract,
        "devices": devices,
        "stateAuthoring": state_record,
        "cleanup": {"skipped": skip_cleanup, "removed": removed},
        "geometryBefore": before_geometry,
        "geometryAfter": after_geometry,
        "transformsBefore": before_transforms,
        "transformsAfter": after_transforms,
        "outputs": [
            {
                "path": str(path.relative_to(REPO_ROOT)),
                "sha256": sha256(path),
                "bytes": path.stat().st_size,
            }
            for path in outputs
        ],
        "foregroundLayers": foregrounds,
        "scope": manifest["scope"],
        "prohibited": manifest["prohibited"],
    }
    metadata_path.write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")
    print(
        f"GET-205 state {state_id} {mode}: {len(outputs)} plates, "
        f"{len(foregrounds)} foregrounds, {len(removed)} cleanup components"
    )


def main() -> None:
    args = parse_args()
    manifest_path = args.manifest.resolve()
    manifest = load_json(manifest_path)
    validate_manifest(
        manifest,
        allow_empty_cleanup=args.skip_cleanup and args.mode == "safehouse-inspection",
    )
    merge_path = (REPO_ROOT / manifest["mergeContract"]["path"]).resolve()
    source_path = (REPO_ROOT / manifest["source"]["scene"]).resolve()
    hero_path = (REPO_ROOT / manifest["approvedHero"]["path"]).resolve()
    recipe_path = (REPO_ROOT / manifest["source"]["recipe"]).resolve()
    delta_path = (REPO_ROOT / manifest["referenceDeltaContract"]["path"]).resolve()
    cleanup_path = (REPO_ROOT / manifest["cleanup"]["path"]).resolve()
    require_hash(source_path, manifest["source"]["sha256"], "v4 source")
    require_hash(hero_path, manifest["approvedHero"]["sha256"], "approved hero")
    require_hash(recipe_path, manifest["source"]["recipeSha256"], "source recipe")
    require_hash(merge_path, manifest["mergeContract"]["sha256"], "merge contract")
    require_hash(
        delta_path,
        manifest["referenceDeltaContract"]["sha256"],
        "reference-delta contract",
    )
    require_hash(cleanup_path, manifest["cleanup"]["sha256"], "safehouse cleanup contract")
    merge_manifest = load_json(merge_path)
    cleanup_contract = load_json(cleanup_path)
    if [target.get("id") for target in cleanup_contract.get("targets", [])] != manifest[
        "cleanup"
    ]["targetIds"]:
        raise RuntimeError("Safehouse cleanup target IDs drifted")
    requested = set(args.state or STATE_IDS)
    for state_entry in manifest["states"]:
        if state_entry["id"] in requested:
            render_state(
                manifest,
                merge_manifest,
                cleanup_contract,
                state_entry,
                args.mode,
                args.skip_cleanup,
            )


if __name__ == "__main__":
    main()
