#!/usr/bin/env python3
"""Build the GET-205 v6 reference-native neutral greybox.

The scene is deliberately limited to clean parcel envelopes, route geometry,
mission fixtures, and authored placeholder presence. It contains no licensed
production geometry, facade pass, look development, baked people, or runtime
mutation.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy
from mathutils import Vector


MANIFEST_RELATIVE_PATH = Path("art/blender/get205/manifests/reference-native-v6.json")
UNIT_METERS = 3.0
FLOOR_HEIGHT_METERS = 3.0
GROUND_Z = 0.0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build GET-205 v6 neutral reference-native greybox")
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


def create_collection(name: str) -> bpy.types.Collection:
    result = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(result)
    return result


def create_material(
    name: str,
    color: tuple[float, float, float, float],
    roughness: float = 0.72,
    metallic: float = 0.0,
) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.diffuse_color = color
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF") if material.node_tree else None
    if shader:
        shader.inputs["Base Color"].default_value = color
        shader.inputs["Roughness"].default_value = roughness
        shader.inputs["Metallic"].default_value = metallic
    return material


def move_to_collection(obj: bpy.types.Object, collection: bpy.types.Collection) -> None:
    for current in list(obj.users_collection):
        current.objects.unlink(obj)
    collection.objects.link(obj)


def add_box(
    name: str,
    location: tuple[float, float, float],
    dimensions: tuple[float, float, float],
    collection: bpy.types.Collection,
    material: bpy.types.Material,
    rotation_z: float = 0.0,
    bevel: float = 0.0,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(size=1, location=location, rotation=(0.0, 0.0, rotation_z))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    if bevel > 0:
        modifier = obj.modifiers.new("Greybox edge", "BEVEL")
        modifier.width = bevel
        modifier.segments = 2
    move_to_collection(obj, collection)
    return obj


def add_cylinder(
    name: str,
    location: tuple[float, float, float],
    radius: float,
    depth: float,
    collection: bpy.types.Collection,
    material: bpy.types.Material,
    vertices: int = 20,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices,
        radius=radius,
        depth=depth,
        location=location,
        rotation=rotation,
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    move_to_collection(obj, collection)
    return obj


def add_sphere(
    name: str,
    location: tuple[float, float, float],
    radius: float,
    collection: bpy.types.Collection,
    material: bpy.types.Material,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=radius, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    move_to_collection(obj, collection)
    return obj


def tag(obj: bpy.types.Object, **values: Any) -> bpy.types.Object:
    for key, value in values.items():
        obj[key] = value
    return obj


def tag_legibility(obj: bpy.types.Object, category: str) -> bpy.types.Object:
    obj["get205_legibility_category"] = category
    return obj


def bounds_box(
    name: str,
    bounds: dict[str, float],
    z_base: float,
    height: float,
    collection: bpy.types.Collection,
    material: bpy.types.Material,
    inset_layout: float = 0.0,
    bevel: float = 0.0,
) -> bpy.types.Object:
    left = (float(bounds["left"]) + inset_layout) * UNIT_METERS
    right = (float(bounds["right"]) - inset_layout) * UNIT_METERS
    top = (float(bounds["top"]) + inset_layout) * UNIT_METERS
    bottom = (float(bounds["bottom"]) - inset_layout) * UNIT_METERS
    return add_box(
        name,
        ((left + right) / 2, (top + bottom) / 2, z_base + height / 2),
        (right - left, bottom - top, height),
        collection,
        material,
        bevel=bevel,
    )


def tag_parcel(obj: bpy.types.Object, parcel_id: str) -> bpy.types.Object:
    return tag(obj, get205_parcel_id=parcel_id, get205_density_contribution=True)


def parcel_palette(index: int, landmark: bool) -> tuple[float, float, float, float]:
    if landmark:
        return (0.34, 0.43, 0.50, 1.0)
    palette = [
        (0.28, 0.33, 0.38, 1.0),
        (0.32, 0.36, 0.41, 1.0),
        (0.25, 0.31, 0.36, 1.0),
        (0.35, 0.38, 0.42, 1.0),
        (0.29, 0.36, 0.39, 1.0),
    ]
    return palette[index % len(palette)]


def build_parcel(
    parcel: dict[str, Any],
    index: int,
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
    foreground_roof_ids: set[str],
) -> None:
    parcel_id = str(parcel["id"])
    floors = int(parcel["floors"])
    bounds = parcel["bounds"]
    material = create_material(
        f"GET205 V6 parcel {index:02d}",
        parcel_palette(index, parcel_id == "hidzu.landmark"),
    )
    materials[parcel_id] = material
    inset = 0.055

    if parcel_id == "hidzu.landmark":
        podium_height = 2.4 * FLOOR_HEIGHT_METERS
        tag_parcel(
            bounds_box(
                "GET205.V6.PARCEL.hidzu.landmark.podium",
                bounds,
                GROUND_Z + 0.12,
                podium_height,
                collection,
                material,
                inset_layout=inset,
                bevel=0.12,
            ),
            parcel_id,
        )
        shaft_bounds = {
            "left": bounds["left"] + 0.18,
            "top": bounds["top"] + 0.45,
            "right": bounds["right"] - 0.18,
            "bottom": bounds["bottom"] - 0.65,
        }
        shaft_height = 8 * FLOOR_HEIGHT_METERS - podium_height
        tag_parcel(
            bounds_box(
                "GET205.V6.PARCEL.hidzu.landmark.shaft",
                shaft_bounds,
                GROUND_Z + 0.12 + podium_height,
                shaft_height,
                collection,
                material,
                bevel=0.16,
            ),
            parcel_id,
        )
        crown_bounds = {
            "left": bounds["left"] + 0.48,
            "top": bounds["top"] + 0.75,
            "right": bounds["right"] - 0.48,
            "bottom": bounds["bottom"] - 1.0,
        }
        tag_parcel(
            bounds_box(
                "GET205.V6.PARCEL.hidzu.landmark.crown",
                crown_bounds,
                GROUND_Z + 0.12 + 8 * FLOOR_HEIGHT_METERS,
                2 * FLOOR_HEIGHT_METERS,
                collection,
                materials["landmark_accent"],
                bevel=0.18,
            ),
            parcel_id,
        )
        cap = bounds_box(
            "GET205.V6.PARCEL.hidzu.landmark.stepped-cap",
            {
                "left": crown_bounds["left"] + 0.24,
                "top": crown_bounds["top"] + 0.24,
                "right": crown_bounds["right"] - 0.24,
                "bottom": crown_bounds["bottom"] - 0.24,
            },
            GROUND_Z + 0.12 + 10 * FLOOR_HEIGHT_METERS,
            0.55,
            collection,
            materials["landmark_accent"],
            bevel=0.12,
        )
        tag_parcel(cap, parcel_id)
        panel_x = ((bounds["left"] + bounds["right"]) / 2) * UNIT_METERS
        panel_y = (bounds["bottom"] - inset) * UNIT_METERS + 0.08
        panel = add_box(
            "GET205.V6.PARCEL.hidzu.landmark.identity-panel",
            (panel_x, panel_y, 16.0),
            (5.4, 0.16, 10.0),
            collection,
            materials["landmark_panel"],
            bevel=0.04,
        )
        tag_parcel(panel, parcel_id)
        return

    total_height = floors * FLOOR_HEIGHT_METERS
    step_top = floors >= 4 and index % 2 == 1
    body_height = total_height - FLOOR_HEIGHT_METERS if step_top else total_height
    body = bounds_box(
        f"GET205.V6.PARCEL.{parcel_id}.body",
        bounds,
        GROUND_Z + 0.12,
        body_height,
        collection,
        material,
        inset_layout=inset,
        bevel=0.09,
    )
    tag_parcel(body, parcel_id)
    if step_top:
        upper = bounds_box(
            f"GET205.V6.PARCEL.{parcel_id}.upper-step",
            bounds,
            GROUND_Z + 0.12 + body_height,
            FLOOR_HEIGHT_METERS,
            collection,
            material,
            inset_layout=inset + 0.14,
            bevel=0.08,
        )
        tag_parcel(upper, parcel_id)
    roof = bounds_box(
        f"GET205.V6.PARCEL.{parcel_id}.roof-cap",
        bounds,
        GROUND_Z + 0.12 + total_height,
        0.28,
        collection,
        materials["roof"],
        inset_layout=inset + (0.14 if step_top else 0.0),
        bevel=0.05,
    )
    tag_parcel(roof, parcel_id)
    if parcel_id in foreground_roof_ids:
        tag_legibility(roof, "foregroundRoofs")
        roof["get205_foreground_roof_id"] = parcel_id


def build_ground(
    manifest: dict[str, Any],
    collection: bpy.types.Collection,
    overlay: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    district = manifest["coordinateSystem"]["bounds"]
    bounds_box("GET205.V6.GROUND.foundation", district, -0.24, 0.24, collection, materials["foundation"])

    # Clean, non-overlapping road cores make the three-arm junction readable.
    road_rectangles = [
        ("life", {"left": 4, "top": 20.95, "right": 21.5, "bottom": 23.05}),
        ("hidzu", {"left": 21.95, "top": 5.5, "right": 24.05, "bottom": 20.5}),
        ("approach", {"left": 21.95, "top": 23.5, "right": 24.05, "bottom": 30}),
        ("junction", {"left": 21.5, "top": 20.5, "right": 24.5, "bottom": 23.5}),
    ]
    for name, bounds in road_rectangles:
        bounds_box(f"GET205.V6.GROUND.road.{name}", bounds, 0.0, 0.08, collection, materials["road"])

    for surface in manifest["walkableSurfaces"]:
        if surface["id"] in {
            "route.service-alley", "route.sneak-seam-a", "route.sneak-seam-b",
            "route.sneak-seam-c", "route.service-return",
        }:
            bounds_box(
                f"GET205.V6.GROUND.{surface['id']}",
                surface["bounds"],
                0.0,
                0.06,
                collection,
                materials["shadow_route"],
            )
        if surface["id"] in {"route.safehouse-lane", "space.safehouse-court"}:
            bounds_box(
                f"GET205.V6.GROUND.{surface['id']}",
                surface["bounds"],
                0.0,
                0.07,
                collection,
                materials["sidewalk"],
            )

    # Sidewalk ribbons retain a tight 2.1u carriageway inside the 3.0u street band.
    sidewalk_rectangles = [
        {"left": 4, "top": 20.5, "right": 21.5, "bottom": 20.95},
        {"left": 4, "top": 23.05, "right": 21.5, "bottom": 23.5},
        {"left": 21.5, "top": 5.5, "right": 21.95, "bottom": 20.5},
        {"left": 24.05, "top": 5.5, "right": 24.5, "bottom": 15.35},
        {"left": 21.5, "top": 23.5, "right": 21.95, "bottom": 30},
        {"left": 24.05, "top": 23.5, "right": 24.5, "bottom": 30},
    ]
    for index, bounds in enumerate(sidewalk_rectangles):
        bounds_box(
            f"GET205.V6.GROUND.sidewalk.{index:02d}",
            bounds,
            0.06,
            0.09,
            collection,
            materials["sidewalk"],
        )

    # Gate crosswalk: neutral value contrast, not a lighting or facade treatment.
    for index in range(5):
        y = (16.15 + index * 0.23) * UNIT_METERS
        add_box(
            f"GET205.V6.GROUND.gate-crosswalk.{index:02d}",
            (23 * UNIT_METERS, y, 0.11),
            (2.35 * UNIT_METERS, 0.10 * UNIT_METERS, 0.025),
            collection,
            materials["marking"],
        )

    route_colors = {
        "route.life-street": materials["overlay_public"],
        "route.approach-street": materials["overlay_public"],
        "route.hidzu-public": materials["overlay_public"],
        "route.hidzu-private": materials["overlay_private"],
    }
    for surface in manifest["walkableSurfaces"]:
        material = route_colors.get(surface["id"], materials["overlay_sneak"])
        obj = bounds_box(
            f"GET205.V6.OVERLAY.{surface['id']}",
            surface["bounds"],
            0.18,
            0.035,
            overlay,
            material,
            inset_layout=0.04,
        )
        obj["get205_route_id"] = surface["id"]
        if surface["id"] == "route.sneak-seam-a":
            tag_legibility(obj, "sneakMouth")


def build_terminal(
    fixture: dict[str, Any],
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    fixture_id = str(fixture["id"])
    centre = fixture["centre"]
    dims = fixture["dimensions"]
    rotation = math.radians(-45)
    body = add_box(
        f"GET205.V6.FIXTURE.{fixture_id}.body",
        (centre["x"] * UNIT_METERS, centre["y"] * UNIT_METERS, dims["height"] * UNIT_METERS / 2),
        (dims["width"] * UNIT_METERS, dims["depth"] * UNIT_METERS, dims["height"] * UNIT_METERS),
        collection,
        materials["fixture"],
        rotation_z=rotation,
        bevel=0.08,
    )
    tag_legibility(tag(body, get205_fixture_id=fixture_id), "terminals")
    normal = Vector((math.sqrt(0.5), math.sqrt(0.5), 0.0))
    screen_centre = Vector((centre["x"] * UNIT_METERS, centre["y"] * UNIT_METERS, 1.03 * UNIT_METERS))
    screen_centre += normal * (dims["depth"] * UNIT_METERS / 2 + 0.035)
    screen = add_box(
        f"GET205.V6.FIXTURE.{fixture_id}.screen",
        tuple(screen_centre),
        (0.72 * dims["width"] * UNIT_METERS, 0.07, 0.52 * UNIT_METERS),
        collection,
        materials["screen"],
        rotation_z=rotation,
        bevel=0.03,
    )
    tag_legibility(tag(screen, get205_fixture_id=fixture_id), "terminals")


def build_transit_shelter(
    fixture: dict[str, Any],
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    fixture_id = "fixture.transit-shelter"
    bounds = fixture["bounds"]
    left, right = bounds["left"] * UNIT_METERS, bounds["right"] * UNIT_METERS
    # The shelter opens toward the camera on the south edge of the apron; its
    # back panel sits at y=24.35 so the approved south parcel wall does not hide it.
    back_y = (bounds["bottom"] - 0.05) * UNIT_METERS
    roof_z = 3.35
    for index, x in enumerate((left + 0.12, right - 0.12)):
        post = add_box(
            f"GET205.V6.FIXTURE.transit.post.{index}",
            (x, back_y, roof_z / 2),
            (0.12, 0.12, roof_z),
            collection,
            materials["fixture"],
        )
        tag(post, get205_fixture_id=fixture_id)
    roof = add_box(
        "GET205.V6.FIXTURE.transit.roof",
        ((left + right) / 2, (bounds["bottom"] - 0.43) * UNIT_METERS, roof_z),
        ((right - left), 0.86 * UNIT_METERS, 0.16),
        collection,
        materials["fixture_light"],
        bevel=0.05,
    )
    tag(roof, get205_fixture_id=fixture_id)
    back = add_box(
        "GET205.V6.FIXTURE.transit.back-panel",
        ((left + right) / 2, back_y, 1.25),
        ((right - left) - 0.35, 0.10, 2.2),
        collection,
        materials["fixture_dark"],
    )
    tag(back, get205_fixture_id=fixture_id)
    bench = add_box(
        "GET205.V6.FIXTURE.transit.bench",
        ((14.65 + 15.85) / 2 * UNIT_METERS, 23.88 * UNIT_METERS, 0.62),
        (1.55 * UNIT_METERS, 0.42, 0.16),
        collection,
        materials["fixture_light"],
        bevel=0.04,
    )
    tag(bench, get205_fixture_id=fixture_id)
    timetable = add_box(
        "GET205.V6.FIXTURE.transit.timetable-screen",
        (16.63 * UNIT_METERS, 24.02 * UNIT_METERS, 1.62),
        (0.10, 0.72, 2.05),
        collection,
        materials["screen"],
        bevel=0.03,
    )
    tag(timetable, get205_fixture_id=fixture_id)


def build_cafe_terrace(
    fixture: dict[str, Any],
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    fixture_id = "fixture.cafe-terrace"
    bounds = fixture["bounds"]
    awning = bounds_box(
        "GET205.V6.FIXTURE.cafe.awning",
        {"left": bounds["left"], "top": bounds["top"], "right": bounds["right"], "bottom": 21.08},
        3.10,
        0.30,
        collection,
        materials["fixture_light"],
        bevel=0.04,
    )
    tag(awning, get205_fixture_id=fixture_id)
    for index, x in enumerate((8.1, 9.0)):
        table = add_cylinder(
            f"GET205.V6.FIXTURE.cafe.table.{index}",
            (x * UNIT_METERS, 21.12 * UNIT_METERS, 0.72),
            0.38,
            0.10,
            collection,
            materials["fixture_light"],
        )
        tag(table, get205_fixture_id=fixture_id)
        stem = add_cylinder(
            f"GET205.V6.FIXTURE.cafe.table-stem.{index}",
            (x * UNIT_METERS, 21.12 * UNIT_METERS, 0.36),
            0.07,
            0.68,
            collection,
            materials["fixture_dark"],
        )
        tag(stem, get205_fixture_id=fixture_id)


def build_gate(
    manifest: dict[str, Any],
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    # Literal identifiers are retained for contract inspection.
    guard_booth_id = "gate.guard-booth"
    public_gate_id = "gate.hidzu.public"
    booth_bounds = manifest["gate"]["guardBooth"]["bounds"]
    booth = bounds_box(
        "GET205.V6.GATE.booth",
        booth_bounds,
        0.10,
        2.65,
        collection,
        materials["fixture_dark"],
        inset_layout=0.06,
        bevel=0.08,
    )
    tag(booth, get205_fixture_id=guard_booth_id)
    booth_roof = bounds_box(
        "GET205.V6.GATE.booth-roof",
        booth_bounds,
        2.75,
        0.20,
        collection,
        materials["fixture_light"],
        inset_layout=0.01,
        bevel=0.04,
    )
    tag(booth_roof, get205_fixture_id=guard_booth_id)
    for index, (x, y, dx, dy) in enumerate([
        (25.45, booth_bounds["bottom"] + 0.01, 2.3, 0.08),
        (booth_bounds["right"] + 0.01, 16.22, 0.08, 2.0),
    ]):
        window = add_box(
            f"GET205.V6.GATE.booth-window.{index}",
            (x * UNIT_METERS, y * UNIT_METERS, 1.55),
            (dx, dy, 1.15),
            collection,
            materials["screen_muted"],
        )
        tag(window, get205_fixture_id=guard_booth_id)

    barrier = manifest["gate"]["barrier"]["segment"]
    x_from = barrier["from"]["x"] * UNIT_METERS
    x_to = barrier["to"]["x"] * UNIT_METERS
    y = barrier["from"]["y"] * UNIT_METERS
    for index, x in enumerate((x_from, x_to)):
        post = add_box(
            f"GET205.V6.GATE.barrier-post.{index}",
            (x, y, 0.72),
            (0.28, 0.28, 1.44),
            collection,
            materials["warning_dark"],
            bevel=0.04,
        )
        tag(post, get205_fixture_id=public_gate_id)
    segment_count = 8
    segment_width = (x_to - x_from) / segment_count
    for index in range(segment_count):
        arm = add_box(
            f"GET205.V6.GATE.barrier-arm.{index}",
            (x_from + (index + 0.5) * segment_width, y, 1.14),
            (segment_width + 0.01, 0.18, 0.18),
            collection,
            materials["warning"] if index % 2 == 0 else materials["fixture_light"],
            bevel=0.025,
        )
        tag_legibility(tag(arm, get205_fixture_id=public_gate_id), "barrier")

    for fence_index, fence in enumerate(manifest["gate"]["frontageFence"]):
        x1, x2 = fence["from"]["x"] * UNIT_METERS, fence["to"]["x"] * UNIT_METERS
        fy = fence["from"]["y"] * UNIT_METERS
        rail = add_box(
            f"GET205.V6.GATE.fence-rail.{fence_index}",
            ((x1 + x2) / 2, fy, 0.92),
            (abs(x2 - x1), 0.12, 0.10),
            collection,
            materials["warning_dark"],
        )
        tag(rail, get205_fixture_id=public_gate_id)
        for post_index, x in enumerate((x1, x2)):
            post = add_box(
                f"GET205.V6.GATE.fence-post.{fence_index}.{post_index}",
                (x, fy, 0.9),
                (0.12, 0.12, 1.8),
                collection,
                materials["warning_dark"],
            )
            tag(post, get205_fixture_id=public_gate_id)

    for beacon in manifest["gate"]["beacons"]:
        point = beacon["point"]
        stem = add_cylinder(
            f"GET205.V6.GATE.{beacon['id']}.stem",
            (point["x"] * UNIT_METERS, point["y"] * UNIT_METERS, 0.72),
            0.10,
            1.44,
            collection,
            materials["warning_dark"],
        )
        tag(stem, get205_fixture_id=public_gate_id)
        light = add_sphere(
            f"GET205.V6.GATE.{beacon['id']}.light",
            (point["x"] * UNIT_METERS, point["y"] * UNIT_METERS, 1.53),
            0.17,
            collection,
            materials["warning"],
        )
        tag_legibility(tag(light, get205_fixture_id=public_gate_id), "barrier")


def build_human(
    slot: dict[str, Any],
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    presence_id = str(slot["id"])
    x, y = slot["point"]["x"] * UNIT_METERS, slot["point"]["y"] * UNIT_METERS
    seated = slot["mode"] == "seated"
    if presence_id.startswith("presence.cafe"):
        category = "cafePresence"
    elif presence_id.startswith("presence.transit"):
        category = "transitPresence"
    else:
        category = "guardPresence"
    if seated:
        seat = add_box(
            f"GET205.V6.PRESENCE.{presence_id}.chair",
            (x, y + 0.12, 0.46),
            (0.48, 0.48, 0.08),
            collection,
            materials["fixture_dark"],
        )
        tag(seat, get205_presence_id=presence_id)
        torso_z, torso_depth, head_z = 1.05, 0.78, 1.58
        leg_z = 0.43
        legs = add_box(
            f"GET205.V6.PRESENCE.{presence_id}.legs",
            (x, y - 0.10, leg_z),
            (0.40, 0.38, 0.70),
            collection,
            materials["presence"],
            bevel=0.08,
        )
        tag_legibility(tag(legs, get205_presence_id=presence_id), category)
    else:
        torso_z, torso_depth, head_z = 1.02, 1.05, 1.72
        legs = add_box(
            f"GET205.V6.PRESENCE.{presence_id}.legs",
            (x, y, 0.42),
            (0.36, 0.32, 0.84),
            collection,
            materials["presence"],
            bevel=0.07,
        )
        tag_legibility(tag(legs, get205_presence_id=presence_id), category)
    # Greybox people use source-scale human markers but slightly broader
    # silhouettes so seated/standing roles survive the 1440x900 gate frame.
    marker_scale = 1.18
    torso = add_cylinder(
        f"GET205.V6.PRESENCE.{presence_id}.torso",
        (x, y, torso_z),
        0.25 * marker_scale,
        torso_depth * marker_scale,
        collection,
        materials["presence"],
        vertices=12,
    )
    tag_legibility(tag(torso, get205_presence_id=presence_id), category)
    head = add_sphere(
        f"GET205.V6.PRESENCE.{presence_id}.head",
        (x, y, head_z),
        0.22 * marker_scale,
        collection,
        materials["presence_light"],
    )
    tag_legibility(tag(head, get205_presence_id=presence_id), category)


def build_drone(
    slot: dict[str, Any],
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    presence_id = "presence.needle.launch"
    x, y = slot["point"]["x"] * UNIT_METERS, slot["point"]["y"] * UNIT_METERS
    z = 4.8
    body = add_cylinder(
        "GET205.V6.PRESENCE.presence.needle.launch.body",
        (x, y, z),
        0.82,
        0.30,
        collection,
        materials["drone"],
        vertices=20,
    )
    tag_legibility(tag(body, get205_presence_id=presence_id), "drone")
    for index, angle in enumerate((0.0, math.pi / 2)):
        arm = add_box(
            f"GET205.V6.PRESENCE.presence.needle.launch.arm.{index}",
            (x, y, z),
            (2.65, 0.18, 0.18),
            collection,
            materials["drone"],
            rotation_z=angle,
        )
        tag_legibility(tag(arm, get205_presence_id=presence_id), "drone")
    eye = add_sphere(
        "GET205.V6.PRESENCE.presence.needle.launch.eye",
        (x + 0.33, y + 0.33, z - 0.12),
        0.12,
        collection,
        materials["warning"],
    )
    tag_legibility(tag(eye, get205_presence_id=presence_id), "drone")


def build_presence(
    manifest: dict[str, Any],
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    for slot in manifest["runtimePresence"]:
        if slot["id"] == "presence.needle.launch":
            build_drone(slot, collection, materials)
        else:
            build_human(slot, collection, materials)


def build_proof_player(
    manifest: dict[str, Any],
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    proof = next(anchor for anchor in manifest["anchors"] if anchor["id"] == "proof.hero.approach")
    slot = {"id": "proof.player", "point": proof["point"], "mode": "standing"}
    before = set(collection.objects)
    build_human(slot, collection, materials)
    for obj in set(collection.objects) - before:
        obj["get205_proof_player"] = True
        obj["get205_presence_id"] = "proof.player"


def build_route_markers(
    manifest: dict[str, Any],
    overlay: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    for anchor in manifest["anchors"]:
        material = materials["overlay_anchor"]
        if anchor["id"].startswith("terminal."):
            material = materials["screen"]
        elif anchor["id"].startswith("hide."):
            material = materials["overlay_sneak"]
        marker = add_cylinder(
            f"GET205.V6.OVERLAY.anchor.{anchor['id']}",
            (anchor["point"]["x"] * UNIT_METERS, anchor["point"]["y"] * UNIT_METERS, 0.27),
            0.18,
            0.05,
            overlay,
            material,
            vertices=20,
        )
        marker["get205_anchor_id"] = anchor["id"]


def build_perimeter_backdrop(
    manifest: dict[str, Any],
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    """Add unreachable frame-edge mass explicitly allowed by the v6 contract."""

    for index, mass in enumerate(manifest["perimeterBackdrop"]):
        identity = mass["id"]
        bounds = mass["bounds"]
        floors = mass["floors"]
        material = create_material(
            f"GET205 V6 backdrop {index:02d}",
            (0.16 + (index % 3) * 0.018, 0.19 + (index % 2) * 0.018, 0.22, 1.0),
            0.88,
        )
        body = bounds_box(
            f"GET205.V6.BACKDROP.{identity}",
            bounds,
            0.0,
            floors * FLOOR_HEIGHT_METERS,
            collection,
            material,
            inset_layout=0.08,
            bevel=0.08,
        )
        tag(body, get205_backdrop_id=identity, get205_unreachable=True, get205_density_contribution=False)
        roof = bounds_box(
            f"GET205.V6.BACKDROP.{identity}.roof",
            bounds,
            floors * FLOOR_HEIGHT_METERS,
            0.24,
            collection,
            materials["roof"],
            inset_layout=0.08,
            bevel=0.04,
        )
        tag(roof, get205_backdrop_id=identity, get205_unreachable=True, get205_density_contribution=False)


def add_answer_label(
    body: str,
    point: tuple[float, float, float],
    collection: bpy.types.Collection,
    material: bpy.types.Material,
) -> None:
    curve = bpy.data.curves.new(f"GET205.V6.KEY.{body}.curve", "FONT")
    curve.body = body
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.size = 1.15
    curve.extrude = 0.035
    curve.materials.append(material)
    obj = bpy.data.objects.new(f"GET205.V6.KEY.{body}", curve)
    obj.location = point
    obj["get205_answer_key_label"] = True
    collection.objects.link(obj)


def build_answer_key(
    manifest: dict[str, Any],
    collection: bpy.types.Collection,
    materials: dict[str, bpy.types.Material],
) -> None:
    labels = [
        ("DESTINATION", (26.25, 11.1, 11.3), materials["key_destination"]),
        ("OBSTACLE", (23.0, 15.8, 2.4), materials["key_obstacle"]),
        ("BLEND", (15.5, 23.9, 2.6), materials["key_blend"]),
        ("HACK", (25.2, 18.0, 3.1), materials["key_hack"]),
        ("SNEAK", (27.8, 20.2, 2.1), materials["key_sneak"]),
    ]
    for body, point, material in labels:
        add_answer_label(
            body,
            (point[0] * UNIT_METERS, point[1] * UNIT_METERS, point[2] * UNIT_METERS),
            collection,
            material,
        )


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


def set_camera(camera: bpy.types.Object, report: dict[str, Any]) -> None:
    elevation = math.radians(float(report["elevationDegrees"]))
    target_layout = report["targetLayout"]
    target = Vector((
        target_layout["x"] * UNIT_METERS,
        target_layout["y"] * UNIT_METERS,
        target_layout["z"] * UNIT_METERS,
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
    aspect = 1440 / 900
    # Blender's landscape ortho_scale is the horizontal span; the solver
    # reports the vertical span used by normalized composition coordinates.
    camera.data.ortho_scale = float(report["orthographicScale"]) * aspect * UNIT_METERS
    camera.data.lens = 50


def configure_scene(camera_report: dict[str, Any], materials: dict[str, bpy.types.Material]) -> bpy.types.Object:
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False
    scene.render.use_file_extension = True
    scene.render.image_settings.color_depth = "8"
    set_contrast_look(scene, "Medium High Contrast")
    scene.view_settings.exposure = 0.65
    scene.view_settings.gamma = 1.0

    world = bpy.data.worlds.new("GET205 V6 neutral world") if not scene.world else scene.world
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background") if world.node_tree else None
    if background:
        background.inputs["Color"].default_value = (0.035, 0.045, 0.055, 1.0)
        background.inputs["Strength"].default_value = 0.46

    camera_data = bpy.data.cameras.new("GET205 V6 provisional camera data")
    camera = bpy.data.objects.new("GET205 V6 provisional camera", camera_data)
    scene.collection.objects.link(camera)
    set_camera(camera, camera_report)
    scene.camera = camera

    key_data = bpy.data.lights.new("GET205 V6 neutral key", "AREA")
    key_data.energy = 1800
    key_data.shape = "DISK"
    key_data.size = 55
    key = bpy.data.objects.new("GET205 V6 neutral key", key_data)
    scene.collection.objects.link(key)
    key.location = (20 * UNIT_METERS, 25 * UNIT_METERS, 90)
    point_at(key, Vector((20 * UNIT_METERS, 18 * UNIT_METERS, 0)))

    fill_data = bpy.data.lights.new("GET205 V6 neutral fill", "AREA")
    fill_data.energy = 1000
    fill_data.color = (0.62, 0.74, 0.86)
    fill_data.size = 45
    fill = bpy.data.objects.new("GET205 V6 neutral fill", fill_data)
    scene.collection.objects.link(fill)
    fill.location = (4 * UNIT_METERS, 8 * UNIT_METERS, 55)
    point_at(fill, Vector((20 * UNIT_METERS, 20 * UNIT_METERS, 3)))

    sun_data = bpy.data.lights.new("GET205 V6 neutral sun", "SUN")
    sun_data.energy = 1.2
    sun_data.angle = math.radians(18)
    sun = bpy.data.objects.new("GET205 V6 neutral sun", sun_data)
    scene.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(34), math.radians(-24), math.radians(128))
    return camera


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = repo_root / MANIFEST_RELATIVE_PATH
    manifest = read_json(manifest_path)
    camera_report_path = args.camera_report.expanduser().resolve()
    camera_report = read_json(camera_report_path)
    if manifest["approval"]["dimensionedPlan"] != "approved-requester-2026-08-13":
        raise RuntimeError("dimensioned plan approval is not recorded")
    if manifest["gates"]["blenderGeometryScope"] != "neutral-reference-native-greybox-only":
        raise RuntimeError("neutral greybox geometry scope is not authorized")
    if not camera_report.get("valid") or camera_report.get("frozen") is not False:
        raise RuntimeError("camera report must be valid and provisional")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    architecture = create_collection("GET205_V6_ARCHITECTURE")
    backdrop = create_collection("GET205_V6_PERIMETER_BACKDROP")
    ground = create_collection("GET205_V6_GROUND")
    fixtures_collection = create_collection("GET205_V6_FIXTURES")
    presence_collection = create_collection("GET205_V6_PRESENCE")
    proof_collection = create_collection("GET205_V6_PROOF_PLAYER")
    overlay = create_collection("GET205_V6_ROUTE_OVERLAY")
    answer_key = create_collection("GET205_V6_ANSWER_KEY")

    materials = {
        "foundation": create_material("GET205 V6 foundation", (0.07, 0.085, 0.10, 1.0), 0.9),
        "road": create_material("GET205 V6 road", (0.115, 0.135, 0.155, 1.0), 0.82),
        "sidewalk": create_material("GET205 V6 sidewalk", (0.20, 0.23, 0.26, 1.0), 0.78),
        "shadow_route": create_material("GET205 V6 shadow route", (0.075, 0.105, 0.115, 1.0), 0.9),
        "marking": create_material("GET205 V6 street marking", (0.48, 0.50, 0.50, 1.0), 0.8),
        "roof": create_material("GET205 V6 roof cap", (0.18, 0.22, 0.26, 1.0), 0.82),
        "landmark_accent": create_material("GET205 V6 landmark crown", (0.40, 0.50, 0.58, 1.0), 0.66),
        "landmark_panel": create_material("GET205 V6 blank identity panel", (0.17, 0.30, 0.36, 1.0), 0.58),
        "fixture": create_material("GET205 V6 fixture", (0.45, 0.48, 0.49, 1.0), 0.65),
        "fixture_light": create_material("GET205 V6 fixture light", (0.62, 0.63, 0.61, 1.0), 0.62),
        "fixture_dark": create_material("GET205 V6 fixture dark", (0.19, 0.23, 0.26, 1.0), 0.75),
        "screen": create_material("GET205 V6 functional screen", (0.12, 0.56, 0.66, 1.0), 0.42),
        "screen_muted": create_material("GET205 V6 booth glazing", (0.19, 0.38, 0.43, 1.0), 0.38),
        "warning": create_material("GET205 V6 gate warning", (0.63, 0.09, 0.10, 1.0), 0.52),
        "warning_dark": create_material("GET205 V6 gate frame", (0.23, 0.16, 0.17, 1.0), 0.72),
        "presence": create_material("GET205 V6 presence", (0.49, 0.39, 0.25, 1.0), 0.72),
        "presence_light": create_material("GET205 V6 presence heads", (0.60, 0.51, 0.39, 1.0), 0.78),
        "drone": create_material("GET205 V6 Needle", (0.27, 0.34, 0.38, 1.0), 0.48, 0.28),
        "overlay_public": create_material("GET205 V6 overlay public", (0.08, 0.47, 0.66, 1.0), 0.5),
        "overlay_private": create_material("GET205 V6 overlay private", (0.62, 0.12, 0.15, 1.0), 0.5),
        "overlay_sneak": create_material("GET205 V6 overlay sneak", (0.08, 0.51, 0.37, 1.0), 0.5),
        "overlay_anchor": create_material("GET205 V6 overlay anchor", (0.92, 0.72, 0.24, 1.0), 0.5),
        "key_destination": create_material("GET205 V6 key destination", (0.17, 0.73, 0.86, 1.0), 0.45),
        "key_obstacle": create_material("GET205 V6 key obstacle", (0.92, 0.16, 0.18, 1.0), 0.45),
        "key_blend": create_material("GET205 V6 key blend", (0.91, 0.68, 0.23, 1.0), 0.45),
        "key_hack": create_material("GET205 V6 key hack", (0.14, 0.78, 0.85, 1.0), 0.45),
        "key_sneak": create_material("GET205 V6 key sneak", (0.14, 0.72, 0.43, 1.0), 0.45),
    }

    build_ground(manifest, ground, overlay, materials)
    build_perimeter_backdrop(manifest, backdrop, materials)
    foreground_roof_ids = set(manifest["projectionPreflight"]["roofBandParcelIds"])
    for parcel in manifest["parcels"]:
        build_parcel(
            parcel,
            manifest["parcels"].index(parcel),
            architecture,
            materials,
            foreground_roof_ids,
        )

    fixture_by_id = {fixture["id"]: fixture for fixture in manifest["fixtures"]}
    build_transit_shelter(fixture_by_id["fixture.transit-shelter"], fixtures_collection, materials)
    build_cafe_terrace(fixture_by_id["fixture.cafe-terrace"], fixtures_collection, materials)
    for fixture_id in (
        "fixture.terminal.outbound-transit",
        "fixture.terminal.cache-locker",
        "fixture.terminal.camera-loop",
    ):
        build_terminal(fixture_by_id[fixture_id], fixtures_collection, materials)
    build_gate(manifest, fixtures_collection, materials)
    build_presence(manifest, presence_collection, materials)
    build_proof_player(manifest, proof_collection, materials)
    build_route_markers(manifest, overlay, materials)
    build_answer_key(manifest, answer_key, materials)
    overlay.hide_render = True
    answer_key.hide_render = True

    camera = configure_scene(camera_report, materials)
    bpy.context.view_layer.update()
    output = manifest["outputs"]["greybox"]
    output_root = repo_root / output["root"]
    output_root.mkdir(parents=True, exist_ok=True)
    scene_path = output_root / output["scene"]
    bpy.ops.wm.save_as_mainfile(filepath=str(scene_path), check_existing=False)

    metadata = {
        "schemaVersion": 1,
        "id": "get205-reference-native-v6-greybox-build",
        "ticket": "GET-205",
        "stage": "raw-greybox",
        "blender": bpy.app.version_string,
        "manifest": {"path": str(MANIFEST_RELATIVE_PATH), "sha256": sha256_file(manifest_path)},
        "cameraReport": {"path": str(camera_report_path.relative_to(repo_root)), "sha256": sha256_file(camera_report_path)},
        "scene": {
            "path": str(scene_path.relative_to(repo_root)),
            "parcels": len(manifest["parcels"]),
            "fixtures": len(manifest["fixtures"]),
            "presence": len(manifest["runtimePresence"]),
            "rawFrameHasLabels": False,
            "randomAmbientAllocation": False,
            "facadeAuthoring": False,
            "lookDevelopment": False,
            "runtimeMutation": False,
        },
        "collections": {
            "architecture": architecture.name,
            "perimeterBackdrop": backdrop.name,
            "ground": ground.name,
            "fixtures": fixtures_collection.name,
            "presence": presence_collection.name,
            "proofPlayer": proof_collection.name,
            "routeOverlay": overlay.name,
            "answerKey": answer_key.name,
        },
        "cameraObject": camera.name,
    }
    (output_root / "build-metadata.json").write_text(
        json.dumps(metadata, indent=2) + "\n", encoding="utf-8"
    )
    print(f"GET-205 v6 neutral greybox built -> {scene_path}")


if __name__ == "__main__":
    main()
