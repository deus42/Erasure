"""Build in-place MPFB2 actors. blender -b -P this_file -- naila guard

For a single export: blender -b -P this_file -- --only auditor --report-dir output/e2-2/build

With no arguments rebuild only the original E0 trio. Install the CC0 packs
from tmp/3d-sources/mpfb in MPFB's user data directory before exporting.
"""
import argparse
import glob
import json
import math
import os
import sys
from pathlib import Path

import addon_utils
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "godot-app/assets/cast"
HEIGHT = 1.76
FPS = 30

for extension in ("mpfb", "moveset"):
    module = "bl_ext.blender_org." + extension
    if not addon_utils.check(module)[1]:
        addon_utils.enable(module, default_set=False)

from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.locationservice import LocationService
from bl_ext.blender_org import moveset

DATA = LocationService.get_user_data()
CUTOUT = ("hair", "eyebrows")
WIRE_FRAMES = "spamrakuen_sagerfrogs_glasses_03"
AUDIT_SUIT = "toigo_male_double-breasted_suit"


# Match the Reference 2 wardrobe and morphs without executing the sprite generator.
def character(gender, age, muscle, weight, asian, skin, hair, suit, boots, tint):
    return {
        "macro": dict(gender=gender, age=age, muscle=muscle, weight=weight, height=0.52,
                      proportions=0.46, race=dict(asian=asian, caucasian=1-asian, african=0.0)),
        "skin": skin,
        "parts": [("eyes", "low-poly"), ("eyebrows", "eyebrow003"), ("hair", hair),
                  ("clothes", suit), ("clothes", boots)],
        "tint": {hair: (0.22, 0.18, (1, 1, 1)), suit: tint,
                 boots: (0.25, 0.32, (1, 1, 1)), "eyebrow003": (0.2, 0.18, (1, 1, 1))},
    }


CAST = {
    "hero": character(1., .45, .34, .24, .78, "young_asian_male", "short04",
                      "male_casualsuit01", "toigo_ankle_boots_male", (.26, .36, (.84, .93, 1.))),
    "lira": character(0., .42, .28, .22, .85, "young_asian_female", "rehmanpolanski_hair_bun_brown",
                      "toigo_female_double-breasted_suit", "toigo_ankle_boots_female",
                      (.3, .85, (.62, 1., .77))),
    "ban": character(1., .62, .44, .42, .85, "middleage_asian_male", "short02",
                     "male_casualsuit05", "toigo_ankle_boots_male", (.55, .42, (1., .88, .7))),
    "naila": character(0., .39, .33, .29, .91, "young_asian_female", "toigo_blunt_bob",
                       "toigo_female_suit_2", "toigo_ankle_boots_female", (.025, .48, (.64, .82, .72))),
    "guard": character(0., .42, .37, .24, .93, "young_asian_female", "rehmanpolanski_hair_bun_brown",
                       "toigo_female_double-breasted_suit", "toigo_ankle_boots_female",
                       (.09, .54, (.54, .72, 1.))),
    "storekeeper": character(1., .72, .45, .54, .96, "middleage_asian_male", "short02",
                             "male_casualsuit05", "toigo_ankle_boots_male", (.19, .75, (.92, 1., .78))),
    "auditor": character(1., .59, .34, .37, .98, "middleage_asian_male", "short04",
                         AUDIT_SUIT, "shoes04", (.04, .86, (.95, .98, 1.))),
}
CAST["auditor"]["parts"].insert(3, ("clothes", WIRE_FRAMES))
CAST["auditor"]["tint"][WIRE_FRAMES] = (0., .52, (.88, .95, 1.))


def reset_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    for coll in (bpy.data.meshes, bpy.data.armatures, bpy.data.actions, bpy.data.materials, bpy.data.images):
        for item in list(coll):
            coll.remove(item)
    bpy.context.scene.render.fps = FPS


def asset(kind, name, ext):
    files = sorted(glob.glob(os.path.join(DATA, kind, name, "*." + ext)))
    if not files:
        raise RuntimeError(f"asset not found: {kind}/{name} (*.{ext})")
    exact = [f for f in files if os.path.basename(f) == f"{name}.{ext}"]
    return (exact or files)[0]


def mhmat_texture(path, key):
    """Return the absolute texture path declared as `key` in a .mhmat file."""
    with open(path) as fh:
        for line in fh:
            bits = line.strip().split(None, 1)
            if len(bits) == 2 and bits[0] == key:
                full = os.path.normpath(os.path.join(os.path.dirname(path), bits[1]))
                if os.path.exists(full):
                    return full
    return None


def load_pixels(path, data=False):
    img = bpy.data.images.load(path, check_existing=False)
    if data:
        img.colorspace_settings.name = "Non-Color"
    w, h = img.size
    if not w or not h:
        raise ValueError(f"Unreadable MPFB map {path}")
    sources[os.path.relpath(path, DATA)] = [w, h]
    a = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    bpy.data.images.remove(img)
    return a.reshape(h, w, 4)


def packed_image(name, arr, non_color=False):
    h, w = arr.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=True)
    if non_color:
        img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(np.ascontiguousarray(arr, dtype=np.float32).ravel())
    img.file_format = "PNG"
    img.pack()
    return img


def tinted(arr, sat, value, tint):
    rgb = arr[..., :3]
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    lum = (lin * np.array([0.2126, 0.7152, 0.0722])).sum(-1, keepdims=True)
    lin = np.clip((lum + (lin - lum) * sat) * value * np.array(tint), 0, 1)
    out = arr.copy()
    out[..., :3] = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - 0.055)
    return out


def audit_tailoring(arr, tint):
    """Keep the woven texture. The shirt and tie use separate islands on Toigo's atlas."""
    cloth = tinted(arr, *tint)
    h, w = arr.shape[:2]
    # UV origin at lower left. Keep the tie charcoal even where its pattern is pale.
    shirt = np.s_[round(.82*h):round(.94*h), round(.43*w):round(.77*w)]
    tie = np.s_[round(.698*h):round(.82*h), round(.48*w):round(.56*w)]
    cloth[shirt] = tinted(arr[shirt], 0., 1.05, (.70, .87, 1.))
    cloth[tie] = tinted(arr[tie], 0., .09, (.71, .82, 1.))
    return cloth


def make_material(name, albedo=None, normal=None, cutout=False, color=(0.5, 0.5, 0.5), rough=0.7):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = 0.0
    p.inputs["Specular IOR Level"].default_value = 0.3
    p.inputs["Base Color"].default_value = (*color, 1)
    if albedo is not None:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = albedo
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
        if cutout:
            # "alpha > threshold" is exported as glTF alphaMode MASK (no sorting problems)
            gt = nt.nodes.new("ShaderNodeMath")
            gt.operation = "GREATER_THAN"
            gt.inputs[1].default_value = 0.35
            nt.links.new(t.outputs["Alpha"], gt.inputs[0])
            nt.links.new(gt.outputs[0], p.inputs["Alpha"])
    if normal is not None:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = normal
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(t.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs[0], p.inputs["Normal"])
    m.use_backface_culling = not cutout
    return m


def build_body(cfg):
    macro = cfg["macro"] | {"cupsize": 0.45, "firmness": 0.5}
    body = HumanService.create_human(macro_detail_dict=macro)
    rig = HumanService.add_builtin_rig(body, "mixamo")
    rig.name = "Skeleton"
    parts = []
    for kind, name in cfg["parts"]:
        before = set(bpy.data.objects)
        HumanService.add_mhclo_asset(asset(kind, name, "mhclo"), body, asset_type=kind.capitalize(),
                                     subdiv_levels=0, set_up_rigging=True, material_type="GAMEENGINE")
        new = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
        if not new:
            raise RuntimeError(f"asset did not create a mesh: {name}")
        parts.append((kind, name, new[0]))
    return body, rig, parts


def dress(cid, cfg, body, parts):
    skin_mat = asset("skins", cfg["skin"], "mhmat")
    tex = mhmat_texture(skin_mat, "diffuseTexture")
    body.data.materials.clear()
    body.data.materials.append(make_material(f"{cid}_skin", packed_image(f"{cid}_skin", load_pixels(tex)),
                                             rough=0.55))
    for kind, name, obj in parts:
        albedo = normal = None
        if kind == "eyes":
            candidates = sorted(glob.glob(os.path.join(DATA, "eyes", "materials", "*brown*.png")))
            if not candidates:
                candidates = sorted(glob.glob(os.path.join(DATA, "eyes", "materials", "*.png")))
            if candidates:
                albedo = packed_image(f"{cid}_eyes", load_pixels(candidates[0]))
            mat = make_material(f"{cid}_eyes", albedo, cutout=True, color=(0.05, 0.03, 0.02), rough=0.25)
        else:
            mhmat = asset(kind, name, "mhmat")
            dpath = mhmat_texture(mhmat, "diffuseTexture")
            npath = mhmat_texture(mhmat, "normalmapTexture")
            if dpath:
                arr = load_pixels(dpath)
                if name == AUDIT_SUIT:
                    arr = audit_tailoring(arr, cfg["tint"][name])
                elif name in cfg["tint"]:
                    arr = tinted(arr, *cfg["tint"][name])
                albedo = packed_image(f"{cid}_{name}", arr)
            if npath:
                normal = packed_image(f"{cid}_{name}_n", load_pixels(npath, data=True), non_color=True)
            # The glasses atlas stores the lenses at 20% alpha. Keep the eyes clear
            # without a second, sorted transparent surface over the eye cutouts.
            mat = make_material(f"{cid}_{name}", albedo, normal, cutout=kind in CUTOUT or name == WIRE_FRAMES,
                                rough=.28 if name == WIRE_FRAMES else .5 if kind == "hair" else .75)
        obj.data.materials.clear()
        obj.data.materials.append(mat)


def freeze_mesh(obj):
    """Apply shape keys and every modifier except the armature, so glTF gets final geometry."""
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    if obj.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    for mod in list(obj.modifiers):
        if mod.type == "ARMATURE":
            continue
        if mod.type == "MASK":
            bpy.ops.object.modifier_apply(modifier=mod.name)
        else:
            obj.modifiers.remove(mod)


def vertical_range(objects):
    graph = bpy.context.evaluated_depsgraph_get()
    lo, hi = math.inf, -math.inf
    for obj in objects:
        evaluated = obj.evaluated_get(graph)
        vertices = evaluated.data.vertices
        points = np.empty((len(vertices), 3), dtype=np.float32)
        vertices.foreach_get("co", points.ravel())
        row = np.array(evaluated.matrix_world[2])
        heights = points @ row[:3] + row[3]
        lo, hi = min(lo, float(heights.min())), max(hi, float(heights.max()))
    return lo, hi


def gesture(rig, phase):
    # A two-beat hand gesture and nod, on top of the breathing cycle.
    pulse = math.sin(phase)**2 * (0.78 + 0.22 * math.sin(3 * phase))
    for name, angle in (("RightArm", -14 * pulse), ("RightForeArm", -48 * pulse),
                        ("Head", 4 * math.sin(4 * phase))):
        bone = rig.pose.bones["mixamorig:" + name]
        axis = bone.matrix.to_quaternion().inverted() @ Vector((1, 0, 0))
        bone.rotation_quaternion = bone.rotation_quaternion @ Quaternion(axis, math.radians(angle))


def uniform_details(actor, rig):
    """Fit the rain collar and peaked service cap to the MPFB rest skeleton.

    Rings are in millimetres relative to the neck/head joint, facing -Y.
    Rigid weights keep the cap, visor and shield together during the nod.
    """
    pieces = []

    def fit(bone, name, color, rings, rough=.6):
        joint = "mixamorig:" + bone
        pivot = rig.data.bones[joint].head_local
        count = 32
        vertices, faces = [], []
        for z, rx, ry, offset, tilt in rings:
            for i in range(count):
                angle = math.tau * i / count
                x, y = math.sin(angle), -math.cos(angle)
                vertices.append(pivot + Vector((x * rx, offset + y * ry, z - y * tilt)) * .001)
        for base in range(0, len(vertices) - count, count):
            for i in range(count):
                j = (i + 1) % count
                faces.append((base+i, base+j, base+j+count, base+i+count))
        faces.extend([tuple(reversed(range(count))), tuple(range(len(vertices)-count, len(vertices)))])
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        obj = bpy.data.objects.new(actor + "_" + name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = rig
        obj.modifiers.new("Armature", "ARMATURE").object = rig
        obj.vertex_groups.new(name=joint).add(list(range(len(vertices))), 1., "REPLACE")
        mesh.materials.append(make_material(obj.name, color=color, rough=rough))
        pieces.append(obj)

    if actor == "guard":
        navy = (.022, .032, .05)
        fit("Head", "cap", navy, [(102, 80, 95, -7, 7), (134, 83, 99, -7, 10),
                                  (154, 110, 125, -10, 13), (175, 103, 116, -10, 18),
                                  (192, 75, 92, -10, 8), (195, 22, 38, -10, 2)])
        fit("Head", "visor", (.009, .013, .02), [(95, 78, 64, -91, -12),
                                                  (100, 79, 65, -91, -12)], .29)
        fit("Head", "braid", (.46, .32, .12), [(112, 82, 98, -7, 8), (116, 82, 98, -7, 8)])
        fit("Head", "shield", (.62, .55, .36), [(146, 3, 5, -131, 0), (162, 17, 7, -135, 0),
                                                 (182, 16, 5, -133, 0)], .32)
    elif actor == "naila":
        fit("Neck", "storm_collar", (.055, .074, .063), [(-29, 105, 84, -19, -11),
                                                          (41, 90, 81, -17, -19),
                                                          (47, 86, 79, -17, -19)])
        fit("Neck", "piping", (.21, .24, .2), [(36, 93, 84, -17, -19), (40, 93, 84, -17, -19)])
    return pieces


def animate(rig, meshes, shoes):
    char = moveset.new_char(rig)
    run = moveset.library()["actions"]["run"]
    moveset.take_lib(char, run["action"], run["params"])
    char["actions"]["run"].update(cadence=150, stride=.88, arm_pump=25, lean_add=4)
    solver = moveset.retarget.Retarget(rig)
    hips = rig.pose.bones[solver.rig["hips"]]
    bones = [rig.pose.bones[n] for n in solver.bones]
    for bone in bones:
        bone.rotation_mode = "QUATERNION"
    sample = moveset.core.sample_clip
    lookup = moveset.lookup_for(char)
    idle = sample(char, "normal", "idle", lookup, FPS)
    solver.pose(idle["frames"][0])
    low, high = vertical_range(meshes)
    scale = HEIGHT / (high - low)
    solver.rest()
    # Bake the common scale into the bind geometry and rest skeleton, keeping a unit root.
    bpy.context.view_layer.update()
    transform = Matrix.Scale(scale, 4)
    for obj in meshes:
        obj.data.transform(transform @ obj.matrix_world)
        obj.matrix_parent_inverse.identity()
        obj.matrix_basis.identity()
    rig.data.transform(transform @ rig.matrix_world)
    rig.matrix_world = Matrix.Identity(4)
    bpy.context.view_layer.update()
    solver = moveset.retarget.Retarget(rig)
    lift = hips.bone.matrix_local.to_3x3().inverted() @ Vector((0, 0, 1))
    actions = []
    summary = {}
    for name, mode in (("Idle", "idle"), ("Walk", "walk"), ("Jog", "run"), ("Talk", "idle")):
        clip = sample(char, "normal", mode, lookup, FPS)
        frames = clip["frames"]
        action = bpy.data.actions.new(name)
        action.use_fake_user = True
        rig.animation_data_create().action = action
        previous = {}
        soles = []
        for i, frame in enumerate(frames + frames[:1]):
            solver.pose(frame)
            bpy.context.view_layer.update()
            if name == "Talk":
                gesture(rig, math.tau * i / len(frames))
            # The rig solver uses bare toes. Rebase the hip for the actual boot sole,
            # retaining the airborne phase of a jog.
            floor, _ = vertical_range([shoes])
            soles.append(floor)
            for bone in bones:
                q = bone.rotation_quaternion
                if bone.name in previous and q.dot(previous[bone.name]) < 0:
                    q.negate()
                previous[bone.name] = q.copy()
                bone.keyframe_insert("rotation_quaternion", frame=i + 1)
            hips.keyframe_insert("location", frame=i + 1)
        baseline = min(soles)
        for curve in moveset.retarget.action_fcurves(action, rig):
            if curve.data_path == hips.path_from_id("location"):
                for point, floor in zip(curve.keyframe_points, soles, strict=True):
                    correction = min(floor, baseline + .012) if name == "Jog" else floor
                    point.co.y -= correction * lift[curve.array_index]
                curve.update()
        summary[name] = dict(frames=len(frames) + 1, seconds=len(frames) / FPS,
                             max_lift_m=max(0, max(soles)-baseline-.012) if name == "Jog" else 0)
        actions.append(action)
        rig.animation_data.action = None
    solver.rest()
    for action in actions:
        track = rig.animation_data.nla_tracks.new()
        track.name = action.name
        track.strips.new(action.name, 1, action)
    return summary


def build(actor, config):
    reset_scene()
    body, rig, parts = build_body(config)
    dress(actor, config, body, parts)
    body.name = actor + "_body"
    meshes = [body]
    for kind, name, obj in parts:
        obj.name = actor + "_" + name.replace("-", "_")
        meshes.append(obj)
    for obj in meshes:
        freeze_mesh(obj)
    shoes = meshes[-1]
    meshes.extend(uniform_details(actor, rig))
    clips = animate(rig, meshes, shoes)
    bpy.context.scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in [rig] + meshes:
        obj.select_set(True)
    result = bpy.ops.export_scene.gltf(
        filepath=str(OUT / (actor + ".glb")), export_format="GLB", use_selection=True,
        export_yup=True, export_animations=True, export_animation_mode="NLA_TRACKS",
        export_anim_slide_to_zero=True, export_force_sampling=True, export_optimize_animation_size=False,
        export_skins=True, export_morph=False, export_influence_nb=8,
        export_cameras=False, export_lights=False, export_extras=False)
    if result != {"FINISHED"}:
        raise RuntimeError(f"Export failed for {actor}")
    print(actor, clips, flush=True)
    return clips


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("actors", nargs="*", metavar="ACTOR")
    parser.add_argument("--only", choices=CAST, help="Build just this actor, skipping the default trio")
    parser.add_argument("--report-dir", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    if args.only and args.actors:
        parser.error("--only cannot be combined with positional actors")
    actors = [args.only] if args.only else args.actors or ["hero", "lira", "ban"]
    for actor in actors:
        if actor not in CAST:
            parser.error(f"unknown actor: {actor}")
    if "auditor" in actors:
        wave = "e2-2"
    elif "storekeeper" in actors:
        wave = "e1-3a"
    else:
        wave = "e1-2" if {"guard", "naila"}.intersection(actors) else "e0-1"
    qa = args.report_dir or ROOT / "output" / wave / "build"
    OUT.mkdir(exist_ok=True, parents=True)
    qa.mkdir(exist_ok=True, parents=True)
    report = {key: build(key, CAST[key]) for key in actors}
    (qa / "cast.json").write_text(json.dumps(report, indent=2))
    (qa / "cast-textures.json").write_text(json.dumps(sources, indent=2))


sources = {}
if __name__ == "__main__":
    main()
