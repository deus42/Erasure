"""Render the single approval-gated GET-205 blue-hour merge candidate.

The script reopens the hash-locked v4 source, applies only source-level
material and lighting changes, verifies the registered cluster geometry before
and after the look pass, and emits one people-free 1440x900 Cycles frame.
"""

from __future__ import annotations

import argparse
import fnmatch
import hashlib
import json
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any, Iterable

import bpy
from mathutils import Vector


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from render_wet_blue_black_samples import (  # noqa: E402
    CAMERA_NAME,
    WET_GROUND_MATERIALS,
    active_shader,
    aim_registered_camera,
    cluster_geometry_snapshot,
    configure_cycles,
    load_json,
    point_at,
    render_sample,
    sha256,
    tune_emissives,
    tune_facades,
    tune_ground,
    tune_world_and_lights,
)


REPO_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_MANIFEST = REPO_ROOT / "art/blender/get205/manifests/wet-blue-black-v4-merge.json"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    return parser.parse_args(argv)


def rounded(values: Iterable[float], digits: int = 5) -> list[float]:
    return [round(float(value), digits) for value in values]


class UnionFind:
    def __init__(self, size: int) -> None:
        self.parents = list(range(size))

    def find(self, value: int) -> int:
        while self.parents[value] != value:
            self.parents[value] = self.parents[self.parents[value]]
            value = self.parents[value]
        return value

    def union(self, left: int, right: int) -> None:
        left_root = self.find(left)
        right_root = self.find(right)
        if left_root != right_root:
            self.parents[right_root] = left_root


def component_index(
    obj: bpy.types.Object,
) -> tuple[UnionFind, dict[str, dict[str, Any]]]:
    mesh = obj.data
    union_find = UnionFind(len(mesh.vertices))
    for edge in mesh.edges:
        union_find.union(int(edge.vertices[0]), int(edge.vertices[1]))

    members: dict[int, list[int]] = defaultdict(list)
    for vertex in mesh.vertices:
        members[union_find.find(vertex.index)].append(vertex.index)

    records: dict[str, dict[str, Any]] = {}
    for root, vertex_indices in members.items():
        world_points = [
            obj.matrix_world @ mesh.vertices[index].co for index in vertex_indices
        ]
        minimum = Vector(
            tuple(min(point[axis] for point in world_points) for axis in range(3))
        )
        maximum = Vector(
            tuple(max(point[axis] for point in world_points) for axis in range(3))
        )
        encoded = "|".join(
            ",".join(f"{coordinate:.5f}" for coordinate in point)
            for point in sorted(
                (tuple(float(value) for value in point) for point in world_points),
                key=lambda point: point,
            )
        ).encode("ascii")
        fingerprint = hashlib.sha256(encoded).hexdigest()
        records[fingerprint] = {
            "root": root,
            "vertexIndices": vertex_indices,
            "vertexCount": len(vertex_indices),
            "worldBounds": {
                "min": rounded(minimum),
                "max": rounded(maximum),
            },
        }
    return union_find, records


def make_fixture_material(
    entry: dict[str, Any], source_material: bpy.types.Material
) -> bpy.types.Material:
    definition = entry["material"]
    name = str(definition["name"])
    existing = bpy.data.materials.get(name)
    if existing is not None:
        bpy.data.materials.remove(existing)
    material = source_material.copy()
    material.name = name
    material.diffuse_color = tuple(definition["baseColor"])
    nodes = material.node_tree.nodes
    shader = next(
        (node for node in nodes if node.type == "BSDF_PRINCIPLED"),
        None,
    )
    if shader is None:
        raise RuntimeError(f"Fixture source shader is missing: {source_material.name}")
    base_socket = shader.inputs["Base Color"]
    base_link = next(
        (link for link in material.node_tree.links if link.to_socket == base_socket),
        None,
    )
    tint = nodes.new("ShaderNodeMixRGB")
    tint.name = f"GET205 merge {entry['id']} source-texture tint"
    tint.blend_type = "MULTIPLY"
    tint.inputs[0].default_value = 1.0
    tint.inputs[2].default_value = tuple(definition["tintColor"])
    if base_link is not None:
        source_output = base_link.from_socket
        material.node_tree.links.remove(base_link)
        material.node_tree.links.new(source_output, tint.inputs[1])
    else:
        tint.inputs[1].default_value = tuple(definition["baseColor"])
    material.node_tree.links.new(tint.outputs["Color"], base_socket)

    emission_socket = shader.inputs["Emission Color"]
    for link in [
        candidate
        for candidate in material.node_tree.links
        if candidate.to_socket == emission_socket
    ]:
        material.node_tree.links.remove(link)
    material.node_tree.links.new(tint.outputs["Color"], emission_socket)
    shader.inputs["Roughness"].default_value = float(definition["roughness"])
    shader.inputs["Emission Strength"].default_value = float(
        definition["emissionStrength"]
    )
    return material


def assign_fixture_component(entry: dict[str, Any]) -> dict[str, Any]:
    obj = bpy.data.objects.get(str(entry["sourceObject"]))
    if obj is None or obj.type != "MESH":
        raise RuntimeError(f"Fixture source object is missing: {entry['sourceObject']}")
    source_materials = {
        slot.material.name for slot in obj.material_slots if slot.material is not None
    }
    if str(entry["sourceMaterial"]) not in source_materials:
        raise RuntimeError(
            f"Fixture source material mismatch on {entry['sourceObject']}: "
            f"{sorted(source_materials)}"
        )

    union_find, records = component_index(obj)
    requested = {str(entry["componentSha256"])}
    if entry.get("pairedComponentSha256"):
        requested.add(str(entry["pairedComponentSha256"]))
    missing = requested - set(records)
    if missing:
        raise RuntimeError(f"Fixture component fingerprints are missing: {sorted(missing)}")

    source_material = bpy.data.materials.get(str(entry["sourceMaterial"]))
    if source_material is None or source_material.node_tree is None:
        raise RuntimeError(f"Fixture source material is missing: {entry['sourceMaterial']}")
    material = make_fixture_material(entry, source_material)
    obj.data.materials.append(material)
    material_index = len(obj.data.materials) - 1
    roots = {int(records[fingerprint]["root"]) for fingerprint in requested}
    polygon_count = 0
    for polygon in obj.data.polygons:
        if polygon.vertices and union_find.find(int(polygon.vertices[0])) in roots:
            polygon.material_index = material_index
            polygon_count += 1
    if polygon_count == 0:
        raise RuntimeError(f"No fixture faces assigned for {entry['id']}")

    return {
        "id": entry["id"],
        "role": entry["role"],
        "sourceObject": obj.name,
        "sourceMaterial": entry["sourceMaterial"],
        "componentSha256": entry["componentSha256"],
        "pairedComponentSha256": entry.get("pairedComponentSha256"),
        "componentRecords": {
            fingerprint: {
                "vertexCount": records[fingerprint]["vertexCount"],
                "worldBounds": records[fingerprint]["worldBounds"],
            }
            for fingerprint in sorted(requested)
        },
        "polygonCount": polygon_count,
        "material": material.name,
    }


def add_area_light(
    name: str,
    color: Iterable[float],
    location: Iterable[float],
    target: Iterable[float],
    energy: float,
    size: float,
    source: str,
) -> dict[str, Any]:
    data = bpy.data.lights.new(name=name, type="AREA")
    data.energy = float(energy)
    data.color = tuple(float(value) for value in color)[:3]
    data.shape = "DISK"
    data.size = float(size)
    if hasattr(data, "spread"):
        data.spread = 1.25
    obj = bpy.data.objects.new(name, data)
    obj.location = tuple(float(value) for value in location)
    obj["get205_reflection_source"] = source
    point_at(obj, Vector(tuple(float(value) for value in target)))
    bpy.context.scene.collection.objects.link(obj)
    return {
        "name": name,
        "type": "AREA",
        "source": source,
        "location": rounded(obj.location),
        "target": rounded(target),
        "energy": float(energy),
        "size": float(size),
        "color": rounded(data.color),
    }


def add_point_light(
    name: str,
    color: Iterable[float],
    location: Iterable[float],
    energy: float,
    radius: float,
    source: str,
) -> dict[str, Any]:
    data = bpy.data.lights.new(name=name, type="POINT")
    data.energy = float(energy)
    data.color = tuple(float(value) for value in color)[:3]
    data.shadow_soft_size = float(radius)
    obj = bpy.data.objects.new(name, data)
    obj.location = tuple(float(value) for value in location)
    obj["get205_reflection_source"] = source
    bpy.context.scene.collection.objects.link(obj)
    return {
        "name": name,
        "type": "POINT",
        "source": source,
        "location": rounded(obj.location),
        "energy": float(energy),
        "radius": float(radius),
        "color": rounded(data.color),
    }


def add_emissive_ground_response(manifest: dict[str, Any]) -> list[dict[str, Any]]:
    if not bool(manifest["look"].get("emissiveGroundResponse")):
        raise RuntimeError("Merge candidate requires emissiveGroundResponse")
    lights: list[dict[str, Any]] = []
    for fixture in manifest["fixtureSigns"]:
        reflection = fixture["reflectionLight"]
        lights.append(
            add_area_light(
                name=f"GET205.MERGE.reflection.fixture.{fixture['id']}",
                color=fixture["material"]["emissionColor"][:3],
                location=reflection["location"],
                target=reflection["target"],
                energy=reflection["energy"],
                size=reflection["size"],
                source=fixture["sourceObject"],
            )
        )
    for response in manifest["deviceReflectionLights"]:
        lights.append(
            add_area_light(
                name=f"GET205.MERGE.reflection.device.{response['id']}",
                color=response["color"],
                location=response["location"],
                target=response["target"],
                energy=response["energy"],
                size=response["size"],
                source=response["source"],
            )
        )

    bollard = manifest["bollardReflection"]
    matched = [
        obj
        for obj in bpy.data.objects
        if fnmatch.fnmatch(obj.name, str(bollard["sourcePattern"]))
    ]
    if len(matched) != 5:
        raise RuntimeError(f"Expected five threat bollards, found {len(matched)}")
    for obj in sorted(matched, key=lambda item: item.name):
        lights.append(
            add_point_light(
                name=f"GET205.MERGE.reflection.bollard.{obj.name.rsplit('.', 2)[-2]}",
                color=bollard["color"],
                location=obj.matrix_world.translation + Vector((0.0, 0.08, 0.05)),
                energy=bollard["energy"],
                radius=bollard["radius"],
                source=obj.name,
            )
        )
    return lights


def enforce_continuous_district_sheen(look: dict[str, Any]) -> None:
    if not bool(look.get("continuousDistrictSheen")):
        raise RuntimeError("Merge candidate requires continuousDistrictSheen")
    specular = float(look["groundSpecularIorLevel"])
    for material_name in WET_GROUND_MATERIALS:
        active_shader(material_name).inputs[
            "Specular IOR Level"
        ].default_value = specular


def validate_manifest(manifest: dict[str, Any]) -> None:
    if manifest.get("stage") != "blue-hour-hero-merge-approval":
        raise RuntimeError("Merge renderer accepts only the blue-hour hero merge stage")
    gates = manifest.get("gates", {})
    if not bool(gates.get("requesterHeroApprovalRequired")):
        raise RuntimeError("Merge renderer requires requester hero approval")
    for forbidden in (
        "productionMastersAllowed",
        "foregroundCutoutsAllowed",
        "runtimeMutationAllowed",
    ):
        if bool(gates.get(forbidden)):
            raise RuntimeError(f"Merge renderer refuses enabled gate: {forbidden}")
    if manifest.get("scope") != {
        "geometryMutationAllowed": False,
        "topologyMutationAllowed": False,
        "cameraMutationAllowed": False,
        "densityReopened": False,
        "postProcessRecolor": False,
    }:
        raise RuntimeError("Merge candidate scope must remain completely geometry-frozen")
    camera = manifest.get("camera", {})
    if (
        int(camera.get("width", 0)) != 1440
        or int(camera.get("height", 0)) != 900
        or bool(camera.get("peopleBakedIntoPlate"))
        or camera.get("hideClusterIds") != []
    ):
        raise RuntimeError("Merge candidate must remain the people-free 1440x900 hero")
    look = manifest.get("look", {})
    if not bool(look.get("continuousDistrictSheen")) or not bool(
        look.get("emissiveGroundResponse")
    ):
        raise RuntimeError("Merge candidate must author continuous sheen and ground response")
    if not 0.5 <= float(look.get("shadowLiftStops", 0.0)) <= 1.0:
        raise RuntimeError("Shadow-only cool lift must stay within the reviewed range")
    if len(manifest.get("fixtureSigns", [])) != 3:
        raise RuntimeError("Exactly three existing fixture signs are declared")


def main() -> None:
    args = parse_args()
    manifest_path = args.manifest.resolve()
    manifest = load_json(manifest_path)
    validate_manifest(manifest)

    source_scene = (REPO_ROOT / manifest["source"]["scene"]).resolve()
    reference = (REPO_ROOT / manifest["reference"]["path"]).resolve()
    if not source_scene.is_file() or not reference.is_file():
        raise RuntimeError("Hash-locked source or reference is missing")
    if sha256(source_scene) != manifest["source"]["sha256"]:
        raise RuntimeError("v4 source hash mismatch")
    if sha256(reference) != manifest["reference"]["sha256"]:
        raise RuntimeError("Reference hash mismatch")

    bpy.ops.wm.open_mainfile(filepath=str(source_scene))
    before = cluster_geometry_snapshot()
    if before["sha256"] != manifest["source"]["geometryFingerprint"]:
        raise RuntimeError(f"Geometry drift before merge: {before['sha256']}")

    scene = bpy.context.scene
    devices = configure_cycles(scene, manifest["render"])
    camera = bpy.data.objects.get(CAMERA_NAME)
    if camera is None or camera.type != "CAMERA":
        raise RuntimeError(f"Registered camera is missing: {CAMERA_NAME}")
    aim_registered_camera(scene, camera, manifest["camera"])
    scene.use_nodes = False
    scene.view_settings.exposure = float(manifest["look"]["exposure"])

    look = manifest["look"]
    tune_world_and_lights(scene, look)
    tune_ground(look)
    enforce_continuous_district_sheen(look)
    tune_facades(look)
    tune_emissives(look)
    fixtures = [assign_fixture_component(entry) for entry in manifest["fixtureSigns"]]
    reflection_lights = add_emissive_ground_response(manifest)
    bpy.context.view_layer.update()

    after = cluster_geometry_snapshot()
    if after != before:
        raise RuntimeError("Merge look changed registered cluster geometry")

    output = (REPO_ROOT / manifest["outputRoot"] / manifest["output"]).resolve()
    render_sample(scene, output)
    record = {
        "schemaVersion": 1,
        "id": manifest["id"],
        "stage": manifest["stage"],
        "manifest": str(manifest_path.relative_to(REPO_ROOT)),
        "source": {
            **manifest["source"],
            "actualSha256": sha256(source_scene),
        },
        "reference": {
            **manifest["reference"],
            "actualSha256": sha256(reference),
        },
        "output": str(output.relative_to(REPO_ROOT)),
        "outputSha256": sha256(output),
        "outputBytes": output.stat().st_size,
        "geometryBefore": before,
        "geometryAfter": after,
        "camera": manifest["camera"],
        "render": manifest["render"],
        "devices": devices,
        "mergePedigree": manifest["mergePedigree"],
        "look": look,
        "fixtures": fixtures,
        "reflectionLights": reflection_lights,
        "scope": manifest["scope"],
        "gates": manifest["gates"],
    }
    metadata_path = output.with_suffix(".metadata.json")
    metadata_path.write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")
    print(f"GET-205 merge complete: {output} ({record['outputSha256']})")


if __name__ == "__main__":
    main()
