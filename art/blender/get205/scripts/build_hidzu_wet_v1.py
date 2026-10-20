"""Author W1 materials/light on a fingerprinted derivative of the accepted scene.

Run with Blender 5.0.1:
  Blender --background --factory-startup --python-exit-code 1 \
    --python art/blender/get205/scripts/build_hidzu_wet_v1.py -- --stage prepare

Materials/light stages require the matching Claude approval and its constraints.
"""

import argparse
import ast
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import re
import sys
import subprocess
import time

import bpy
from mathutils import Matrix
import numpy as np

ROOT = Path(__file__).resolve().parents[4]
ACCEPTED = ROOT / "art/blender/get205/composition-frame/accepted-2026-10-16"
OUTPUT = ROOT / "art/blender/get205/.generated/hidzu-wet-v1"
MANIFEST = ROOT / "art/blender/get205/manifests/hidzu-wet-v1.json"
DONOR = ROOT / "art/blender/get205/.generated/hidzu-episode/episode.blend"
SOURCE_SHA = "03117a49981fccfc06dfa8a27e2e7dd69858f61fe103ec636fab68e1a962cd21"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def relative(path):
    return str(path.relative_to(ROOT))


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n")


def frozen_hashes():
    lock = json.loads((ACCEPTED / "acceptance.json").read_text())
    assert lock["files"]["composition.blend"] == SOURCE_SHA
    files = []
    # Deliberately do not read/hash the superseded HUD 'preserve' list.
    for name, expected in lock["files"].items():
        path = ACCEPTED / name
        if not path.is_file() or sha(path) != expected:
            raise RuntimeError(f"Frozen accepted source missing or changed: {path}")
        files.append(path)
    files.extend(ROOT / path for path in (
        "art/blender/get205/composition-frame/runtime-export/export.py",
        "art/blender/get205/composition-frame/runtime-export/geometry.json",
        "the-getaway/src/game/level0/episode/hidzuAcceptedGeometry.ts",
        "docs/specs/block-1/tools/palette_balance.py",
    ))
    files.extend(sorted((ROOT / "the-getaway/public/environment/hidzu-accepted").glob("*")))
    return {relative(path): sha(path) for path in files if path.is_file()}


def prepare_scene():
    if not DONOR.is_file():
        raise RuntimeError("W1 stop: required hidzu-episode/episode.blend is missing")
    bpy.ops.wm.open_mainfile(filepath=str(ACCEPTED / "composition.blend"))
    scene = bpy.context.scene
    study = json.loads((ACCEPTED / "study.json").read_text())
    # Exact preparation from runtime-export/export.py:13-23.
    for actor in study["actors"]:
        bpy.data.objects.remove(scene.objects[actor["id"]], do_unlink=True)
    with bpy.data.libraries.load(str(DONOR), link=False) as (source, target):
        target.objects = [n for n in source.objects if n in ["Medkit locker", "Locker latch"]]
    if len(target.objects) != 2 or any(obj is None for obj in target.objects):
        raise RuntimeError("W1 stop: donor does not contain both required locker objects")
    for obj in target.objects:
        scene.collection.objects.link(obj)
        obj.matrix_world = (
            Matrix.Translation((2.0, 17.7, .14))
            @ Matrix.Rotation(-math.pi / 2, 4, "Z")
            @ Matrix.Scale(.72, 4)
            @ Matrix.Translation((-29, -31, 0))
            @ obj.matrix_world
        )
        obj["episode_fixture"] = "locker"
    bpy.context.view_layer.update()
    return scene, study


def layer_for(obj):
    groups = {
        "corner": ["corner", "corner-wing"],
        "life": ["life-front", "life-return"],
        "east": ["east-front", "east-street-return"],
        "foreground": ["foreground-center", "foreground-left", "foreground-west", "southeast-edge"],
    }
    key = next((k for k, roles in groups.items() if obj.get("composition_role") in roles), None)
    for prefixes, layer in (
        (("Corner entry", "Wing entry"), "corner"),
        (("Life shop entry",), "life"),
        (("Shelter ",), "shelter"),
        (("East frontage", "Wall pier", "Recessed street notice", "Notice header"), "wall"),
        (("Barrier", "Red stripe"), "barrier"),
    ):
        if obj.name.startswith(prefixes):
            key = layer
    if obj.get("episode_fixture") == "locker":
        key = "locker"
    return key if obj.type in {"MESH", "FONT", "CURVE"} else None


def array_hash(collection, property_name, width, dtype):
    values = np.empty(len(collection) * width, dtype=dtype)
    collection.foreach_get(property_name, values)
    return hashlib.sha256(values.tobytes()).hexdigest()


def matrix(value):
    return [list(row) for row in value]


def fingerprint(scene):
    camera = scene.camera
    objects = []
    for obj in sorted(scene.objects, key=lambda item: item.name):
        entry = {
            "name": obj.name, "type": obj.type, "matrixWorld": matrix(obj.matrix_world),
            "compositionRole": obj.get("composition_role"), "layer": layer_for(obj),
            "collections": sorted(collection.name for collection in obj.users_collection),
            "visibility": {key: getattr(obj, key) for key in (
                "hide_render", "hide_viewport", "visible_camera", "visible_shadow",
                "visible_diffuse", "visible_glossy", "visible_transmission", "visible_volume_scatter",
            )},
            "hiddenInViewLayer": obj.hide_get(), "holdout": obj.is_holdout,
            "shadowCatcher": obj.is_shadow_catcher,
        }
        if obj.type == "MESH":
            mesh = obj.data
            entry["mesh"] = {
                "vertexCount": len(mesh.vertices),
                "verticesSha256": array_hash(mesh.vertices, "co", 3, "<f4"),
                "edgesSha256": array_hash(mesh.edges, "vertices", 2, "<i4"),
                "loopsSha256": array_hash(mesh.loops, "vertex_index", 1, "<i4"),
                "polygonsSha256": array_hash(mesh.polygons, "loop_total", 1, "<i4"),
            }
        elif obj.type == "FONT":
            entry["font"] = {key: getattr(obj.data, key) for key in (
                "body", "size", "extrude", "offset", "bevel_depth", "align_x", "align_y",
            )}
        elif obj.type == "LIGHT":
            entry["lightGeometry"] = {key: getattr(obj.data, key) for key in (
                "type", "shape", "size", "size_y", "spread",
            )}
        objects.append(entry)
    return {
        "schemaVersion": 1, "sourceSha256": SOURCE_SHA,
        "camera": {
            "name": camera.name, "type": camera.data.type,
            "orthoScale": camera.data.ortho_scale, "matrixWorld": matrix(camera.matrix_world),
            "shift": [camera.data.shift_x, camera.data.shift_y],
            "clip": [camera.data.clip_start, camera.data.clip_end],
            "resolution": [scene.render.resolution_x, scene.render.resolution_y],
            "pixelAspect": [scene.render.pixel_aspect_x, scene.render.pixel_aspect_y],
        },
        "objects": objects,
    }


ROLE_GROUPS = {
    "road": {"Study worn asphalt", "Asphalt", "Wet blue-black asphalt"},
    "sidewalk": {"Study pedestrian concrete", "Cool concrete sidewalk", "StoneFloor"},
    "kerb": {"Study curb", "Pale worn curb"},
    "facade": {"BlackPanels", "BlackPanelsLong", "BrownPanels", "DecorGPanels", "MetalBlack",
               "MetalPanels", "MetalStriated", "Panels", "Props", "SolarPanels", "Tar", "WhitePanels"},
    "window": {"Light", "Sparse inhabited windows"},
    "glass": {"Glass", "GlassTri", "Door dark glazing", "Study shelter glazing", "Shelter dark glass"},
    "signage-cyan": {"Device cyan"},
    "threat-red": {"Study security", "Security warning"},
    "practical": {"Study practical", "Practical warm white"},
    "road-marking": {"Study road markings", "Worn ivory road paint"},
    "metal": {"Study dark steel", "Door metal", "Charcoal steel"},
    "foliage": {"Planter green", "Grass"},
    "other": {"Ads", "Hero", "Worker", "Gate security", "Shelter civilian A", "Shelter civilian B"},
}


def material_roles(scene):
    records = []
    for material in sorted(bpy.data.materials, key=lambda item: item.name):
        family = re.sub(r"\.\d{3}$", "", material.name)
        role = next((role for role, names in ROLE_GROUPS.items() if family in names), None)
        if role is None:
            raise RuntimeError(f"W1 stop: material has no reviewed proposal: {material.name}")
        users = []
        for obj in sorted(scene.objects, key=lambda item: item.name):
            slots = [i for i, slot in enumerate(obj.material_slots) if slot.material == material]
            if not slots:
                continue
            polygons = sum(p.material_index in slots for p in obj.data.polygons) if obj.type == "MESH" else None
            users.append({"name": obj.name, "slots": slots, "polygonCount": polygons,
                          "hideRender": obj.hide_render, "visibleCamera": obj.visible_camera,
                          "compositionRole": obj.get("composition_role"), "layer": layer_for(obj)})
        nodes = list(material.node_tree.nodes) if material.node_tree else []
        records.append({
            "name": material.name, "objectCount": len(users), "proposedRole": role,
            "family": family, "objects": users,
            "sourceImages": sorted({node.image.name for node in nodes if node.type == "TEX_IMAGE" and node.image}),
            "currentEmission": [{"node": node.name,
                                 "strength": node.inputs["Emission Strength"].default_value,
                                 "colorLinked": node.inputs["Emission Color"].is_linked}
                                for node in nodes if node.type == "BSDF_PRINCIPLED"],
            "unused": not users,
        })
    # These are proposals for review, not instructions applied to the scene.
    exceptions = []
    for record in records:
        for obj in record["objects"]:
            name = obj["name"]
            if record["name"] == "Study curb" and " kerbstone" not in name:
                exceptions.append({"material": record["name"], "object": name,
                                   "proposedRole": "other", "reason": "Letter, wall pier or door handle; not a wet kerb"})
            if record["name"] == "Study pedestrian concrete" and name not in {
                "Hidzu front pavement", "Transit sidewalk", "Corner pedestrian apron", "East pedestrian edge",
            } and not name.endswith(" threshold"):
                exceptions.append({"material": record["name"], "object": name,
                                   "proposedRole": "other", "reason": "Wall, bench or planter; not a wet walking surface"})
    return {
        "schemaVersion": 1, "ticket": "GET-223", "status": "proposed-awaiting-Claude",
        "sourceSha256": SOURCE_SHA, "approval": None,
        "materials": records, "proposedObjectExceptions": exceptions,
        "reviewNotes": [
            "Roles are proposals only. No material, slot assignment, light or source file has changed.",
            "Unused datablocks are inventoried but must not create new scene content.",
            "Facade includes source PBR Metal/Props/Tar/SolarPanels families as in the wet recipe; fixture metal stays unchanged.",
            "Ads remain other: preserve source texture and existing muted emission; generic signs are not cyan devices.",
            "Approve material-only copies for the listed shared concrete/kerb exceptions; preserve their current appearance.",
            "GlassTri, door and shelter glazing must stay non-emissive; preserve the shelter transparency mix.",
            "Sparse inhabited windows is an existing material assigned to selected source polygons; the proposal changes only those slots, never whole glass walls.",
            "Study practical is absent in the actual accepted file. Do not invent a material or lamp object; existing area lights are handled only in step 2.",
            "Device cyan has one used copy on Locker latch. Do not add missing terminal/display geometry in W1.",
        ],
    }


def prepare():
    if bpy.app.version[:3] != (5, 0, 1):
        raise RuntimeError(f"W1 expects Blender 5.0.1, got {bpy.app.version_string}")
    if MANIFEST.exists() or (OUTPUT / "material-roles.json").exists():
        raise RuntimeError("Preparation already exists; do not overwrite a review or its fingerprint")
    started = time.monotonic()
    before = frozen_hashes()
    scene, study = prepare_scene()
    assert [scene.render.resolution_x, scene.render.resolution_y] == study["size"] == [1586, 992]
    assert scene.render.resolution_percentage == 100
    snapshot = fingerprint(scene)
    roles = material_roles(scene)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    write_json(OUTPUT / "fingerprint-before.json", snapshot)
    write_json(OUTPUT / "frozen-files-before.json", before)
    write_json(OUTPUT / "material-roles.json", roles)
    after = frozen_hashes()
    if after != before:
        raise RuntimeError("W1 stop: frozen source changed during preparation")
    counts = Counter(record["proposedRole"] for record in roles["materials"])
    write_json(MANIFEST, {
        "schemaVersion": 1, "id": "hidzu-wet-v1", "ticket": "GET-223",
        "stage": "prepare", "status": "awaiting-Claude-role-approval",
        "sourceSha256": SOURCE_SHA, "donorSha256": sha(DONOR),
        "authority": "docs/specs/block-1/W1-wet-light.md",
        "ruler": "docs/specs/block-1/tools/palette_balance.py",
        "target": {"step": "B", "neutralPctMax": 65, "coolShareMin": 69,
                   "coolShareMax": 75, "fullBrightnessPctMaxExclusive": .5},
        "roleApproval": None, "passes": [],
        "prepare": {
            "seconds": round(time.monotonic() - started, 3),
            "fingerprint": relative(OUTPUT / "fingerprint-before.json"),
            "frozenFiles": relative(OUTPUT / "frozen-files-before.json"),
            "materialRoles": relative(OUTPUT / "material-roles.json"),
            "objectCount": len(snapshot["objects"]), "materialCount": len(roles["materials"]),
            "roleCounts": dict(sorted(counts.items())),
            "sourceFilesUnchanged": before == after,
            "render": "not run: step 0 inventory only; no variable pass before role approval",
        },
        "openReview": [
            "Claude must approve the material table and its shared-material exceptions before pass 1.",
            "README item 5 requires the in-game Bible to follow implementation, but its three files are outside W1 section 6. Request an explicit scope extension before runtime integration.",
        ],
    })
    print(json.dumps({"stage": "prepare", "objects": len(snapshot["objects"]),
                      "materials": len(roles["materials"]), "roleCounts": counts,
                      "sourceFilesUnchanged": True, "STOP": "Claude role approval required"}), flush=True)


def reviewed_roles():
    review_path = OUTPUT / "role-review-claude.json"
    review = json.loads(review_path.read_text())
    roles_path = OUTPUT / "material-roles.json"
    assert review["verdict"] == "APPROVED"
    assert review["reviewedSha256"] == sha(roles_path)
    assert review["reviewedSourceSha256"] == SOURCE_SHA
    roles = json.loads(roles_path.read_text())
    for material in roles["materials"]:
        if material["family"] in {"GlassTri", "Door dark glazing", "Study shelter glazing", "Shelter dark glass"}:
            material["proposedRole"] = "other"
    manifest = json.loads(MANIFEST.read_text())
    manifest["roleApproval"] = {"path": relative(review_path), "sha256": sha(review_path),
                                "reviewedTableSha256": sha(roles_path), "verdict": review["verdict"]}
    manifest["finalRoleTable"] = [{key: row[key] for key in ("name", "family", "objectCount", "proposedRole", "unused")}
                                for row in roles["materials"]]
    manifest["approvedExceptions"] = roles["proposedObjectExceptions"]
    manifest["approvalConstraints"] = review["approvalConstraints"]
    manifest["target"]["neutralPctMax"] = 55
    manifest["target"]["authorityUpdate"] = review["colourTargetUpdate"]
    write_json(MANIFEST, manifest)
    return roles, review


def verify_scene(scene, output_name):
    before = json.loads((OUTPUT / "fingerprint-before.json").read_text())
    after = fingerprint(scene)
    write_json(OUTPUT / output_name, after)
    differences = []
    if before["camera"] != after["camera"]:
        differences.append("camera")
    old = {obj["name"]: obj for obj in before["objects"]}
    new = {obj["name"]: obj for obj in after["objects"]}
    differences.extend(name for name in sorted(old.keys() | new.keys()) if old.get(name) != new.get(name))
    frozen = json.loads((OUTPUT / "frozen-files-before.json").read_text())
    if frozen_hashes() != frozen:
        differences.append("frozen source files")
    write_json(OUTPUT / "fingerprint-diff.json", {"differences": differences, "matches": not differences,
                                                 "ignored": ["materials", "light energy/color", "world", "render settings"]})
    if differences:
        raise RuntimeError(f"W1 STOP: frozen fingerprint mismatch: {differences}")


def recipe_module():
    sys.path.insert(0, str(Path(__file__).parent))
    import build_wet_blue_black_v4
    return build_wet_blue_black_v4


def author_materials(scene, roles, review):
    # C2/C4 clarification is required before the legacy glass function can run.
    if not any(item["id"] == "C8" for item in review["approvalConstraints"]):
        raise RuntimeError("Awaiting Claude C2/C4 clarification on existing non-Glass polygons")
    recipe = recipe_module()
    records = [row for row in roles["materials"] if not row["unused"]]
    initial_slots = {obj.name: [s.material.name if s.material else None for s in obj.material_slots]
                     for obj in scene.objects}
    keep = {}
    for name in ("Study curb", "Study pedestrian concrete"):
        keep[name] = bpy.data.materials[name].copy()
        keep[name].name = name + " (W1 keep)"
    for exception in roles["proposedObjectExceptions"]:
        obj = scene.objects[exception["object"]]
        if obj.type == "MESH" and obj.data.users > 1:
            obj.data = obj.data.copy()
        for slot in obj.material_slots:
            if slot.material and slot.material.name == exception["material"]:
                slot.material = keep[exception["material"]]
    changed_slots = {obj.name: [s.material.name if s.material else None for s in obj.material_slots]
                     for obj in scene.objects if initial_slots[obj.name] != [s.material.name if s.material else None for s in obj.material_slots]}
    assert set(changed_slots) == {row["object"] for row in roles["proposedObjectExceptions"]}
    assert all(len(changed_slots[name]) == len(initial_slots[name]) for name in changed_slots)
    write_json(OUTPUT / "exception-material-diff.json", {
        "count": len(changed_slots), "objects": {name: {"before": initial_slots[name], "after": slots}
                                                for name, slots in changed_slots.items()},
    })
    verify_scene(scene, "fingerprint-after-exceptions.json")

    # Extract the literal profile table from the preserved recipe, without duplicating its values.
    tree = ast.parse(Path(recipe.__file__).read_text())
    function = next(node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name == "author_facade_materials")
    profiles = ast.literal_eval(next(node.value for node in function.body if isinstance(node, ast.Assign)
                                     and any(isinstance(target, ast.Name) and target.id == "profiles" for target in node.targets)))
    settings = {"surfaces": {}, "facades": {}, "windowStates": {}, "glass": {}}
    for row in records:
        role, name = row["proposedRole"], row["name"]
        material = bpy.data.materials[name]
        if role in {"road", "sidewalk", "kerb"}:
            road = role == "road"
            color = (.008, .016, .027, 1) if road else (.022, .032, .043, 1)
            config = {"dark_color": color, "light_color": color,
                      "puddle_roughness": .055 if road else .08,
                      "base_roughness": .21 if road else .29,
                      "macro_scale": .32 if road else .28,
                      "micro_scale": 4.5 if road else 4.6,
                      "bump_strength": .07 if road else .065, "bump_distance": .018,
                      "coat_weight": .34 if road else .24}
            recipe.wet_surface_material(name, **config)
            settings["surfaces"][name] = config
        elif role == "facade":
            tint, strength, saturation, value, fallback, metallic = profiles[row["family"]]
            config = {"tint": tint, "tint_strength": strength, "saturation": saturation,
                      "value": value, "roughness_range": (.18, .48), "fallback_base": fallback,
                      "fallback_metallic": metallic, "coat_weight": .12}
            recipe.grade_source_material(name, **config)
            settings["facades"][name] = config
        elif role in {"signage-cyan", "threat-red", "practical"}:
            color = {"signage-cyan": (.018, .42, .58, 1), "threat-red": (.8, .012, .008, 1),
                     "practical": (1, .34, .075, 1)}[role]
            shader = recipe.active_shader(material)
            assert not shader.inputs["Emission Color"].is_linked, name
            shader.inputs["Emission Color"].default_value = color

    # Name adapter only: the preserved function's component/hash/size rules stay unchanged.
    # Restore every non-Glass polygon after that function so it cannot absorb the window role.
    for row in records:
        if row["proposedRole"] != "glass":
            continue
        source = bpy.data.materials[row["name"]]
        protected = {}
        for user in row["objects"]:
            obj = scene.objects[user["name"]]
            slots = {i for i, slot in enumerate(obj.material_slots) if slot.material == source}
            protected[obj.name] = [(p.index, p.material_index) for p in obj.data.polygons if p.material_index not in slots]
        original_lookup = recipe.existing_material
        try:
            recipe.existing_material = lambda name: source if name == "Glass" else original_lookup(name)
            settings["glass"][row["name"]] = recipe.assign_glass_window_variants()
        finally:
            recipe.existing_material = original_lookup
        for name, polygons in protected.items():
            for index, material_index in polygons:
                scene.objects[name].data.polygons[index].material_index = material_index
        preservation = {}
        for name, polygons in protected.items():
            obj = scene.objects[name]
            expected = [(index, obj.material_slots[slot].material.name) for index, slot in polygons]
            actual = [(index, obj.material_slots[obj.data.polygons[index].material_index].material.name)
                      for index, _ in polygons]
            assert actual == expected, name
            preservation[name] = {
                "polygonCountBefore": len(obj.data.polygons), "polygonCountAfter": len(obj.data.polygons),
                "glassPolygonCount": len(obj.data.polygons) - len(polygons),
                "nonGlassPolygonCountBefore": len(polygons), "nonGlassPolygonCountAfter": len(actual),
                "nonGlassAssignmentsSha256Before": hashlib.sha256(json.dumps(expected).encode()).hexdigest(),
                "nonGlassAssignmentsSha256After": hashlib.sha256(json.dumps(actual).encode()).hexdigest(),
                "unchanged": actual == expected,
            }
        settings["glass"][row["name"]]["nonGlassPreservation"] = preservation

    window_materials = {}
    for state, config in {
        "active": {"base_color": (.18, .040, .006, 1), "roughness": .16,
                   "emission_color": (1, .45, .15, 1), "emission_strength": 4,
                   "coat_weight": .10, "coat_roughness": .08},
        "dim": {"base_color": (.055, .018, .004, 1), "roughness": .20,
                "emission_color": (.72, .26, .055, 1), "emission_strength": .9,
                "coat_weight": .08, "coat_roughness": .10},
        "off": {"base_color": (.004, .012, .022, 1), "roughness": .14,
                "coat_weight": .16, "coat_roughness": .07},
    }.items():
        window_materials[state] = recipe.clear_principled_material(
            recipe.named_material("W1 window " + state), **config)
    source_names = {row["name"] for row in records if row["proposedRole"] == "window"}
    for obj in scene.objects:
        slots = [i for i, slot in enumerate(obj.material_slots) if slot.material and slot.material.name in source_names]
        if not slots:
            continue
        if obj.type == "MESH" and obj.data.users > 1:
            obj.data = obj.data.copy()
        bucket = int(hashlib.sha256(obj.name.encode()).hexdigest(), 16) % 100
        state = "active" if bucket < 15 else "dim" if bucket < 30 else "off"
        for index in slots:
            obj.material_slots[index].material = window_materials[state]
        settings["windowStates"][obj.name] = {"bucket": bucket, "state": state, "slots": slots}
    return settings


def curb_wet_mask():
    """Material-only coverage from the frozen pavement boundaries, in world metres."""
    segments = []
    for name in ('Transit sidewalk', 'Corner pedestrian apron', 'East pedestrian edge'):
        obj = bpy.context.scene.objects[name]
        def horizontal_height(face):
            heights = [(obj.matrix_world @ obj.data.vertices[i].co).z for i in face.vertices]
            return min(heights) if max(heights) - min(heights) < 1e-6 else -math.inf
        top = max(obj.data.polygons, key=horizontal_height)
        assert math.isfinite(horizontal_height(top)), name
        points = [tuple((obj.matrix_world @ obj.data.vertices[i].co)[:2]) for i in top.vertices]
        segments.extend(zip(points, points[1:] + points[:1]))
    points = np.asarray([point for segment in segments for point in segment])
    lower, upper = points.min(axis=0) - 3, points.max(axis=0) + 3
    size = 1024
    x, y = np.meshgrid(lower[0] + (np.arange(size) + .5) / size * (upper[0] - lower[0]),
                       lower[1] + (np.arange(size) + .5) / size * (upper[1] - lower[1]))
    distance2 = np.full((size, size), np.inf)
    for a, b in segments:
        dx, dy = b[0] - a[0], b[1] - a[1]
        if dx * dx + dy * dy < 1e-12:
            continue
        t = np.clip(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1)
        distance2 = np.minimum(distance2, (x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2)
    # A smooth falloff, not a thresholded puddle outline or painted light source.
    wet = np.exp(-distance2 / (2 * .85 ** 2)).astype(np.float32)
    assert np.isfinite(wet).all() and wet.min() < .01 and wet.max() > .99
    rgba = np.ones((size, size, 4), dtype=np.float32)
    rgba[:, :, :3] = wet[:, :, None]
    image = bpy.data.images.get('W1 curb wet coverage')
    if image is None:
        image = bpy.data.images.new('W1 curb wet coverage', width=size, height=size, float_buffer=True)
    image.colorspace_settings.name = 'Non-Color'
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    return image, lower, upper


def localize_wet_surfaces(records):
    """Deus correction 2026-10-19: local wet patches, no continuous clear coat.

    Keep the reviewed roles, source geometry and noise coordinates.
    Keep a soft reflection lobe rather than a bright outline around each wet patch.
    """
    changes = {}
    wet_image, lower, upper = curb_wet_mask()
    for row in records:
        role, name = row["proposedRole"], row["name"]
        if role not in {"road", "sidewalk", "kerb"} or not row["objectCount"]:
            continue
        material = bpy.data.materials[name]
        nodes, links = material.node_tree.nodes, material.node_tree.links
        shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
        macro = next(node for node in nodes if node.type == "TEX_NOISE"
                     and abs(node.inputs["Scale"].default_value - (.32 if role == "road" else .28)) < 1e-6)
        roughness_add = shader.inputs["Roughness"].links[0].from_node
        ramp_node = roughness_add.inputs[0].links[0].from_node
        if ramp_node.type == 'MIX_RGB':
            ramp_node = ramp_node.inputs[2].links[0].from_node
        ramp = ramp_node.color_ramp
        road = role == "road"
        wet, dry = (.23, .46) if road else (.26, .54)
        stops = [(0.18, wet), (0.30, wet), (0.68, dry), (0.82, dry)]
        assert len(ramp.elements) == len(stops)
        ramp.interpolation = 'EASE'
        for element, (position, roughness) in zip(ramp.elements, stops):
            element.position = position
            element.color = (roughness, roughness, roughness, 1)
        coat = nodes.get("W1 local wet coat") or nodes.new("ShaderNodeMapRange")
        coat.name = "W1 local wet coat"
        coat.clamp = True
        coat.interpolation_type = "SMOOTHERSTEP"
        coat.inputs["From Min"].default_value = .25
        coat.inputs["From Max"].default_value = .68
        coat.inputs["To Min"].default_value = .025 if road else .015
        coat.inputs["To Max"].default_value = 0
        links.new(macro.outputs["Fac"], coat.inputs["Value"])
        links.new(coat.outputs["Result"], shader.inputs["Coat Weight"])
        shader.inputs["Coat Roughness"].default_value = wet
        specular = nodes.get("W1 local wet specular") or nodes.new("ShaderNodeMapRange")
        specular.name = "W1 local wet specular"
        specular.clamp = True
        specular.interpolation_type = "SMOOTHERSTEP"
        specular.inputs["From Min"].default_value = .25
        specular.inputs["From Max"].default_value = .68
        specular.inputs["To Min"].default_value = .28
        specular.inputs["To Max"].default_value = .08 if road else .10
        links.new(macro.outputs["Fac"], specular.inputs["Value"])
        links.new(specular.outputs["Result"], shader.inputs["Specular IOR Level"])
        geometry = next(node for node in nodes if node.type == 'NEW_GEOMETRY')
        def node_for(name, node_type):
            node = nodes.get(name) or nodes.new(node_type)
            node.name = name
            return node
        offset = node_for('W1 curb origin', 'ShaderNodeVectorMath'); offset.operation = 'SUBTRACT'
        offset.inputs[1].default_value = (*lower, 0)
        normalize = node_for('W1 curb coordinates', 'ShaderNodeVectorMath'); normalize.operation = 'DIVIDE'
        normalize.inputs[1].default_value = (*(upper - lower), 1)
        coverage = node_for('W1 curb wet coverage', 'ShaderNodeTexImage'); coverage.image = wet_image
        coverage.name = 'W1 curb wet coverage'; coverage.extension = 'CLIP'
        links.new(geometry.outputs['Position'], offset.inputs[0])
        links.new(offset.outputs['Vector'], normalize.inputs[0])
        links.new(normalize.outputs['Vector'], coverage.inputs['Vector'])
        for source, target in ((coat.outputs['Result'], 'Coat Weight'),
                               (specular.outputs['Result'], 'Specular IOR Level')):
            weight = node_for('W1 curb ' + target, 'ShaderNodeMath'); weight.operation = 'MULTIPLY'
            links.new(source, weight.inputs[0]); links.new(coverage.outputs['Color'], weight.inputs[1])
            links.new(weight.outputs[0], shader.inputs[target])
        blend = node_for('W1 curb roughness', 'ShaderNodeMixRGB')
        blend.inputs[1].default_value = (dry, dry, dry, 1)
        links.new(coverage.outputs['Color'], blend.inputs[0])
        links.new(ramp_node.outputs['Color'], blend.inputs[2])
        links.new(blend.outputs['Color'], roughness_add.inputs[0])
        base_mix = shader.inputs["Base Color"].links[0].from_node
        base_ramp = base_mix.inputs[1].links[0].from_node.color_ramp
        base_color = tuple(value * (.55 if road else .7) for value in
                           ((.008, .016, .027) if road else (.022, .032, .043)))
        for element in base_ramp.elements:
            element.color = (*base_color, 1)
        changes[name] = {"role": role, "wetRoughness": wet, "baseRoughness": dry,
                         "roughnessStops": stops, "coatWeightRange": [coat.inputs["To Min"].default_value, 0],
                         "coatMaskNoiseRange": [.25, .68],
                         "specularRange": [.28, specular.inputs["To Max"].default_value],
                         "wetCoverage": {"source": "frozen pavement boundaries", "sigmaMetres": .85,
                                         "packedMaskSize": 1024, "bounds": [lower.tolist(), upper.tolist()]},
                         "baseColor": base_color}
    return changes


def light_values(scene):
    return {obj.name: {"watts": obj.data.energy, "color": list(obj.data.color)}
            for obj in scene.objects if obj.type == "LIGHT"}


def set_lights(scene, args):
    counts = Counter()
    for obj in scene.objects:
        if obj.type != "LIGHT":
            continue
        if obj.name == "Sky":
            group, watts, color = "sky", 4700, (.38, .57, .90)
        elif obj.name == "Sky return":
            group, watts, color = "fill", 2400, (.22, .43, .72)
        elif obj.name.startswith("Street practical"):
            group, watts, color = "lamp", 45, ((1, .70, .43) if args.practical_white else (1, .46, .17))
        elif obj.name.endswith(" downlight"):
            group, watts, color = "door", 32, ((1, .76, .52) if args.practical_white else (1, .38, .10))
        else:
            raise RuntimeError(f"W1 stop: unclassified light {obj.name}")
        factor = getattr(args, "k_" + group)
        if not .25 <= factor <= 4:
            raise ValueError(f"k_{group} outside W1 range")
        obj.data.energy = watts * factor
        obj.data.color = color
        counts[group] += 1
    assert counts == {"sky": 1, "fill": 1, "lamp": 5, "door": 3}
    assert .2 <= args.k_world <= .6
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (.018, .05, .12, 1)
    background.inputs["Strength"].default_value = args.k_world
    return {**{key: getattr(args, key) for key in ("k_sky", "k_fill", "k_lamp", "k_door", "k_world")},
            "practicalWhite": args.practical_white}


def preview(scene, folder):
    preferences = bpy.context.preferences.addons["cycles"].preferences
    preferences.compute_device_type = "METAL"
    preferences.get_devices()
    metal = [device for device in preferences.devices if device.type == "METAL"]
    if not metal:
        raise RuntimeError("W1 stop: Cycles Metal is unavailable; no silent CPU fallback")
    for device in preferences.devices:
        device.use = device.type == "METAL"
    scene.cycles.device = "GPU"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    assert (scene.render.resolution_x, scene.render.resolution_y) == (1586, 992)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(folder / "frame.png")
    started = time.monotonic()
    bpy.ops.render.render(write_still=True)
    seconds = time.monotonic() - started
    ruler = ROOT / "docs/specs/block-1/tools/palette_balance.py"
    command = ["/opt/homebrew/bin/uv", "run", "--with", "pillow", "--with", "numpy", "python", "-I"]
    metrics = json.loads(subprocess.check_output([*command, str(ruler), scene.render.filepath], text=True))
    clipping = "import sys,json,numpy as np;from PIL import Image;a=np.asarray(Image.open(sys.argv[1]).convert('RGB'));print(json.dumps({'fullBrightnessPct':float((a.max(axis=2)==255).mean()*100)}))"
    metrics.update(json.loads(subprocess.check_output([*command, "-c", clipping, scene.render.filepath], text=True)))
    return {"image": relative(folder / "frame.png"), "imageSha256": sha(folder / "frame.png"),
            "width": 1586, "height": 992, "samples": 48, "seconds": round(seconds, 3),
            "devices": [device.name for device in metal], "metrics": metrics}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stage", choices=["prepare", "materials", "surface-correction", "light", "render-settings", "verify"], required=True)
    parser.add_argument("--pass-id")
    for key in ("sky", "fill", "lamp", "door"):
        parser.add_argument("--k-" + key, type=float, default=1)
    parser.add_argument("--k-world", type=float, default=.48)
    parser.add_argument("--exposure", type=float, default=.15)
    parser.add_argument("--practical-white", action="store_true",
                        help="Deus yellow-light correction: use accepted warm-white practical colours")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if args.stage == "prepare":
        return prepare()
    assert bpy.app.version[:3] == (5, 0, 1)
    roles, review = reviewed_roles()
    if args.stage == "materials":
        scene, _ = prepare_scene()
    else:
        bpy.ops.wm.open_mainfile(filepath=str(OUTPUT / "wet.blend"))
        scene = bpy.context.scene
    verify_scene(scene, "fingerprint-current.json")
    if args.stage == "verify":
        verify_scene(scene, "fingerprint-after.json")
        print("W1_FINGERPRINT_MATCH", flush=True)
        return
    if not args.pass_id or not re.fullmatch(r"[a-z0-9-]+", args.pass_id):
        raise ValueError("Each pass needs an explicit lowercase --pass-id")
    folder = OUTPUT / "passes" / args.pass_id
    folder.mkdir(parents=True, exist_ok=False)
    record = {"id": args.pass_id, "stage": args.stage, "status": "running"}
    if args.stage == "materials":
        record["variables"] = author_materials(scene, roles, review)
    elif args.stage == "surface-correction":
        record["variables"] = localize_wet_surfaces(roles["materials"])
    elif args.stage == "light":
        record["variables"] = set_lights(scene, args)
    else:
        assert .15 <= args.exposure <= 1.2
        scene.render.engine = "CYCLES"
        scene.cycles.samples = 256
        scene.cycles.use_adaptive_sampling = True
        scene.cycles.adaptive_threshold = .01
        scene.cycles.use_denoising = True
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
        scene.view_settings.exposure = args.exposure
        record["variables"] = {"samples": 256, "adaptiveThreshold": .01, "look": scene.view_settings.look,
                               "exposure": args.exposure}
    verify_scene(scene, "fingerprint-after.json")
    record["lights"] = light_values(scene)
    record["exposure"] = scene.view_settings.exposure
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT / "wet.blend"))
    record["wetSourceSha256"] = sha(OUTPUT / "wet.blend")
    manifest = json.loads(MANIFEST.read_text())
    manifest["passes"].append(record)
    manifest["stage"] = args.stage
    manifest["status"] = "rendering"
    write_json(MANIFEST, manifest)
    record["render"] = preview(scene, folder)
    record["status"] = "measured"
    manifest["status"] = "pass-measured-awaiting-inspection"
    write_json(MANIFEST, manifest)
    write_json(folder / "pass.json", record)
    print("W1_PASS " + json.dumps({"id": args.pass_id, **record["render"]}), flush=True)


if __name__ == "__main__":
    main()
