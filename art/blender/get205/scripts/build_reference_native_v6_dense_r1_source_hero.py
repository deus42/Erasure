#!/usr/bin/env python3
"""Derive dense-r1 from the accepted real-source v6 blue-hour master."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
import sys
import traceback
from pathlib import Path
from typing import Any, Iterable

import bpy
from mathutils import Matrix, Vector


SCRIPT_DIRECTORY = Path(__file__).resolve().parent
GET204_SCRIPT_DIRECTORY = SCRIPT_DIRECTORY.parents[1] / "get204" / "scripts"
for directory in (SCRIPT_DIRECTORY, GET204_SCRIPT_DIRECTORY):
    if str(directory) not in sys.path:
        sys.path.insert(0, str(directory))

import build_reference_native_v6_facade_hero as legacy  # noqa: E402
from build_level0_source_catalog import (  # noqa: E402
    EXPECTED_BLENDER_VERSION,
    bounds_for,
)
from build_reference_native_v6_dense_r1_greybox import perimeter_cells  # noqa: E402


MANIFEST_RELATIVE_PATH = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1-source-hero.json"
)
HISTORICAL_LAYOUT_RELATIVE_PATH = Path(
    "art/blender/get205/manifests/reference-native-v6.json"
)
BUILDING_PREFIX_PATTERN = re.compile(r"^(Large[A-J]|Medium[A-J]|Small[A-J])(?:_|$)")
BUILDING_Z = 0.12
APPROVED_HIDZU_FONT = Path("/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build the GET-205 dense-r1 source hero")
    parser.add_argument("--repo-root", type=Path, required=True)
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


def verify_pinned_file(repo_root: Path, declaration: dict[str, Any]) -> Path:
    path = repo_root / declaration["path"]
    if not path.is_file():
        raise RuntimeError(f"pinned GET-205 input is missing: {path}")
    if sha256_file(path) != declaration["sha256"]:
        raise RuntimeError(f"pinned GET-205 input drifted: {declaration['path']}")
    return path


def audit_external_images() -> list[dict[str, str]]:
    missing: list[dict[str, str]] = []
    for image in bpy.data.images:
        if image.source != "FILE" or image.packed_file is not None:
            continue
        path = Path(bpy.path.abspath(image.filepath, library=image.library)).expanduser()
        if not path.is_file():
            missing.append({"image": image.name, "path": str(path)})
    return missing


def remove_collection_and_objects(name: str) -> int:
    collection = bpy.data.collections.get(name)
    if collection is None:
        return 0
    objects = list(collection.all_objects)
    for obj in objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.collections.remove(collection)
    return len(objects)


def remove_hidden_source_staging(scene: bpy.types.Scene) -> int:
    """Discard render-disabled raw strips while keeping every visible accepted assembly."""
    removed = 0
    parcel_sources: dict[str, list[bpy.types.Object]] = {}
    for obj in scene.objects:
        parcel_id = obj.get("get205_parcel_id")
        if parcel_id and bool(obj.get("get205_source_architecture")):
            parcel_sources.setdefault(str(parcel_id), []).append(obj)
    revived = set()
    for parcel_id, objects in parcel_sources.items():
        if any(not obj.hide_render for obj in objects):
            continue
        donors = [obj for obj in objects if ".REAL-DONOR." in obj.name]
        if not donors:
            raise RuntimeError(f"hidden parcel has no registered donor to revive: {parcel_id}")
        for obj in donors:
            obj.hide_render = False
        revived.add(parcel_id)
    for obj in list(scene.objects):
        if bool(obj.get("get205_source_architecture")) and obj.hide_render:
            bpy.data.objects.remove(obj, do_unlink=True)
            removed += 1
    for collection in list(scene.collection.children):
        if collection.name.startswith("GET204_CITY_CLUSTER_"):
            removed += remove_collection_and_objects(collection.name)
    scene["get205_revived_registered_donor_parcels"] = json.dumps(sorted(revived))
    return removed


def parcel_transform(
    old_parcel: dict[str, Any],
    new_parcel: dict[str, Any],
    unit_meters: float,
    floor_height: float,
    source_fit_scale: float,
) -> Matrix:
    old = old_parcel["bounds"]
    new = new_parcel["bounds"]
    old_center = Vector((
        (float(old["left"]) + float(old["right"])) * unit_meters / 2,
        (float(old["top"]) + float(old["bottom"])) * unit_meters / 2,
        BUILDING_Z,
    ))
    new_center = Vector((
        (float(new["left"]) + float(new["right"])) * unit_meters / 2,
        (float(new["top"]) + float(new["bottom"])) * unit_meters / 2,
        BUILDING_Z,
    ))
    old_width = (float(old["right"]) - float(old["left"])) * unit_meters
    old_depth = (float(old["bottom"]) - float(old["top"])) * unit_meters
    new_width = (float(new["right"]) - float(new["left"])) * unit_meters
    new_depth = (float(new["bottom"]) - float(new["top"])) * unit_meters
    old_height = max(float(old_parcel["floors"]) * floor_height, floor_height)
    new_height = max(float(new_parcel["floors"]) * floor_height, floor_height)
    scale = Matrix.Diagonal((
        new_width / old_width * source_fit_scale,
        new_depth / old_depth * source_fit_scale,
        new_height / old_height,
        1.0,
    ))
    return Matrix.Translation(new_center) @ scale @ Matrix.Translation(-old_center)


def refit_retained_parcels(
    scene: bpy.types.Scene,
    manifest: dict[str, Any],
    historical_layout: dict[str, Any],
    dense_layout: dict[str, Any],
) -> list[dict[str, Any]]:
    unit_meters = float(manifest["architecture"]["unitMeters"])
    floor_height = float(manifest["architecture"]["floorHeightMeters"])
    source_fit_scale = float(manifest["architecture"]["sourceFitScale"])
    old_by_id = {parcel["id"]: parcel for parcel in historical_layout["parcels"]}
    new_by_id = {parcel["id"]: parcel for parcel in dense_layout["parcels"]}
    reports = []
    for declaration in manifest["architecture"]["retainedParcels"]:
        identity = declaration["id"]
        objects = [
            obj for obj in scene.objects
            if str(obj.get("get205_parcel_id", "")) == identity
            and (bool(obj.get("get205_source_architecture")) or obj.type == "MESH")
        ]
        if not objects:
            raise RuntimeError(f"accepted source assembly is missing for {identity}")
        transform = parcel_transform(
            old_by_id[identity], new_by_id[identity], unit_meters, floor_height,
            source_fit_scale,
        )
        for obj in objects:
            obj.matrix_world = transform @ obj.matrix_world
            obj["get205_dense_r1_operation"] = declaration["operation"]
            obj["get205_dense_r1_identity"] = identity
        source_objects = [obj for obj in objects if bool(obj.get("get205_source_architecture"))]
        if not source_objects:
            raise RuntimeError(f"retained parcel lost source geometry: {identity}")
        reports.append({
            "id": identity,
            "operation": declaration["operation"],
            "sourceCollection": declaration["sourceCollection"],
            "objectCount": len(objects),
            "sourceObjectCount": len(source_objects),
            "oldBounds": old_by_id[identity]["bounds"],
            "newBounds": new_by_id[identity]["bounds"],
            "oldFloors": old_by_id[identity]["floors"],
            "newFloors": new_by_id[identity]["floors"],
        })
    return reports


def append_catalog_templates(
    catalog_path: Path,
    prefixes: Iterable[str],
) -> dict[str, dict[str, Any]]:
    requested_prefixes = sorted(set(prefixes))
    with bpy.data.libraries.load(str(catalog_path), link=False) as (available, target):
        requested_objects = [
            name for name in available.objects
            if (match := BUILDING_PREFIX_PATTERN.match(name))
            and match.group(1) in requested_prefixes
        ]
        target.objects = requested_objects
    appended = [obj for obj in target.objects if obj is not None and obj.type == "MESH"]
    grouped: dict[str, list[bpy.types.Object]] = {prefix: [] for prefix in requested_prefixes}
    excluded_tokens = ("StoneFloor", "Asphalt", "Grass", "TileDamage")
    for obj in appended:
        if any(token in obj.name for token in excluded_tokens):
            bpy.data.objects.remove(obj, do_unlink=True)
            continue
        match = BUILDING_PREFIX_PATTERN.match(obj.name)
        if match and match.group(1) in grouped:
            grouped[match.group(1)].append(obj)
    missing = [prefix for prefix, objects in grouped.items() if not objects]
    if missing:
        raise RuntimeError(f"source catalog templates are missing: {missing}")

    templates: dict[str, dict[str, Any]] = {}
    for prefix, objects in grouped.items():
        collection = bpy.data.collections.new(f"GET205_DENSE_R1_TEMPLATE_{prefix}")
        structural = objects
        structural_bounds = bounds_for(structural)
        origin = Vector((
            structural_bounds.center[0],
            structural_bounds.center[1],
            structural_bounds.minimum[2],
        ))
        for obj in objects:
            world = obj.matrix_world.copy()
            obj.parent = None
            obj.matrix_world = Matrix.Translation(-origin) @ world
            for owner in list(obj.users_collection):
                owner.objects.unlink(obj)
            collection.objects.link(obj)
            obj.hide_render = False
            obj["get205_source_pack"] = "KitBash3D Neo Tokyo 2"
            obj["get205_catalog_prefix"] = prefix
            obj["get205_reference_pixels_used"] = False
        templates[prefix] = {
            "collection": collection,
            "dimensions": tuple(float(value) for value in structural_bounds.dimensions),
            "objectCount": len(objects),
            "sourceObjects": sorted(obj.name for obj in objects),
        }
    return templates


def fit_instance_matrix(
    bounds: dict[str, float],
    floors: float,
    template_dimensions: tuple[float, float, float],
    rotation_degrees: float,
    unit_meters: float,
    floor_height: float,
    inset_meters: float = 0.20,
    height_fraction: float = 1.0,
    xy_fraction: float = 1.0,
    z_offset: float = BUILDING_Z,
) -> Matrix:
    width = max((float(bounds["right"]) - float(bounds["left"])) * unit_meters - inset_meters * 2, 0.5)
    depth = max((float(bounds["bottom"]) - float(bounds["top"])) * unit_meters - inset_meters * 2, 0.5)
    height = max(float(floors) * floor_height * height_fraction, floor_height)
    rotation = int(rotation_degrees) % 180
    if rotation == 90:
        scale_x = depth * xy_fraction / template_dimensions[0]
        scale_y = width * xy_fraction / template_dimensions[1]
    else:
        scale_x = width * xy_fraction / template_dimensions[0]
        scale_y = depth * xy_fraction / template_dimensions[1]
    scale_z = height / template_dimensions[2]
    center = Vector((
        (float(bounds["left"]) + float(bounds["right"])) * unit_meters / 2,
        (float(bounds["top"]) + float(bounds["bottom"])) * unit_meters / 2,
        z_offset,
    ))
    return (
        Matrix.Translation(center)
        @ Matrix.Rotation(math.radians(rotation_degrees), 4, "Z")
        @ Matrix.Diagonal((scale_x, scale_y, scale_z, 1.0))
    )


def create_source_instance(
    name: str,
    collection: bpy.types.Collection,
    template: bpy.types.Collection,
    matrix: Matrix,
    properties: dict[str, Any],
) -> bpy.types.Object:
    instance = bpy.data.objects.new(name, None)
    instance.instance_type = "COLLECTION"
    instance.instance_collection = template
    instance.matrix_world = matrix
    instance.empty_display_type = "CUBE"
    instance.empty_display_size = 1.0
    collection.objects.link(instance)
    for key, value in properties.items():
        instance[key] = value
    return instance


def build_added_parcels(
    scene: bpy.types.Scene,
    manifest: dict[str, Any],
    dense_layout: dict[str, Any],
    templates: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    architecture = bpy.data.collections.get("GET205_V6_SOURCE_ARCHITECTURE")
    if architecture is None:
        raise RuntimeError("recovered v6 source architecture collection is missing")
    parcels = {parcel["id"]: parcel for parcel in dense_layout["parcels"]}
    unit_meters = float(manifest["architecture"]["unitMeters"])
    floor_height = float(manifest["architecture"]["floorHeightMeters"])
    source_fit_scale = float(manifest["architecture"]["sourceFitScale"])
    reports = []
    for declaration in manifest["architecture"]["addedParcels"]:
        parcel = parcels[declaration["id"]]
        template = templates[declaration["sourcePrefix"]]
        parcel_collection = bpy.data.collections.new(
            f"GET205_DENSE_R1_SOURCE_{declaration['id'].upper().replace('.', '_')}"
        )
        architecture.children.link(parcel_collection)
        matrix = fit_instance_matrix(
            parcel["bounds"], parcel["floors"], template["dimensions"],
            float(declaration["rotationDegrees"]), unit_meters, floor_height,
            xy_fraction=source_fit_scale,
        )
        instance = create_source_instance(
            f"GET205.DENSE.R1.SOURCE.{declaration['id']}",
            parcel_collection,
            template["collection"],
            matrix,
            {
                "get205_parcel_id": declaration["id"],
                "get205_depth_owner": declaration["id"],
                "get205_source_architecture": True,
                "get205_source_pack": manifest["source"]["pack"],
                "get205_source_collection": declaration["sourcePrefix"],
                "get205_assembly_identity": declaration["assemblyIdentity"],
                "get205_street_face": declaration["streetFace"],
                "get205_dense_r1_operation": declaration["operation"],
                "get205_reference_pixels_used": False,
            },
        )
        reports.append({
            "id": declaration["id"],
            "operation": declaration["operation"],
            "sourcePrefix": declaration["sourcePrefix"],
            "assemblyIdentity": declaration["assemblyIdentity"],
            "sourceObjectCount": template["objectCount"],
            "bounds": parcel["bounds"],
            "floors": parcel["floors"],
            "transform": [list(row) for row in instance.matrix_world],
        })
    return reports


def build_inset_source_support(
    scene: bpy.types.Scene,
    manifest: dict[str, Any],
    dense_layout: dict[str, Any],
) -> list[dict[str, Any]]:
    """Complete each parcel with a rotated layer of its own real source assembly."""
    contract = manifest["architecture"]["insetSourceSupport"]
    if contract["mode"] != "rotated-real-source-assembly":
        raise RuntimeError("dense-r1 inset support must remain real source architecture")
    if contract["proceduralGeometryAllowed"] is not False:
        raise RuntimeError("procedural inset support is prohibited")
    unit_meters = float(manifest["architecture"]["unitMeters"])
    parcels = {parcel["id"]: parcel for parcel in dense_layout["parcels"]}
    sources_by_parcel: dict[str, list[bpy.types.Object]] = {}
    for obj in list(scene.objects):
        parcel_id = obj.get("get205_parcel_id")
        if (
            isinstance(parcel_id, str)
            and bool(obj.get("get205_source_architecture"))
            and not obj.hide_render
        ):
            sources_by_parcel.setdefault(parcel_id, []).append(obj)
    if set(sources_by_parcel) != set(parcels):
        missing = sorted(set(parcels) - set(sources_by_parcel))
        extra = sorted(set(sources_by_parcel) - set(parcels))
        raise RuntimeError(f"source-support parcel mismatch; missing={missing}, extra={extra}")

    rotation = math.radians(float(contract["rotationDegrees"]))
    scale = Matrix.Diagonal((
        float(contract["xyScale"]),
        float(contract["xyScale"]),
        float(contract["zScale"]),
        1.0,
    ))
    reports = []
    for parcel_id in sorted(parcels):
        bounds = parcels[parcel_id]["bounds"]
        center = Vector((
            (float(bounds["left"]) + float(bounds["right"])) * unit_meters / 2,
            (float(bounds["top"]) + float(bounds["bottom"])) * unit_meters / 2,
            0.0,
        ))
        transform = (
            Matrix.Translation(center)
            @ Matrix.Rotation(rotation, 4, "Z")
            @ scale
            @ Matrix.Translation(-center)
        )
        created = []
        for source in sources_by_parcel[parcel_id]:
            duplicate = source.copy()
            duplicate.data = source.data
            duplicate.parent = None
            duplicate.matrix_world = transform @ source.matrix_world
            duplicate.name = f"GET205.DENSE.R1.INSET-SUPPORT.{parcel_id}.{source.name}"
            source.users_collection[0].objects.link(duplicate)
            duplicate.hide_render = False
            duplicate["get205_parcel_id"] = parcel_id
            duplicate["get205_depth_owner"] = parcel_id
            duplicate["get205_source_architecture"] = True
            duplicate["get205_source_pack"] = manifest["source"]["pack"]
            duplicate["get205_source_role"] = "rotated-inset-source-support"
            duplicate["get205_dense_r1_operation"] = contract["mode"]
            duplicate["get205_reference_pixels_used"] = False
            created.append(duplicate)
        reports.append({
            "id": parcel_id,
            "mode": contract["mode"],
            "sourceObjectCount": len(created),
            "rotationDegrees": contract["rotationDegrees"],
            "xyScale": contract["xyScale"],
            "zScale": contract["zScale"],
        })
    if len(reports) != int(contract["requiredInstances"]):
        raise RuntimeError("dense-r1 inset source-support count drifted")
    return reports


def build_source_perimeter(
    manifest: dict[str, Any],
    dense_layout: dict[str, Any],
    templates: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    old = bpy.data.collections.get("GET205_V6_BACKDROP")
    if old is not None:
        remove_collection_and_objects(old.name)
    perimeter = bpy.data.collections.new("GET205_V6_DENSE_R1_SOURCE_PERIMETER")
    bpy.context.scene.collection.children.link(perimeter)
    unit_meters = float(manifest["architecture"]["unitMeters"])
    floor_height = float(manifest["architecture"]["floorHeightMeters"])
    prefixes = manifest["perimeter"]["sourcePrefixes"]
    reports = []
    for index, (identity, bounds, floors) in enumerate(perimeter_cells(dense_layout)):
        base_prefix = prefixes[(index * 7 + index // 11) % len(prefixes)]
        cap_prefix = prefixes[(index * 13 + 11 + index // 5) % len(prefixes)]
        if cap_prefix == base_prefix:
            cap_prefix = prefixes[(prefixes.index(cap_prefix) + 1) % len(prefixes)]
        rotation = float((index % 4) * 90)
        variation = 0.90 + (index % 7) * 0.015
        base = templates[base_prefix]
        cap = templates[cap_prefix]
        assembly_identity = f"{identity}:{base_prefix}+{cap_prefix}:r{int(rotation)}:v{index:03d}"
        base_matrix = fit_instance_matrix(
            bounds, floors, base["dimensions"], rotation,
            unit_meters, floor_height, inset_meters=0.30,
            height_fraction=0.72, xy_fraction=variation,
        )
        cap_matrix = fit_instance_matrix(
            bounds, floors, cap["dimensions"], rotation + 90,
            unit_meters, floor_height, inset_meters=0.30,
            height_fraction=0.42,
            xy_fraction=0.48 + (index % 5) * 0.035,
            z_offset=BUILDING_Z + float(floors) * floor_height * 0.58,
        )
        common = {
            "get205_backdrop_id": identity,
            "get205_depth_owner": identity,
            "get205_source_architecture": True,
            "get205_source_pack": manifest["source"]["pack"],
            "get205_assembly_identity": assembly_identity,
            "get205_unreachable": True,
            "get205_reference_pixels_used": False,
        }
        create_source_instance(
            f"GET205.DENSE.R1.PERIMETER.{identity}.base",
            perimeter, base["collection"], base_matrix,
            {**common, "get205_source_collection": base_prefix, "get205_source_role": "base"},
        )
        create_source_instance(
            f"GET205.DENSE.R1.PERIMETER.{identity}.cap",
            perimeter, cap["collection"], cap_matrix,
            {**common, "get205_source_collection": cap_prefix, "get205_source_role": "cap"},
        )
        reports.append({
            "id": identity,
            "assemblyIdentity": assembly_identity,
            "sourcePrefixes": [base_prefix, cap_prefix],
            "bounds": bounds,
            "floors": floors,
            "rotationDegrees": rotation,
            "depthOwner": identity,
        })
    for declaration in manifest["perimeter"]["foregroundFrame"]:
        identity = declaration["id"]
        bounds = declaration["bounds"]
        floors = int(declaration["floors"])
        base_prefix = declaration["baseSourcePrefix"]
        cap_prefix = declaration["capSourcePrefix"]
        rotation = 0.0
        base = templates[base_prefix]
        cap = templates[cap_prefix]
        assembly_identity = f"{identity}:{base_prefix}+{cap_prefix}:foreground-frame"
        base_matrix = fit_instance_matrix(
            bounds, floors, base["dimensions"], rotation,
            unit_meters, floor_height, inset_meters=0.30,
            height_fraction=0.72, xy_fraction=0.96,
        )
        cap_matrix = fit_instance_matrix(
            bounds, floors, cap["dimensions"], rotation + 90,
            unit_meters, floor_height, inset_meters=0.30,
            height_fraction=0.42, xy_fraction=0.55,
            z_offset=BUILDING_Z + float(floors) * floor_height * 0.58,
        )
        common = {
            "get205_backdrop_id": identity,
            "get205_depth_owner": identity,
            "get205_source_architecture": True,
            "get205_source_pack": manifest["source"]["pack"],
            "get205_assembly_identity": assembly_identity,
            "get205_unreachable": True,
            "get205_foreground_frame": True,
            "get205_reference_pixels_used": False,
        }
        create_source_instance(
            f"GET205.DENSE.R1.FOREGROUND.{identity}.base",
            perimeter, base["collection"], base_matrix,
            {**common, "get205_source_collection": base_prefix, "get205_source_role": "base"},
        )
        create_source_instance(
            f"GET205.DENSE.R1.FOREGROUND.{identity}.cap",
            perimeter, cap["collection"], cap_matrix,
            {**common, "get205_source_collection": cap_prefix, "get205_source_role": "cap"},
        )
        reports.append({
            "id": identity,
            "assemblyIdentity": assembly_identity,
            "sourcePrefixes": [base_prefix, cap_prefix],
            "bounds": bounds,
            "floors": floors,
            "rotationDegrees": rotation,
            "depthOwner": identity,
            "foregroundFrame": True,
        })
    return reports


def apply_dense_r1_look_adjustments(manifest: dict[str, Any]) -> dict[str, Any]:
    contract = manifest["lookAdjustments"]
    cool_sources = contract["coolAmbientSources"]
    warm_sources = contract["warmPracticalSources"]
    missing = [
        name for name in [*cool_sources, *warm_sources]
        if bpy.data.objects.get(name) is None or bpy.data.objects[name].type != "LIGHT"
    ]
    if missing:
        raise RuntimeError(f"dense-r1 look sources are missing: {missing}")

    source_report = []
    for names, scale, role in (
        (cool_sources, float(contract["coolAmbientEnergyScale"]), "cool-ambient"),
        (warm_sources, float(contract["warmPracticalEnergyScale"]), "warm-practical"),
    ):
        for name in names:
            light = bpy.data.objects[name]
            before = float(light.data.energy)
            light.data.energy = before * scale
            source_report.append({
                "name": name,
                "role": role,
                "scale": scale,
                "energyBefore": before,
                "energyAfter": float(light.data.energy),
            })

    world = bpy.context.scene.world
    background = world.node_tree.nodes.get("Background") if world and world.node_tree else None
    if background is None:
        raise RuntimeError("dense-r1 wet blue-black world background is missing")
    world_before = float(background.inputs["Strength"].default_value)
    background.inputs["Strength"].default_value = (
        world_before * float(contract["worldBackgroundStrengthScale"])
    )

    material = bpy.data.materials.get(contract["warmWindowMaterial"])
    if material is None or not material.use_nodes or material.node_tree is None:
        raise RuntimeError("dense-r1 warm clustered window material is missing")
    principled = next(
        (node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"),
        None,
    )
    if principled is None or "Emission Strength" not in principled.inputs:
        raise RuntimeError("dense-r1 warm window emission input is missing")
    emission_before = float(principled.inputs["Emission Strength"].default_value)
    principled.inputs["Emission Strength"].default_value = (
        emission_before * float(contract["warmWindowEmissionScale"])
    )
    return {
        "basis": contract["basis"],
        "sources": source_report,
        "worldBackground": {
            "scale": contract["worldBackgroundStrengthScale"],
            "strengthBefore": world_before,
            "strengthAfter": float(background.inputs["Strength"].default_value),
        },
        "warmWindow": {
            "material": contract["warmWindowMaterial"],
            "scale": contract["warmWindowEmissionScale"],
            "strengthBefore": emission_before,
            "strengthAfter": float(principled.inputs["Emission Strength"].default_value),
        },
        "deviceCyanEnergyScale": contract["deviceCyanEnergyScale"],
        "redThreatEnergyScale": contract["redThreatEnergyScale"],
    }


def restore_wet_material_links(manifest: dict[str, Any]) -> list[dict[str, str]]:
    """Restore the accepted r8 procedural roughness links after texture repair."""
    reports: list[dict[str, str]] = []
    material_names = manifest["lookAdjustments"]["wetMaterialRoughnessLinks"]
    for material_name in material_names:
        material = bpy.data.materials.get(material_name)
        if material is None or not material.use_nodes or material.node_tree is None:
            raise RuntimeError(f"wet material is missing its node tree: {material_name}")
        map_ranges = [
            node for node in material.node_tree.nodes if node.type == "MAP_RANGE"
        ]
        principled_nodes = [
            node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"
        ]
        if len(map_ranges) != 1 or len(principled_nodes) != 1:
            raise RuntimeError(
                f"wet material has ambiguous roughness nodes: {material_name} "
                f"({len(map_ranges)} map ranges, {len(principled_nodes)} principled shaders)"
            )
        map_range = map_ranges[0]
        principled = principled_nodes[0]
        result_socket = map_range.outputs.get("Result")
        roughness_socket = principled.inputs.get("Roughness")
        if result_socket is None or roughness_socket is None:
            raise RuntimeError(f"wet material roughness sockets are missing: {material_name}")
        for link in list(roughness_socket.links):
            material.node_tree.links.remove(link)
        material.node_tree.links.new(result_socket, roughness_socket)
        reports.append({
            "material": material_name,
            "fromNode": map_range.name,
            "fromSocket": result_socket.name,
            "toNode": principled.name,
            "toSocket": roughness_socket.name,
        })
    return reports


def enforce_hidzu_font(manifest: dict[str, Any]) -> dict[str, Any]:
    font_path = Path(manifest["identity"]["hidzu"]["fontPath"])
    if font_path != APPROVED_HIDZU_FONT:
        raise RuntimeError("dense-r1 HIDZU font contract drifted")
    if not font_path.is_file():
        raise RuntimeError(f"approved HIDZU font is missing: {font_path}")
    font = next(
        (value for value in bpy.data.fonts if Path(value.filepath).resolve() == font_path.resolve()),
        None,
    ) or bpy.data.fonts.load(str(font_path))
    tower_size = float(manifest["identity"]["hidzu"]["denseSceneTowerCurveSize"])
    glyphs = []
    for obj in bpy.context.scene.objects:
        if obj.type != "FONT" or not obj.get("get205_hidzu_component"):
            continue
        obj.data.font = font
        if ".TOWER." in obj.name:
            obj.data.size = tower_size
            obj.data.resolution_u = max(int(obj.data.resolution_u), 12)
            obj.scale.x = abs(float(obj.scale.x))
        obj["get205_hidzu_font"] = manifest["identity"]["hidzu"]["font"]
        glyphs.append({
            "name": obj.name,
            "copy": obj.data.body,
            "component": obj["get205_hidzu_component"],
            "scaleX": float(obj.scale.x),
            "curveSize": float(obj.data.size),
        })
    tower_copy = "".join(
        glyph["copy"] for glyph in sorted(
            [entry for entry in glyphs if ".TOWER." in entry["name"] and entry["component"] == "extruded-letters"],
            key=lambda entry: -bpy.data.objects[entry["name"]].location.z,
        )
    )
    if tower_copy != manifest["identity"]["hidzu"]["copy"]:
        raise RuntimeError(f"dimensional HIDZU tower copy is {tower_copy!r}")
    return {
        "font": manifest["identity"]["hidzu"]["font"],
        "fontPath": str(font_path),
        "towerCurveSize": tower_size,
        "towerCopy": tower_copy,
        "glyphs": glyphs,
        "dimensional": True,
        "bannerPlanes": 0,
        "decals": 0,
    }


def configure_scene(manifest: dict[str, Any]) -> None:
    scene = bpy.context.scene
    scene.name = manifest["id"].upper().replace("-", "_")
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"
    scene.cycles.samples = int(manifest["render"]["samples"])
    scene.cycles.use_adaptive_sampling = bool(manifest["render"]["adaptiveSampling"])
    scene.cycles.use_denoising = bool(manifest["render"]["denoising"])
    scene.render.resolution_x = int(manifest["camera"]["width"])
    scene.render.resolution_y = int(manifest["camera"]["height"])
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "AgX"
    for look in ("AgX - Medium High Contrast", "Medium High Contrast"):
        try:
            scene.view_settings.look = look
            break
        except TypeError:
            continue
    addon = bpy.context.preferences.addons.get("cycles")
    if addon is None:
        raise RuntimeError("Cycles addon is unavailable")
    preferences = addon.preferences
    preferences.compute_device_type = "METAL"
    preferences.get_devices()
    devices = [device for device in preferences.devices if device.type == "METAL"]
    if not devices:
        raise RuntimeError("Metal Cycles device is unavailable")
    for device in preferences.devices:
        device.use = device.type == "METAL"


def purge_unused_datablocks() -> None:
    for _ in range(3):
        if bpy.data.orphans_purge(do_recursive=True) == 0:
            break


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    if tuple(bpy.app.version) != EXPECTED_BLENDER_VERSION:
        raise RuntimeError(f"Expected Blender 5.0.1; found {bpy.app.version_string}")
    manifest_path = (
        args.manifest.expanduser().resolve()
        if args.manifest
        else repo_root / MANIFEST_RELATIVE_PATH
    )
    manifest = read_json(manifest_path)
    dense_path = verify_pinned_file(repo_root, manifest["authority"]["denseManifest"])
    verify_pinned_file(repo_root, manifest["authority"]["denseValidation"])
    verify_pinned_file(repo_root, manifest["authority"]["denseScene"])
    base_path = verify_pinned_file(repo_root, manifest["source"]["baseScene"])
    catalog_path = verify_pinned_file(repo_root, manifest["source"]["catalog"])
    if Path(bpy.data.filepath).resolve() != base_path.resolve():
        raise RuntimeError(f"open the pinned accepted source scene before building: {base_path}")
    if any(manifest["gates"][key] for key in (
        "stateBakesAllowed", "runtimeMutationAllowed", "publicationAllowed"
    )):
        raise RuntimeError("states and runtime remain parked at the blue-hour source gate")
    missing_before = audit_external_images()
    if missing_before:
        raise RuntimeError("accepted source scene has missing images:\n" + json.dumps(missing_before, indent=2))

    dense_layout = read_json(dense_path)
    historical_layout = read_json(repo_root / HISTORICAL_LAYOUT_RELATIVE_PATH)
    removed_staging = remove_hidden_source_staging(bpy.context.scene)
    retained = refit_retained_parcels(
        bpy.context.scene, manifest, historical_layout, dense_layout
    )
    prefixes = set(manifest["perimeter"]["sourcePrefixes"])
    prefixes.update(entry["sourcePrefix"] for entry in manifest["architecture"]["addedParcels"])
    templates = append_catalog_templates(catalog_path, prefixes)
    legacy.relink_source_textures(repo_root)
    wet_material_links = restore_wet_material_links(manifest)
    added = build_added_parcels(bpy.context.scene, manifest, dense_layout, templates)
    inset_support = build_inset_source_support(
        bpy.context.scene, manifest, dense_layout
    )
    perimeter = build_source_perimeter(manifest, dense_layout, templates)
    look_adjustments = apply_dense_r1_look_adjustments(manifest)
    hidzu = enforce_hidzu_font(manifest)
    configure_scene(manifest)
    purge_unused_datablocks()
    bpy.context.view_layer.update()
    missing_after = audit_external_images()
    if missing_after:
        raise RuntimeError("dense-r1 derivative has missing images:\n" + json.dumps(missing_after, indent=2))
    if len(retained) != manifest["acceptance"]["requiredRetainedParcels"]:
        raise RuntimeError("retained parcel count drifted")
    if len(added) != manifest["acceptance"]["requiredAddedParcels"]:
        raise RuntimeError("added parcel count drifted")
    if len(perimeter) != manifest["acceptance"]["requiredPerimeterBuildings"]:
        raise RuntimeError("source perimeter count drifted")
    if len({entry["assemblyIdentity"] for entry in perimeter}) != len(perimeter):
        raise RuntimeError("source perimeter repeated an assembly identity")

    scene = bpy.context.scene
    scene["get205_ticket"] = "GET-205"
    scene["get205_stage"] = manifest["stage"]
    scene["get205_manifest_sha256"] = sha256_file(manifest_path)
    scene["get205_dense_manifest_sha256"] = manifest["authority"]["denseManifest"]["sha256"]
    scene["get205_base_scene_sha256"] = manifest["source"]["baseScene"]["sha256"]
    scene["get205_source_catalog_sha256"] = manifest["source"]["catalog"]["sha256"]
    scene["get205_retained_parcels"] = len(retained)
    scene["get205_added_parcels"] = len(added)
    scene["get205_inset_source_support_assemblies"] = len(inset_support)
    scene["get205_perimeter_buildings"] = len(perimeter)
    scene["get205_missing_external_images_before_save"] = 0
    scene["get205_random_population"] = False
    scene["get205_reference_pixels_used"] = False

    output_root = repo_root / manifest["outputs"]["root"]
    output_root.mkdir(parents=True, exist_ok=True)
    provenance = {
        "schemaVersion": 1,
        "id": f"{manifest['id']}-source-provenance",
        "ticket": "GET-205",
        "stage": manifest["stage"],
        "sourcePack": manifest["source"]["pack"],
        "referencePixelsUsedInProduction": False,
        "baseScene": manifest["source"]["baseScene"],
        "sourceCatalog": manifest["source"]["catalog"],
        "removedHiddenSourceStagingObjects": removed_staging,
        "retainedParcelCount": len(retained),
        "addedParcelCount": len(added),
        "insetSourceSupportCount": len(inset_support),
        "playableParcelCount": len(retained) + len(added),
        "perimeterBuildingCount": len(perimeter),
        "catalogTemplateCount": len(templates),
        "catalogPrefixes": sorted(templates),
        "missingExternalImageCount": 0,
        "retainedParcels": retained,
        "addedParcels": added,
        "insetSourceSupport": inset_support,
        "perimeter": perimeter,
        "lookAdjustments": look_adjustments,
        "wetMaterialLinks": wet_material_links,
        "hidzu": hidzu,
    }
    (output_root / manifest["outputs"]["provenanceReport"]).write_text(
        json.dumps(provenance, indent=2) + "\n", encoding="utf-8"
    )
    scene_path = output_root / manifest["outputs"]["scene"]
    bpy.ops.wm.save_as_mainfile(filepath=str(scene_path), compress=True)
    if sha256_file(base_path) != manifest["source"]["baseScene"]["sha256"]:
        raise RuntimeError("immutable accepted source master changed during dense-r1 derivation")
    if sha256_file(catalog_path) != manifest["source"]["catalog"]["sha256"]:
        raise RuntimeError("immutable source catalog changed during dense-r1 derivation")
    purge_unused_datablocks()
    print(
        f"GET-205 {manifest['id']} built: {len(retained)} retained + {len(added)} added, "
        f"{len(perimeter)} source perimeter buildings -> {scene_path}"
    )


if __name__ == "__main__":
    try:
        main()
    except Exception:  # Blender otherwise exits zero for an uncaught --python exception.
        traceback.print_exc()
        sys.exit(1)
