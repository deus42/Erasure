#!/usr/bin/env python3
"""Build the versioned GET-205 v6 Phase A real-source architecture scene."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import struct
import sys
from pathlib import Path
from typing import Any, Iterable, Sequence

import bpy
import bmesh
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
    group_buildings,
)
from build_reference_native_v6_greybox import (  # noqa: E402
    FLOOR_HEIGHT_METERS,
    UNIT_METERS,
    add_box,
    build_cafe_terrace,
    build_gate,
    build_ground,
    build_presence,
    build_terminal,
    build_transit_shelter,
    point_at,
    set_camera,
)


PHASE_A_MANIFEST = Path(
    "art/blender/get205/manifests/reference-native-v6-source-hero-phase-a.json"
)
LAYOUT_MANIFEST = Path("art/blender/get205/manifests/reference-native-v6.json")
FONT_PATH = Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf")
BUILDING_Z = 0.12
STREET_FACE_INSET_METERS = 0.18


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build the GET-205 v6 Phase A source hero")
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


def verify_immutable_inputs(repo_root: Path, manifest: dict[str, Any]) -> dict[str, Any]:
    evidence: dict[str, Any] = {}
    for identity, declaration in manifest["source"]["immutableInputs"].items():
        path = repo_root / declaration["path"]
        if not path.is_file():
            raise RuntimeError(f"immutable input is missing: {path}")
        actual_sha256 = sha256_file(path)
        actual_bytes = path.stat().st_size
        if actual_sha256 != declaration["sha256"] or actual_bytes != declaration["bytes"]:
            raise RuntimeError(f"immutable input drifted: {identity}")
        evidence[identity] = {
            "path": declaration["path"],
            "sha256": actual_sha256,
            "bytes": actual_bytes,
            "auditedMissingExternalImages": declaration["auditedMissingExternalImages"],
            "modified": False,
        }
    return evidence


def bounds_json(value: Any) -> dict[str, list[float]]:
    return {
        "minimum": [round(float(component), 6) for component in value.minimum],
        "maximum": [round(float(component), 6) for component in value.maximum],
        "dimensions": [round(float(component), 6) for component in value.dimensions],
        "center": [round(float(component), 6) for component in value.center],
    }


def matrix_json(matrix: Matrix) -> list[list[float]]:
    return [
        [round(float(matrix[row][column]), 9) for column in range(4)]
        for row in range(4)
    ]


def mesh_complexity(objects: Sequence[bpy.types.Object]) -> tuple[int, int]:
    vertices = 0
    triangles = 0
    for obj in objects:
        if obj.type != "MESH" or obj.data is None:
            continue
        vertices += len(obj.data.vertices)
        obj.data.calc_loop_triangles()
        triangles += len(obj.data.loop_triangles)
    return vertices, triangles


def mesh_sha256(objects: Sequence[bpy.types.Object]) -> str:
    digest = hashlib.sha256()
    for obj in sorted(objects, key=lambda candidate: candidate.name):
        if obj.type != "MESH" or obj.data is None:
            continue
        digest.update(str(obj.get("get205_source_object", obj.name)).encode())
        for row in obj.matrix_world:
            digest.update(struct.pack("<4d", *(float(value) for value in row)))
        for vertex in obj.data.vertices:
            digest.update(struct.pack("<3f", *(float(value) for value in vertex.co)))
        for polygon in obj.data.polygons:
            digest.update(struct.pack("<I", len(polygon.vertices)))
            for index in polygon.vertices:
                digest.update(struct.pack("<I", int(index)))
    return digest.hexdigest()


def remove_above_world_z(obj: bpy.types.Object, maximum_z: float) -> tuple[bool, bool]:
    """Crop a placed source mesh to the frozen height without replacing its facade."""
    if obj.type != "MESH" or obj.data is None:
        return False, False
    editable = bmesh.new()
    editable.from_mesh(obj.data)
    editable.verts.ensure_lookup_table()
    outside = [
        vertex
        for vertex in editable.verts
        if (obj.matrix_world @ vertex.co).z > maximum_z + 0.0001
    ]
    cropped = bool(outside)
    if outside:
        bmesh.ops.delete(editable, geom=outside, context="VERTS")
    retained = bool(editable.verts) and bool(editable.faces)
    if retained:
        editable.to_mesh(obj.data)
        obj.data.update()
    editable.free()
    return retained, cropped


def source_material_names(objects: Iterable[bpy.types.Object]) -> list[str]:
    return sorted({
        slot.material.name
        for obj in objects
        for slot in obj.material_slots
        if slot.material is not None
    })


def source_object_names(objects: Iterable[bpy.types.Object]) -> list[str]:
    return sorted({str(obj.name).split(".00", 1)[0] for obj in objects})


def structural_fit_members(objects: Sequence[bpy.types.Object]) -> list[bpy.types.Object]:
    """Exclude protruding garnish from bounds used to register the building body."""
    excluded_tokens = ("_Props", "_Light", "_Ads", "_SolarPanels")
    retained = [
        obj for obj in objects
        if obj.type == "MESH" and not any(token in obj.name for token in excluded_tokens)
    ]
    if not retained:
        raise RuntimeError("source assembly has no structural members for fit registration")
    return retained


def create_parcel_collection(
    architecture: bpy.types.Collection,
    parcel_id: str,
) -> bpy.types.Collection:
    name = f"GET205_V6_SOURCE_{parcel_id.upper().replace('.', '_')}"
    collection = bpy.data.collections.new(name)
    architecture.children.link(collection)
    collection["get205_parcel_id"] = parcel_id
    collection["get205_geometry_mode"] = "real-source-assemblies-no-camera-visible-envelopes"
    return collection


def append_donor_collections(
    donor_path: Path,
    collection_names: Sequence[str],
) -> dict[str, bpy.types.Collection]:
    """Append immutable GET-204 assemblies without linking or mutating the donor."""
    requested = tuple(sorted(set(collection_names)))
    with bpy.data.libraries.load(str(donor_path), link=False) as (available, target):
        missing = sorted(set(requested) - set(available.collections))
        if missing:
            raise RuntimeError(f"GET-204 donor collections are missing: {missing}")
        target.collections = list(requested)
    appended = {
        collection.name: collection
        for collection in target.collections
        if collection is not None
    }
    if any(collection is None for collection in appended.values()):
        raise RuntimeError("GET-204 donor collection append returned an unresolved collection")
    return appended


def build_registered_donor_parcel(
    parcel: dict[str, Any],
    declaration: dict[str, Any],
    support_declaration: dict[str, Any],
    raw_groups: dict[str, list[bpy.types.Object]],
    donor_collections: dict[str, bpy.types.Collection],
    architecture: bpy.types.Collection,
    material_cache: dict[str, bpy.types.Material],
    maximum_source_relief_meters: float,
) -> dict[str, Any]:
    donor_collection = donor_collections[declaration["donorCollection"]]
    source_members = [obj for obj in donor_collection.objects if obj.type == "MESH"]
    if not source_members:
        raise RuntimeError(f"donor collection is empty for {parcel['id']}")
    source_bounds = bounds_for(source_members)
    source_fit_bounds = bounds_for(structural_fit_members(source_members))
    raw_members = legacy.crop_source_members(
        legacy.source_members_for(raw_groups, declaration["sourcePrefix"]),
        declaration["sourceRegion"],
    )
    raw_bounds = bounds_for(raw_members)
    raw_fit_bounds = bounds_for(structural_fit_members(raw_members))
    filler_members = legacy.crop_source_members(
        legacy.source_members_for(raw_groups, support_declaration["sourcePrefix"]),
        support_declaration["sourceRegion"],
    )
    filler_bounds = bounds_for(filler_members)
    filler_fit_bounds = bounds_for(structural_fit_members(filler_members))
    retained_source_objects = sorted(set(
        [obj.name for obj in source_members]
        + source_object_names(raw_members)
        + source_object_names(filler_members)
    ))
    retained_source_materials = sorted(set(
        source_material_names(source_members)
        + source_material_names(raw_members)
        + source_material_names(filler_members)
    ))
    if not retained_source_materials:
        raise RuntimeError(f"donor materials are empty for {parcel['id']}")

    bounds = parcel["bounds"]
    target_width = (
        float(bounds["right"]) - float(bounds["left"])
    ) * UNIT_METERS - STREET_FACE_INSET_METERS * 2 + maximum_source_relief_meters * 2
    target_depth = (
        float(bounds["bottom"]) - float(bounds["top"])
    ) * UNIT_METERS - STREET_FACE_INSET_METERS * 2 + maximum_source_relief_meters * 2
    target_height = (
        float(parcel["floors"]) * FLOOR_HEIGHT_METERS + maximum_source_relief_meters
    )
    rotation_degrees = float(declaration["rotationDegrees"])
    rotation = int(rotation_degrees) % 180
    if rotation == 90:
        scale_x = target_depth / source_fit_bounds.dimensions[0]
        scale_y = target_width / source_fit_bounds.dimensions[1]
    else:
        scale_x = target_width / source_fit_bounds.dimensions[0]
        scale_y = target_depth / source_fit_bounds.dimensions[1]
    scale_z = target_height / source_fit_bounds.dimensions[2]
    scales = (scale_x, scale_y, scale_z)
    if any(not math.isfinite(scale) or scale <= 0 for scale in scales):
        raise RuntimeError(f"invalid registered donor fit for {parcel['id']}")
    center_x, center_y = street_anchored_center(
        bounds,
        declaration["streetFace"],
        target_width,
        target_depth,
    )
    source_center = Vector((
        source_fit_bounds.center[0],
        source_fit_bounds.center[1],
        source_fit_bounds.minimum[2],
    ))
    transform = (
        Matrix.Translation(Vector((center_x, center_y, BUILDING_Z)))
        @ Matrix.Rotation(math.radians(rotation_degrees), 4, "Z")
        @ Matrix.Diagonal((scale_x, scale_y, scale_z, 1.0))
        @ Matrix.Translation(-source_center)
    )
    raw_rotation = int(rotation_degrees) % 180
    if raw_rotation == 90:
        raw_scale_x = target_depth / raw_fit_bounds.dimensions[0]
        raw_scale_y = target_width / raw_fit_bounds.dimensions[1]
    else:
        raw_scale_x = target_width / raw_fit_bounds.dimensions[0]
        raw_scale_y = target_depth / raw_fit_bounds.dimensions[1]
    raw_scale_z = target_height / raw_fit_bounds.dimensions[2]
    raw_center = Vector((
        raw_fit_bounds.center[0], raw_fit_bounds.center[1], raw_fit_bounds.minimum[2]
    ))
    raw_transform = (
        Matrix.Translation(Vector((center_x, center_y, BUILDING_Z)))
        @ Matrix.Rotation(math.radians(rotation_degrees), 4, "Z")
        @ Matrix.Diagonal((raw_scale_x, raw_scale_y, raw_scale_z, 1.0))
        @ Matrix.Translation(-raw_center)
    )
    raw_support_transform = (
        Matrix.Translation(Vector((center_x, center_y, BUILDING_Z)))
        @ Matrix.Rotation(math.radians(rotation_degrees + 180.0), 4, "Z")
        @ Matrix.Diagonal((raw_scale_x * 0.96, raw_scale_y * 0.96, raw_scale_z * 0.98, 1.0))
        @ Matrix.Translation(-raw_center)
    )
    filler_rotation_degrees = rotation_degrees + 90.0
    filler_rotation = int(filler_rotation_degrees) % 180
    if filler_rotation == 90:
        filler_scale_x = target_depth / filler_fit_bounds.dimensions[0]
        filler_scale_y = target_width / filler_fit_bounds.dimensions[1]
    else:
        filler_scale_x = target_width / filler_fit_bounds.dimensions[0]
        filler_scale_y = target_depth / filler_fit_bounds.dimensions[1]
    filler_scale_z = target_height / filler_fit_bounds.dimensions[2]
    filler_center = Vector((
        filler_fit_bounds.center[0], filler_fit_bounds.center[1], filler_fit_bounds.minimum[2]
    ))
    filler_transform = (
        Matrix.Translation(Vector((center_x, center_y, BUILDING_Z)))
        @ Matrix.Rotation(math.radians(filler_rotation_degrees), 4, "Z")
        @ Matrix.Diagonal((
            filler_scale_x * 0.97,
            filler_scale_y * 0.97,
            filler_scale_z * 0.97,
            1.0,
        ))
        @ Matrix.Translation(-filler_center)
    )
    collection = create_parcel_collection(architecture, str(parcel["id"]))
    style = legacy.surface_style_for(str(parcel["id"]))
    created: list[bpy.types.Object] = []
    for source in source_members:
        source_world = source.matrix_world.copy()
        duplicate = source.copy()
        duplicate.data = source.data.copy() if source.data else None
        duplicate.parent = None
        duplicate.matrix_world = transform @ source_world
        duplicate.name = f"GET205.V6.REAL-DONOR.{parcel['id']}.{source.name}"
        collection.objects.link(duplicate)
        duplicate["get205_parcel_id"] = str(parcel["id"])
        duplicate["get205_source_architecture"] = True
        duplicate["get205_source_pack"] = "KitBash3D Neo Tokyo 2"
        duplicate["get205_source_collection"] = declaration["sourceCollection"]
        duplicate["get205_donor_collection"] = declaration["donorCollection"]
        duplicate["get205_source_object"] = source.name
        duplicate["get205_source_role"] = "registered-get204-donor-assembly"
        duplicate["get205_fit_mode"] = "bounded-axis-fit-street-face-anchored"
        duplicate["get205_street_face"] = declaration["streetFace"]
        duplicate["get205_overflow_direction"] = declaration["overflowDirection"]
        duplicate["get205_reference_pixels_used"] = False
        legacy.assign_source_materials(duplicate, "off", material_cache, style)
        created.append(duplicate)
    for source_role, role_transform in (
        ("raw-source-street-skin", raw_transform),
        ("raw-source-rotated-inset", raw_support_transform),
    ):
        for source in raw_members:
            source_world = source.matrix_world.copy()
            duplicate = source.copy()
            duplicate.data = source.data.copy() if source.data else None
            duplicate.parent = None
            duplicate.matrix_world = role_transform @ source_world
            duplicate.name = f"GET205.V6.REAL-SKIN.{parcel['id']}.{source_role}.{source.name}"
            collection.objects.link(duplicate)
            duplicate["get205_parcel_id"] = str(parcel["id"])
            duplicate["get205_source_architecture"] = True
            duplicate["get205_source_pack"] = "KitBash3D Neo Tokyo 2"
            duplicate["get205_source_collection"] = declaration["sourceCollection"]
            duplicate["get205_donor_collection"] = declaration["donorCollection"]
            duplicate["get205_source_object"] = source.name
            duplicate["get205_source_role"] = source_role
            duplicate["get205_fit_mode"] = "bounded-axis-fit-street-face-anchored"
            duplicate["get205_street_face"] = declaration["streetFace"]
            duplicate["get205_overflow_direction"] = declaration["overflowDirection"]
            duplicate["get205_reference_pixels_used"] = False
            legacy.assign_source_materials(duplicate, "off", material_cache, style)
            created.append(duplicate)
    for source in filler_members:
        source_world = source.matrix_world.copy()
        duplicate = source.copy()
        duplicate.data = source.data.copy() if source.data else None
        duplicate.parent = None
        duplicate.matrix_world = filler_transform @ source_world
        duplicate.name = f"GET205.V6.REAL-FILL.{parcel['id']}.{source.name}"
        collection.objects.link(duplicate)
        duplicate["get205_parcel_id"] = str(parcel["id"])
        duplicate["get205_source_architecture"] = True
        duplicate["get205_source_pack"] = "KitBash3D Neo Tokyo 2"
        duplicate["get205_source_collection"] = support_declaration["sourceCollection"]
        duplicate["get205_donor_collection"] = declaration["donorCollection"]
        duplicate["get205_source_object"] = source.name
        duplicate["get205_source_role"] = support_declaration["role"]
        duplicate["get205_fit_mode"] = "bounded-axis-fit-street-face-anchored"
        duplicate["get205_street_face"] = declaration["streetFace"]
        duplicate["get205_overflow_direction"] = declaration["overflowDirection"]
        duplicate["get205_reference_pixels_used"] = False
        legacy.assign_source_materials(duplicate, "off", material_cache, style)
        created.append(duplicate)
    for source in [*raw_members, *filler_members]:
        bpy.data.objects.remove(source, do_unlink=True)
    bpy.context.view_layer.update()
    placed_bounds = bounds_for(created)
    vertex_count, triangle_count = mesh_complexity(created)
    fingerprint = mesh_sha256(created)
    authored_operations = [
        "append-immutable-get204-registered-source-assembly",
        "clear-parent-preserve-world-transform",
        "bounded-axis-fit-street-face-anchored",
        f"overflow-{declaration['overflowDirection']}",
        "raw-source-street-skin-over-registered-donor",
        "raw-source-rotated-inset-support",
        "inset-real-source-structural-support",
    ]
    evidence = {
        "id": str(parcel["id"]),
        "sourceCollection": declaration["sourceCollection"],
        "donorCollection": declaration["donorCollection"],
        "retainedSourceObjects": retained_source_objects,
        "retainedSourceMaterials": retained_source_materials,
        "sourceBounds": {
            "registeredDonor": {
                "complete": bounds_json(source_bounds),
                "structuralFit": bounds_json(source_fit_bounds),
            },
            "rawStreetSkin": {
                "complete": bounds_json(raw_bounds),
                "structuralFit": bounds_json(raw_fit_bounds),
            },
            "sourceStructuralSupport": {
                "complete": bounds_json(filler_bounds),
                "structuralFit": bounds_json(filler_fit_bounds),
            },
        },
        "placedBounds": bounds_json(placed_bounds),
        "transform": {
            "registeredDonor": matrix_json(transform),
            "rawStreetSkin": matrix_json(raw_transform),
            "rawInsetSupport": matrix_json(raw_support_transform),
            "sourceStructuralSupport": matrix_json(filler_transform),
        },
        "vertexCount": vertex_count,
        "triangleCount": triangle_count,
        "meshSha256": fingerprint,
        "authoredOperations": authored_operations,
        "streetFace": declaration["streetFace"],
        "overflowDirection": declaration["overflowDirection"],
        "axisScale": [round(value, 9) for value in scales],
        "maximumSourceReliefMeters": maximum_source_relief_meters,
        "sourceObjectCount": len(created),
        "cameraVisibleProceduralEnvelope": False,
        "generatedReplacementFacade": False,
    }
    collection["get205_source_collection"] = declaration["sourceCollection"]
    collection["get205_donor_collection"] = declaration["donorCollection"]
    collection["get205_retained_source_objects"] = json.dumps(retained_source_objects)
    collection["get205_retained_source_materials"] = json.dumps(retained_source_materials)
    collection["get205_source_bounds"] = json.dumps(evidence["sourceBounds"])
    collection["get205_placed_bounds"] = json.dumps(evidence["placedBounds"])
    collection["get205_transform"] = json.dumps(evidence["transform"])
    collection["get205_vertex_count"] = vertex_count
    collection["get205_triangle_count"] = triangle_count
    collection["get205_mesh_sha256"] = fingerprint
    collection["get205_authored_operations"] = json.dumps(authored_operations)
    return evidence


def street_anchored_center(
    bounds: dict[str, float],
    street_face: str,
    placed_width: float,
    placed_depth: float,
) -> tuple[float, float]:
    left = float(bounds["left"]) * UNIT_METERS
    right = float(bounds["right"]) * UNIT_METERS
    top = float(bounds["top"]) * UNIT_METERS
    bottom = float(bounds["bottom"]) * UNIT_METERS
    center_x = (left + right) / 2
    center_y = (top + bottom) / 2
    if street_face == "south":
        center_y = bottom - STREET_FACE_INSET_METERS - placed_depth / 2
    elif street_face == "north":
        center_y = top + STREET_FACE_INSET_METERS + placed_depth / 2
    elif street_face == "east":
        center_x = right - STREET_FACE_INSET_METERS - placed_width / 2
    elif street_face == "west":
        center_x = left + STREET_FACE_INSET_METERS + placed_width / 2
    else:
        raise RuntimeError(f"unsupported street face: {street_face}")
    return center_x, center_y


def build_real_source_parcel(
    parcel: dict[str, Any],
    declaration: dict[str, Any],
    groups: dict[str, list[bpy.types.Object]],
    architecture: bpy.types.Collection,
    material_cache: dict[str, bpy.types.Material],
    roof_material: bpy.types.Material,
) -> dict[str, Any]:
    if declaration["fitMode"] != "bounded-axis-fit-street-face-anchored":
        raise RuntimeError(f"unsupported Phase A fit mode for {parcel['id']}")
    source_members = legacy.source_members_for(groups, declaration["sourcePrefix"])
    region_members = legacy.crop_source_members(source_members, declaration["sourceRegion"])
    source_bounds = bounds_for(region_members)
    support_declaration = {
        "sourcePrefix": "SmallE",
        "sourceCollection": "KitBash3D Neo Tokyo 2/SmallE",
        "sourceRegion": {
            "id": "SmallE.upper-left",
            "minimum": {"x": -17, "y": -117},
            "maximum": {"x": -2, "y": -99},
        },
    }
    support_members = legacy.crop_source_members(
        legacy.source_members_for(groups, support_declaration["sourcePrefix"]),
        support_declaration["sourceRegion"],
    )
    support_bounds = bounds_for(support_members)
    retained_source_objects = sorted(set(
        source_object_names(region_members) + source_object_names(support_members)
    ))
    retained_source_materials = sorted(set(
        source_material_names(region_members) + source_material_names(support_members)
    ))
    if not retained_source_objects or not retained_source_materials:
        raise RuntimeError(f"empty source identity for {parcel['id']}")

    rotation_degrees = float(declaration["rotationDegrees"])
    rotation = int(rotation_degrees) % 180
    rotated_width = source_bounds.dimensions[1] if rotation == 90 else source_bounds.dimensions[0]
    rotated_depth = source_bounds.dimensions[0] if rotation == 90 else source_bounds.dimensions[1]
    parcel_width = (float(parcel["bounds"]["right"]) - float(parcel["bounds"]["left"])) * UNIT_METERS
    parcel_depth = (float(parcel["bounds"]["bottom"]) - float(parcel["bounds"]["top"])) * UNIT_METERS
    target_width = parcel_width - STREET_FACE_INSET_METERS * 2
    target_depth = parcel_depth - STREET_FACE_INSET_METERS * 2
    target_height = float(parcel["floors"]) * FLOOR_HEIGHT_METERS
    if rotation == 90:
        scale_x = target_depth / source_bounds.dimensions[0]
        scale_y = target_width / source_bounds.dimensions[1]
    else:
        scale_x = target_width / source_bounds.dimensions[0]
        scale_y = target_depth / source_bounds.dimensions[1]
    scale_z = target_height / source_bounds.dimensions[2]
    scales = (scale_x, scale_y, scale_z)
    if any(not math.isfinite(scale) or scale <= 0 for scale in scales):
        raise RuntimeError(f"invalid bounded source fit for {parcel['id']}")
    placed_width = target_width
    placed_depth = target_depth
    center_x, center_y = street_anchored_center(
        parcel["bounds"], declaration["streetFace"], placed_width, placed_depth
    )
    source_center = Vector((source_bounds.center[0], source_bounds.center[1], source_bounds.minimum[2]))
    transform = (
        Matrix.Translation(Vector((center_x, center_y, BUILDING_Z)))
        @ Matrix.Rotation(math.radians(rotation_degrees), 4, "Z")
        @ Matrix.Diagonal((scale_x, scale_y, scale_z, 1.0))
        @ Matrix.Translation(-source_center)
    )
    support_rotation_degrees = rotation_degrees + 180.0
    support_rotation = int(support_rotation_degrees) % 180
    if support_rotation == 90:
        support_scale_x = target_depth / support_bounds.dimensions[0]
        support_scale_y = target_width / support_bounds.dimensions[1]
    else:
        support_scale_x = target_width / support_bounds.dimensions[0]
        support_scale_y = target_depth / support_bounds.dimensions[1]
    support_scale_z = target_height / support_bounds.dimensions[2]
    support_center = Vector((
        support_bounds.center[0],
        support_bounds.center[1],
        support_bounds.minimum[2],
    ))
    support_transform = (
        Matrix.Translation(Vector((center_x, center_y, BUILDING_Z)))
        @ Matrix.Rotation(math.radians(support_rotation_degrees), 4, "Z")
        @ Matrix.Diagonal((
            support_scale_x * 0.98,
            support_scale_y * 0.98,
            support_scale_z * 0.98,
            1.0,
        ))
        @ Matrix.Translation(-support_center)
    )
    collection = create_parcel_collection(architecture, str(parcel["id"]))
    created: list[bpy.types.Object] = []
    style = legacy.surface_style_for(str(parcel["id"]))
    for source_role, role_transform, role_members, source_collection, source_region_id in (
        (
            "primary-street-identity",
            transform,
            region_members,
            declaration["sourceCollection"],
            declaration["sourceRegion"]["id"],
        ),
        (
            "inset-real-source-structural-support",
            support_transform,
            support_members,
            support_declaration["sourceCollection"],
            support_declaration["sourceRegion"]["id"],
        ),
    ):
        for source in role_members:
            duplicate = source.copy()
            duplicate.data = source.data.copy() if source.data else None
            duplicate.parent = None
            duplicate.matrix_world = role_transform @ source.matrix_world
            duplicate.name = (
                f"GET205.V6.REAL-SOURCE.{parcel['id']}.{source_role}.{source.name}"
            )
            collection.objects.link(duplicate)
            duplicate["get205_parcel_id"] = str(parcel["id"])
            duplicate["get205_source_architecture"] = True
            duplicate["get205_source_pack"] = "KitBash3D Neo Tokyo 2"
            duplicate["get205_source_collection"] = source_collection
            duplicate["get205_source_object"] = source.name
            duplicate["get205_source_region_id"] = source_region_id
            duplicate["get205_source_role"] = source_role
            duplicate["get205_fit_mode"] = "bounded-axis-fit-street-face-anchored"
            duplicate["get205_street_face"] = declaration["streetFace"]
            duplicate["get205_overflow_direction"] = declaration["overflowDirection"]
            duplicate["get205_reference_pixels_used"] = False
            legacy.assign_source_materials(duplicate, "off", material_cache, style)
            created.append(duplicate)
    for source in [*region_members, *support_members]:
        bpy.data.objects.remove(source, do_unlink=True)
    if not created:
        raise RuntimeError(f"Phase A parcel retained no real source geometry: {parcel['id']}")
    bpy.context.view_layer.update()
    placed_bounds = bounds_for(created)
    authored_operations = [
        "crop-to-named-source-region",
        "clear-parent-preserve-world-transform",
        "bounded-axis-fit-street-face-anchored",
        f"overflow-{declaration['overflowDirection']}",
        "inset-real-source-structural-support",
    ]
    vertex_count, triangle_count = mesh_complexity(created)
    fingerprint = mesh_sha256(created)
    evidence = {
        "id": str(parcel["id"]),
        "sourceCollection": declaration["sourceCollection"],
        "supportSourceCollection": support_declaration["sourceCollection"],
        "retainedSourceObjects": retained_source_objects,
        "retainedSourceMaterials": retained_source_materials,
        "sourceBounds": {
            "primary": bounds_json(source_bounds),
            "support": bounds_json(support_bounds),
        },
        "placedBounds": bounds_json(placed_bounds),
        "transform": {
            "primary": matrix_json(transform),
            "secondary": matrix_json(support_transform),
        },
        "vertexCount": vertex_count,
        "triangleCount": triangle_count,
        "meshSha256": fingerprint,
        "authoredOperations": authored_operations,
        "streetFace": declaration["streetFace"],
        "overflowDirection": declaration["overflowDirection"],
        "axisScale": [round(value, 9) for value in scales],
        "sourceObjectCount": len(created),
        "cameraVisibleProceduralEnvelope": False,
        "generatedReplacementFacade": False,
    }
    collection["get205_source_collection"] = declaration["sourceCollection"]
    collection["get205_retained_source_objects"] = json.dumps(retained_source_objects)
    collection["get205_retained_source_materials"] = json.dumps(retained_source_materials)
    collection["get205_source_bounds"] = json.dumps(evidence["sourceBounds"])
    collection["get205_placed_bounds"] = json.dumps(evidence["placedBounds"])
    collection["get205_transform"] = json.dumps(evidence["transform"])
    collection["get205_vertex_count"] = vertex_count
    collection["get205_triangle_count"] = triangle_count
    collection["get205_mesh_sha256"] = fingerprint
    collection["get205_authored_operations"] = json.dumps(authored_operations)
    return evidence


def sign_materials() -> dict[str, bpy.types.Material]:
    return {
        "steel": legacy.new_principled(
            "GET205 Phase A HIDZU steel frame",
            base_color=(0.018, 0.022, 0.027, 1.0),
            roughness=0.38,
            metallic=0.78,
            coat_weight=0.10,
        ),
        "box": legacy.new_principled(
            "GET205 Phase A HIDZU dark sign box",
            base_color=(0.006, 0.010, 0.014, 1.0),
            roughness=0.28,
            metallic=0.32,
            coat_weight=0.18,
        ),
        "return": legacy.new_principled(
            "GET205 Phase A HIDZU dark letter returns",
            base_color=(0.012, 0.017, 0.022, 1.0),
            roughness=0.30,
            metallic=0.42,
        ),
        "face": legacy.new_principled(
            "GET205 Phase A HIDZU cyan-white letter faces",
            base_color=(0.34, 0.48, 0.56, 1.0),
            roughness=0.22,
            emission_color=(0.48, 0.78, 0.92, 1.0),
            emission_strength=1.4,
            coat_weight=0.16,
        ),
    }


def tag_hidzu(obj: bpy.types.Object, component: str, location: str) -> bpy.types.Object:
    obj["get205_hidzu_dimensional"] = True
    obj["get205_hidzu_component"] = component
    obj["get205_hidzu_location"] = location
    obj["get205_banner_plane"] = False
    obj["get205_decal"] = False
    return obj


def add_hex_mark(
    name: str,
    center_x: float,
    facade_y: float,
    center_z: float,
    radius: float,
    collection: bpy.types.Collection,
    material: bpy.types.Material,
    location: str,
) -> list[bpy.types.Object]:
    points = [
        (
            center_x + math.cos(math.radians(30 + index * 60)) * radius,
            center_z + math.sin(math.radians(30 + index * 60)) * radius,
        )
        for index in range(6)
    ]
    created = []
    for index, (start_x, start_z) in enumerate(points):
        end_x, end_z = points[(index + 1) % 6]
        length = math.hypot(end_x - start_x, end_z - start_z)
        angle = math.atan2(end_z - start_z, end_x - start_x)
        edge = add_box(
            f"{name}.edge.{index}",
            ((start_x + end_x) / 2, facade_y, (start_z + end_z) / 2),
            (length + 0.02, 0.10, 0.10),
            collection,
            material,
            bevel=0.015,
        )
        edge.rotation_euler[1] = -angle
        created.append(tag_hidzu(edge, "hex-mark", location))
    return created


def add_glyph(
    name: str,
    body: str,
    location: tuple[float, float, float],
    size: float,
    extrusion: float,
    collection: bpy.types.Collection,
    material: bpy.types.Material,
    component: str,
    sign_location: str,
) -> bpy.types.Object:
    curve = bpy.data.curves.new(f"{name}.curve", type="FONT")
    curve.body = body
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.size = size
    curve.extrude = extrusion
    curve.bevel_depth = 0.012 if extrusion > 0.04 else 0.006
    if FONT_PATH.is_file():
        curve.font = bpy.data.fonts.load(str(FONT_PATH), check_existing=True)
    curve.materials.append(material)
    obj = bpy.data.objects.new(name, curve)
    obj.location = location
    obj.rotation_euler[0] = math.radians(90)
    # The accepted camera uses a negative X scale. A matching glyph-local flip
    # cancels that render mirror while leaving source architecture untouched.
    obj.scale.x = -1.0
    collection.objects.link(obj)
    tag_hidzu(obj, component, sign_location)
    obj["get205_required_glyph"] = body
    obj["get205_non_mirror_compensation"] = "negative-object-x-scale"
    return obj


def build_dimensional_hidzu(
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> dict[str, Any]:
    created: list[bpy.types.Object] = []
    center_x = 26.75 * UNIT_METERS
    facade_y = 15.2 * UNIT_METERS + 0.28
    center_z = 18.1
    box_width = 3.15
    box_height = 10.5
    box = add_box(
        "GET205.V6.HIDZU.TOWER.dark-sign-box",
        (center_x, facade_y, center_z),
        (box_width, 0.36, box_height),
        collection,
        materials["box"],
        bevel=0.06,
    )
    created.append(tag_hidzu(box, "dark-sign-box", "tower"))
    for side in (-1, 1):
        rail = add_box(
            f"GET205.V6.HIDZU.TOWER.steel-frame.{side}",
            (center_x + side * (box_width / 2 + 0.10), facade_y + 0.01, center_z),
            (0.12, 0.22, box_height + 0.28),
            collection,
            materials["steel"],
            bevel=0.02,
        )
        created.append(tag_hidzu(rail, "steel-frame", "tower"))
    for index, z in enumerate((center_z - box_height / 2 + 0.35, center_z + box_height / 2 - 0.35)):
        rail = add_box(
            f"GET205.V6.HIDZU.TOWER.steel-frame.cap.{index}",
            (center_x, facade_y + 0.01, z),
            (box_width + 0.30, 0.22, 0.12),
            collection,
            materials["steel"],
            bevel=0.02,
        )
        created.append(tag_hidzu(rail, "steel-frame", "tower"))
    for index, x in enumerate((center_x - 1.0, center_x + 1.0)):
        bracket = add_box(
            f"GET205.V6.HIDZU.TOWER.mounting-bracket.{index}",
            (x, facade_y - 0.28, center_z),
            (0.16, 0.70, 0.22),
            collection,
            materials["steel"],
            bevel=0.02,
        )
        created.append(tag_hidzu(bracket, "mounting-brackets", "tower"))
    created.extend(add_hex_mark(
        "GET205.V6.HIDZU.TOWER.hex",
        center_x,
        facade_y + 0.24,
        center_z + 4.10,
        0.58,
        collection,
        materials["face"],
        "tower",
    ))
    # Keep the mounted wordmark legible after the frozen isometric projection.
    # The earlier 1.02 m faces compressed the D bowl into a dash-like stroke at
    # gameplay scale even though the source glyph itself was correct.
    tower_glyph_size = 1.30
    letter_z = [center_z + 2.75, center_z + 1.35, center_z - 0.05, center_z - 1.45, center_z - 2.85]
    for letter, z in zip("HIDZU", letter_z, strict=True):
        created.append(add_glyph(
            f"GET205.V6.HIDZU.TOWER.{letter}.return",
            letter,
            (center_x, facade_y + 0.22, z),
            tower_glyph_size,
            0.12,
            collection,
            materials["return"],
            "dark-letter-returns",
            "tower",
        ))
        created.append(add_glyph(
            f"GET205.V6.HIDZU.TOWER.{letter}.face",
            letter,
            (center_x, facade_y + 0.37, z),
            tower_glyph_size,
            0.025,
            collection,
            materials["face"],
            "extruded-letters",
            "tower",
        ))

    gate_center_x = 23.0 * UNIT_METERS
    gate_y = 15.72 * UNIT_METERS
    gate_z = 4.35
    gate_box = add_box(
        "GET205.V6.HIDZU.GATE.gate-box-sign",
        (gate_center_x, gate_y, gate_z),
        (4.8, 0.30, 1.25),
        collection,
        materials["box"],
        bevel=0.05,
    )
    created.append(tag_hidzu(gate_box, "gate-box-sign", "gate"))
    created.extend(add_hex_mark(
        "GET205.V6.HIDZU.GATE.hex",
        gate_center_x - 1.65,
        gate_y + 0.20,
        gate_z,
        0.31,
        collection,
        materials["face"],
        "gate",
    ))
    created.append(add_glyph(
        "GET205.V6.HIDZU.GATE.wordmark.return",
        "HIDZU",
        (gate_center_x + 0.45, gate_y + 0.18, gate_z),
        0.54,
        0.10,
        collection,
        materials["return"],
        "dark-letter-returns",
        "gate",
    ))
    created.append(add_glyph(
        "GET205.V6.HIDZU.GATE.wordmark.face",
        "HIDZU",
        (gate_center_x + 0.45, gate_y + 0.32, gate_z),
        0.54,
        0.02,
        collection,
        materials["face"],
        "extruded-letters",
        "gate",
    ))
    for index, x in enumerate((24.92, 25.72)):
        plate = add_box(
            f"GET205.V6.HIDZU.UNIT-07.plate.{index}",
            (x * UNIT_METERS, 17.2 * UNIT_METERS + 0.12, 2.35),
            (1.05, 0.20, 0.72),
            collection,
            materials["box"],
            bevel=0.035,
        )
        created.append(tag_hidzu(plate, "unit-plates", "gate"))
        created.append(add_glyph(
            f"GET205.V6.HIDZU.UNIT-07.glyph.{index}",
            "07",
            (x * UNIT_METERS, 17.2 * UNIT_METERS + 0.27, 2.35),
            0.36,
            0.025,
            collection,
            materials["face"],
            "unit-plates",
            "gate",
        ))
    component_counts: dict[str, int] = {}
    for obj in created:
        component = str(obj["get205_hidzu_component"])
        component_counts[component] = component_counts.get(component, 0) + 1
    return {
        "identity": "HIDZU",
        "implementation": "mounted-dimensional-geometry",
        "componentCounts": component_counts,
        "objectNames": [obj.name for obj in created],
        "bannerPlanes": 0,
        "decals": 0,
        "glyphOrientation": "negative-object-x-scale-cancels-frozen-camera-x-mirror",
    }


def configure_phase_a_scene(scene: bpy.types.Scene, camera_manifest: dict[str, Any]) -> bpy.types.Object:
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = int(camera_manifest["width"])
    scene.render.resolution_y = int(camera_manifest["height"])
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        scene.view_settings.look = "Medium High Contrast"
    scene.view_settings.exposure = 1.0
    scene.world = bpy.data.worlds.new("GET205 Phase A neutral cool world")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.055, 0.064, 0.074, 1.0)
    background.inputs["Strength"].default_value = 0.72
    camera_data = bpy.data.cameras.new("GET205 V6 frozen camera data")
    camera = bpy.data.objects.new("GET205 V6 frozen camera", camera_data)
    scene.collection.objects.link(camera)
    set_camera(camera, camera_manifest)
    camera["get205_frozen"] = True
    scene.camera = camera
    sun_data = bpy.data.lights.new("GET205 Phase A neutral source-read sun", "SUN")
    sun_data.energy = 2.1
    sun_data.color = (0.70, 0.76, 0.84)
    sun_data.angle = math.radians(18)
    sun = bpy.data.objects.new(sun_data.name, sun_data)
    sun.rotation_euler = (math.radians(46), math.radians(-18), math.radians(132))
    scene.collection.objects.link(sun)
    fill_data = bpy.data.lights.new("GET205 Phase A source-detail fill", "AREA")
    fill_data.energy = 4200
    fill_data.shape = "DISK"
    fill_data.size = 90
    fill_data.color = (0.66, 0.72, 0.80)
    fill = bpy.data.objects.new(fill_data.name, fill_data)
    fill.location = (10 * UNIT_METERS, 30 * UNIT_METERS, 68)
    point_at(fill, Vector((21 * UNIT_METERS, 18 * UNIT_METERS, 5)))
    scene.collection.objects.link(fill)
    return camera


def purge_unused_datablocks() -> None:
    for _ in range(4):
        if bpy.data.orphans_purge(do_recursive=True) == 0:
            break


def retained_image_inventory(repo_root: Path, durable_root: Path) -> list[dict[str, Any]]:
    inventory = []
    missing = []
    durable_resolved = durable_root.resolve()
    for image in bpy.data.images:
        if image.source != "FILE" or image.packed_file is not None:
            continue
        path = Path(bpy.path.abspath(image.filepath, library=image.library)).expanduser()
        if not path.is_file():
            missing.append({"image": image.name, "path": str(path)})
            continue
        try:
            path.resolve().relative_to(durable_resolved)
        except ValueError:
            missing.append({"image": image.name, "path": str(path), "reason": "outside-durable-cache"})
            continue
        inventory.append({
            "image": image.name,
            "path": str(path.relative_to(repo_root)),
            "sha256": sha256_file(path),
            "bytes": path.stat().st_size,
        })
    if missing:
        raise RuntimeError("retained Phase A images are not durable:\n" + json.dumps(missing, indent=2))
    return inventory


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    if tuple(bpy.app.version) != EXPECTED_BLENDER_VERSION:
        raise RuntimeError(f"Expected Blender 5.0.1; found {bpy.app.version_string}")
    manifest_path = repo_root / PHASE_A_MANIFEST
    layout_path = repo_root / LAYOUT_MANIFEST
    manifest = read_json(manifest_path)
    layout = read_json(layout_path)
    immutable_before = verify_immutable_inputs(repo_root, manifest)
    source_path = repo_root / manifest["source"]["scene"]
    if Path(bpy.data.filepath).resolve() != source_path.resolve():
        raise RuntimeError(f"open the pinned source catalog before building: {source_path}")
    if sha256_file(source_path) != manifest["source"]["sha256"]:
        raise RuntimeError("Neo Tokyo 2 source catalog hash drifted")
    if sha256_file(layout_path) != manifest["authority"]["layoutManifest"]["sha256"]:
        raise RuntimeError("frozen v6 layout manifest hash drifted")
    if manifest["source"]["geometryMode"] != "real-source-assemblies-no-camera-visible-envelopes":
        raise RuntimeError("Phase A must use real source architecture without camera-visible envelopes")
    if any(manifest["gates"][key] for key in (
        "phaseBClutterAllowed", "phaseCPhotographicFinishAllowed", "blueHourHeroAllowed",
        "stateBakesAllowed", "cutoutsAllowed", "mobileProfileAllowed",
        "runtimeMutationAllowed", "publicationAllowed", "commitAuthorized",
    )):
        raise RuntimeError("downstream GET-205 work remains blocked by the Phase A gate")

    durable_root = repo_root / manifest["durability"]["durableTextureRoot"]
    if not durable_root.is_dir():
        raise RuntimeError(f"durable Neo Tokyo texture cache is missing: {durable_root}")
    sources = {entry["id"]: entry for entry in manifest["parcelSources"]}
    parcel_ids = {parcel["id"] for parcel in layout["parcels"]}
    if set(sources) != parcel_ids or len(sources) != 27:
        raise RuntimeError("Phase A source mapping must cover all 27 frozen parcels")
    raw_groups = group_buildings([obj for obj in bpy.data.objects if obj.type == "MESH"])
    donor_path = repo_root / manifest["source"]["immutableInputs"]["get204Donor"]["path"]
    donor_collections = append_donor_collections(
        donor_path,
        [entry["donorCollection"] for entry in manifest["parcelSources"]],
    )
    texture_evidence = legacy.relink_source_textures(repo_root)

    scene = bpy.data.scenes.new("GET205_REFERENCE_NATIVE_V6_SOURCE_HERO_PHASE_A")
    bpy.context.window.scene = scene
    camera = configure_phase_a_scene(scene, manifest["camera"])
    architecture = bpy.data.collections.new("GET205_V6_SOURCE_ARCHITECTURE")
    scene.collection.children.link(architecture)
    architecture["get205_geometry_mode"] = manifest["source"]["geometryMode"]
    ground = legacy.create_collection("GET205_V6_PHASE_A_GROUND")
    fixtures = legacy.create_collection("GET205_V6_PHASE_A_FIXTURES")
    presence = legacy.create_collection("GET205_V6_PHASE_A_PRESENCE")
    overlay = legacy.create_collection("GET205_V6_PHASE_A_ROUTE_OVERLAY")
    identity = legacy.create_collection("GET205_V6_DIMENSIONAL_IDENTITY")
    materials = legacy.create_look_materials()
    build_ground(layout, ground, overlay, materials)
    overlay.hide_render = True

    material_cache: dict[str, bpy.types.Material] = {}
    provenance = [
        build_registered_donor_parcel(
            parcel,
            sources[parcel["id"]],
            manifest["assembly"]["sourceSupportDonor"],
            raw_groups,
            donor_collections,
            architecture,
            material_cache,
            float(manifest["assembly"]["maximumSourceReliefMeters"]),
        )
        for parcel in layout["parcels"]
    ]
    fixture_by_id = {fixture["id"]: fixture for fixture in layout["fixtures"]}
    build_transit_shelter(fixture_by_id["fixture.transit-shelter"], fixtures, materials)
    build_cafe_terrace(fixture_by_id["fixture.cafe-terrace"], fixtures, materials)
    for fixture_id in (
        "fixture.terminal.outbound-transit",
        "fixture.terminal.cache-locker",
        "fixture.terminal.camera-loop",
    ):
        build_terminal(fixture_by_id[fixture_id], fixtures, materials)
    build_gate(layout, fixtures, materials)
    build_presence(layout, presence, materials)
    hidzu = build_dimensional_hidzu(identity, sign_materials())

    legacy.remove_source_catalog_datablocks(scene)
    purge_unused_datablocks()
    bpy.context.view_layer.update()
    retained_images = retained_image_inventory(repo_root, durable_root)
    if len(retained_images) < 20:
        raise RuntimeError(f"Phase A retained only {len(retained_images)} durable source images")
    immutable_after = verify_immutable_inputs(repo_root, manifest)
    if immutable_before != immutable_after:
        raise RuntimeError("immutable inputs changed during Phase A build")

    required_fields = manifest["acceptance"]["provenance"]["requiredPerParcelFields"]
    for parcel in provenance:
        missing_fields = [field for field in required_fields if field not in parcel]
        if missing_fields:
            raise RuntimeError(f"provenance fields missing for {parcel['id']}: {missing_fields}")
    scene["get205_ticket"] = "GET-205"
    scene["get205_stage"] = manifest["stage"]
    scene["get205_layout_manifest_sha256"] = manifest["authority"]["layoutManifest"]["sha256"]
    scene["get205_source_geometry_mode"] = manifest["source"]["geometryMode"]
    scene["get205_camera_frozen"] = True
    scene["get205_parcel_count"] = len(provenance)
    scene["get205_provenance_sha256"] = hashlib.sha256(
        json.dumps(provenance, sort_keys=True).encode()
    ).hexdigest()
    scene["get205_hidzu_dimensional"] = True
    scene["get205_missing_external_images_before_save"] = 0

    output_root = repo_root / manifest["outputs"]["root"]
    output_root.mkdir(parents=True, exist_ok=True)
    provenance_report = {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-source-hero-phase-a-provenance",
        "ticket": "GET-205",
        "stage": manifest["stage"],
        "geometryMode": manifest["source"]["geometryMode"],
        "sourcePack": manifest["source"]["pack"],
        "referencePixelsUsedInProduction": False,
        "immutableInputsBefore": immutable_before,
        "immutableInputsAfter": immutable_after,
        "sourceCatalog": {
            "path": manifest["source"]["scene"],
            "sha256": manifest["source"]["sha256"],
        },
        "registeredDonor": {
            "path": manifest["source"]["immutableInputs"]["get204Donor"]["path"],
            "sha256": manifest["source"]["immutableInputs"]["get204Donor"]["sha256"],
            "collectionCount": len(donor_collections),
        },
        "durableTextureRoot": manifest["durability"]["durableTextureRoot"],
        "durableTextureCount": len(retained_images),
        "relinkedTextureCount": len(texture_evidence),
        "cameraVisibleProceduralEnvelopeCount": 0,
        "generatedReplacementFacadeCount": 0,
        "parcelCount": len(provenance),
        "parcels": provenance,
        "hidzu": hidzu,
    }
    provenance_path = output_root / manifest["outputs"]["provenanceReport"]
    provenance_path.write_text(json.dumps(provenance_report, indent=2) + "\n", encoding="utf-8")
    scene_path = output_root / manifest["outputs"]["scene"]
    bpy.ops.wm.save_as_mainfile(filepath=str(scene_path), compress=True)
    if verify_immutable_inputs(repo_root, manifest) != immutable_before:
        raise RuntimeError("immutable inputs changed during Phase A build")
    print(
        f"GET-205 Phase A source scene built: {len(provenance)} real-source parcels, "
        f"{sum(item['triangleCount'] for item in provenance)} triangles -> {scene_path}"
    )


if __name__ == "__main__":
    main()
