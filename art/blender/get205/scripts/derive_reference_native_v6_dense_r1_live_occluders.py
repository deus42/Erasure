#!/usr/bin/env python3
"""Derive dense-r1 foreground identities from real route/body view rays."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any, Iterable

import bpy
from mathutils import Matrix, Vector


SOURCE_MANIFEST = Path(
    "art/blender/get205/manifests/reference-native-v6-dense-r1-source-hero.json"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Derive dense-r1 live occluders")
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


def object_identity(obj: bpy.types.Object | None) -> str:
    if obj is None:
        return ""
    original = getattr(obj, "original", obj)
    return str(
        original.get("get205_dense_r1_identity")
        or original.get("get205_parcel_id")
        or original.get("get205_backdrop_id")
        or ""
    )


def matrix_key(matrix: Matrix) -> tuple[float, ...]:
    return tuple(round(float(value), 5) for row in matrix for value in row)


def sample_axis(minimum: float, maximum: float, step: float) -> Iterable[float]:
    count = max(1, math.ceil((maximum - minimum) / step))
    for index in range(count):
        yield minimum + (index + 0.5) * (maximum - minimum) / count


def route_samples(layout: dict[str, Any]) -> list[dict[str, Any]]:
    ray_domain = layout["rayTestDomain"]
    step = float(ray_domain["routeSampleStep"])
    samples = []
    seen = set()
    for surface in layout["walkableSurfaces"]:
        bounds = surface["bounds"]
        for x in sample_axis(float(bounds["left"]), float(bounds["right"]), step):
            for y in sample_axis(float(bounds["top"]), float(bounds["bottom"]), step):
                key = (round(x, 4), round(y, 4))
                if key in seen:
                    continue
                seen.add(key)
                samples.append({"surfaceId": surface["id"], "x": x, "y": y})
    return samples


def actor_body_samples(camera: bpy.types.Object, x: float, y: float) -> list[Vector]:
    """Sample the full standing body, including its screen-horizontal shoulders."""
    world_x = x * 3.0
    world_y = y * 3.0
    screen_right = camera.matrix_world.to_quaternion() @ Vector((1.0, 0.0, 0.0))
    screen_right.z = 0.0
    screen_right.normalize()
    points = []
    for lateral in (-0.42, 0.0, 0.42):
        for height in (0.16, 0.65, 1.18, 1.72):
            points.append(
                Vector((world_x, world_y, height)) + screen_right * lateral
            )
    return points


def instance_identity_map(
    depsgraph: bpy.types.Depsgraph,
) -> tuple[dict[tuple[str, tuple[float, ...]], str], dict[str, set[str]]]:
    exact: dict[tuple[str, tuple[float, ...]], str] = {}
    by_object: dict[str, set[str]] = defaultdict(set)
    for instance in depsgraph.object_instances:
        identity = object_identity(instance.parent) or object_identity(instance.object)
        if not identity:
            continue
        original = getattr(instance.object, "original", instance.object)
        key = (original.name, matrix_key(instance.matrix_world))
        exact[key] = identity
        by_object[original.name].add(identity)
    return exact, by_object


def resolve_hit_identity(
    hit_object: bpy.types.Object,
    hit_matrix: Matrix,
    exact: dict[tuple[str, tuple[float, ...]], str],
    by_object: dict[str, set[str]],
) -> str:
    direct = object_identity(hit_object)
    if direct:
        return direct
    original = getattr(hit_object, "original", hit_object)
    identity = exact.get((original.name, matrix_key(hit_matrix)))
    if identity:
        return identity
    candidates = by_object.get(original.name, set())
    return next(iter(candidates)) if len(candidates) == 1 else ""


def first_source_occluder(
    scene: bpy.types.Scene,
    depsgraph: bpy.types.Depsgraph,
    actor_point: Vector,
    view_direction: Vector,
    exact: dict[tuple[str, tuple[float, ...]], str],
    by_object: dict[str, set[str]],
    allowed_identities: set[str],
    unknown_hits: Counter[str],
) -> str:
    total_distance = 1000.0
    origin = actor_point - view_direction * total_distance
    travelled = 0.0
    for _ in range(32):
        remaining = total_distance - travelled - 0.03
        if remaining <= 0:
            return ""
        hit, location, _normal, _face, hit_object, hit_matrix = scene.ray_cast(
            depsgraph,
            origin,
            view_direction,
            distance=remaining,
        )
        if not hit or hit_object is None:
            return ""
        identity = resolve_hit_identity(hit_object, hit_matrix, exact, by_object)
        if identity in allowed_identities:
            return identity
        unknown_hits[getattr(hit_object, "name", "<unknown>")] += 1
        advance = max(0.04, float((location - origin).length) + 0.04)
        origin = origin + view_direction * advance
        travelled += advance
    raise RuntimeError("ray traversal exceeded 32 non-source surfaces before actor")


def depth_anchor(bounds: dict[str, Any]) -> dict[str, float]:
    return {"x": float(bounds["right"]), "y": float(bounds["bottom"])}


def main() -> None:
    args = parse_args()
    repo_root = args.repo_root.expanduser().resolve()
    manifest_path = args.manifest.expanduser().resolve() if args.manifest else repo_root / SOURCE_MANIFEST
    source_manifest = read_json(manifest_path)
    layout_path = repo_root / source_manifest["authority"]["denseManifest"]["path"]
    layout = read_json(layout_path)
    ray_domain = layout["rayTestDomain"]
    if ray_domain["fixedLayerCap"] is not None:
        raise RuntimeError("dense-r1 rayTestDomain must not cap foreground layers")
    output_root = repo_root / source_manifest["outputs"]["root"]
    scene_path = output_root / source_manifest["outputs"]["scene"]
    if Path(bpy.data.filepath).resolve() != scene_path.resolve():
        raise RuntimeError(f"open the dense-r1 source scene before ray tests: {scene_path}")

    provenance = read_json(output_root / source_manifest["outputs"]["provenanceReport"])
    bounds_by_id = {parcel["id"]: parcel["bounds"] for parcel in layout["parcels"]}
    bounds_by_id.update({entry["id"]: entry["bounds"] for entry in provenance["perimeter"]})
    allowed_identities = set(bounds_by_id)

    scene = bpy.context.scene
    camera = scene.camera
    if camera is None:
        raise RuntimeError("dense-r1 source scene has no camera")
    depsgraph = bpy.context.evaluated_depsgraph_get()
    depsgraph.update()
    exact, by_object = instance_identity_map(depsgraph)
    view_direction = camera.matrix_world.to_quaternion() @ Vector((0.0, 0.0, -1.0))
    view_direction.normalize()

    samples = route_samples(layout)
    hit_counts: Counter[str] = Counter()
    first_hits: dict[str, dict[str, Any]] = {}
    unknown_hits: Counter[str] = Counter()
    body_ray_count = 0
    for sample in samples:
        for point in actor_body_samples(camera, float(sample["x"]), float(sample["y"])):
            body_ray_count += 1
            identity = first_source_occluder(
                scene,
                depsgraph,
                point,
                view_direction,
                exact,
                by_object,
                allowed_identities,
                unknown_hits,
            )
            if not identity:
                continue
            hit_counts[identity] += 1
            first_hits.setdefault(identity, sample)

    playable_ids = {parcel["id"] for parcel in layout["parcels"]}
    occluders = []
    for identity in sorted(
        hit_counts,
        key=lambda item: (
            depth_anchor(bounds_by_id[item])["x"] + depth_anchor(bounds_by_id[item])["y"],
            item,
        ),
    ):
        occluders.append({
            "id": identity,
            "source": "playable-parcel" if identity in playable_ids else "source-perimeter",
            "rayHitCount": hit_counts[identity],
            "firstRouteSample": first_hits[identity],
            "bounds": bounds_by_id[identity],
            "depthAnchor": depth_anchor(bounds_by_id[identity]),
        })

    report = {
        "schemaVersion": 1,
        "id": f"{source_manifest['id']}-live-occluders",
        "ticket": "GET-205",
        "sourceScene": {
            "path": str(scene_path.relative_to(repo_root)),
            "sha256": sha256_file(scene_path),
        },
        "rayTestDomain": ray_domain,
        "routeSampleCount": len(samples),
        "actorBodySamplesPerRoutePoint": 12,
        "bodyRayCount": body_ray_count,
        "occluderCount": len(occluders),
        "occluders": occluders,
        "ignoredNonSourceHitCount": sum(unknown_hits.values()),
        "ignoredNonSourceHits": [
            {"object": name, "hits": count}
            for name, count in unknown_hits.most_common(50)
        ],
    }
    report_path = output_root / "live-occluders.json"
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(
        f"GET-205 {source_manifest['id']} live occluders derived: "
        f"{len(occluders)} from {body_ray_count} body rays -> {report_path}"
    )


if __name__ == "__main__":
    main()
