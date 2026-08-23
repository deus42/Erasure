"""Render one lighting-state runtime plate from the unified calm2 master.

Usage: blender --background calm2.blend --python state_plate.py -- <state> [scale] [samples]
In-memory transforms only (never saved). Presence hidden: the game populates live.
"""
import json
import os
import sys

import bpy

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
STATE = ARGS[0] if ARGS else "blue-hour"
SCALE = float(ARGS[1]) if len(ARGS) > 1 else 1.0
SAMPLES = int(ARGS[2]) if len(ARGS) > 2 else 96

OUT_DIR = "/Users/deus/Projects/The Getaway/art/blender/get205/.generated/reference-native-v6/states"
CAM_JSON = "/Users/deus/Projects/The Getaway/art/references/get205/.generated/mockups/v6-plate-camera.json"

P = {
    "blue-hour": dict(lit_prob=None, strength=None, pools=1.0, fills=1.0, fill_warm=None,
                      reds=1.0, spills=1.0, atmosphere=1.0, world=None, ring=1.0, citypools=1.0),
    "dusk": dict(lit_prob=0.60, strength=1.5, pools=1.35, fills=1.45, fill_warm=(1.0, 0.92, 0.82),
                 reds=1.0, spills=1.0, atmosphere=0.7, world=(1.9, (1.0, 0.80, 0.62)), ring=1.1, citypools=1.15),
    "curfew": dict(lit_prob=0.22, strength=1.1, pools=0.55, fills=0.6, fill_warm=None,
                   reds=1.5, spills=0.8, atmosphere=1.5, world=None, ring=0.45, citypools=0.8),
}[STATE]


def find_principled(mat):
    for n in mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            return n
    return None


warm = bpy.data.materials.get("GET205 V6 source windows warm clustered")
if warm and P["lit_prob"] is not None:
    changed = 0
    for n in warm.node_tree.nodes:
        if n.type == "MATH" and n.operation == "LESS_THAN" and 0.3 <= n.inputs[1].default_value <= 0.7:
            n.inputs[1].default_value = P["lit_prob"]
            changed += 1
        if n.type == "MATH" and n.operation == "MULTIPLY" and 1.2 <= n.inputs[1].default_value <= 1.5:
            n.inputs[1].default_value = P["strength"]
            changed += 1
    print("warm regate nodes:", changed)

for o in bpy.data.objects:
    if o.type != "LIGHT":
        continue
    n = o.name
    if n.startswith("GET205 V6 warm pool"):
        o.data.energy *= P["pools"]
    elif "blue fill" in n:
        o.data.energy *= P["fills"]
        if P["fill_warm"]:
            o.data.color = P["fill_warm"]
    elif n.startswith("GET205 V6 gate threat"):
        o.data.energy *= P["reds"]
    elif n.startswith("GET205 V6 device spill"):
        o.data.energy *= P["spills"]
    elif "plaza pool" in n or "perimeter pool" in n or "street pool" in n or "grid pool" in n:
        o.data.energy *= P["citypools"]

ring_mats = 0
for m in bpy.data.materials:
    if m.name.startswith(("CITY.", "BD.")) and "ads" not in m.name.lower() and m.use_nodes:
        pn = find_principled(m)
        if pn and pn.inputs.get("Emission Strength") and pn.inputs["Emission Strength"].default_value > 0.02:
            pn.inputs["Emission Strength"].default_value *= P["ring"]
            ring_mats += 1
print("ring window mats scaled:", ring_mats)

atm = bpy.data.collections.get("GET205_V6_SOURCE_HERO_ATMOSPHERE")
if atm and P["atmosphere"] != 1.0:
    for o in atm.objects:
        for slot in o.material_slots:
            m = slot.material
            if m and m.use_nodes:
                pn = find_principled(m)
                if pn and pn.inputs.get("Alpha"):
                    pn.inputs["Alpha"].default_value = min(1.0, pn.inputs["Alpha"].default_value * P["atmosphere"])

if P["world"] and bpy.context.scene.world and bpy.context.scene.world.use_nodes:
    for n in bpy.context.scene.world.node_tree.nodes:
        if n.type == "BACKGROUND":
            n.inputs["Strength"].default_value *= P["world"][0]
            if not n.inputs["Color"].is_linked:
                n.inputs["Color"].default_value = (*P["world"][1], 1.0)
            print("world lifted")
            break

pres = bpy.data.collections.get("GET205_V6_PHASE_A_PRESENCE")
if pres:
    pres.hide_render = True

for o in bpy.data.objects:
    if ".raw-source-" in o.name:
        o.hide_render = True

rec = json.load(open(CAM_JSON))
scene = bpy.context.scene
cam_data = bpy.data.cameras.new("v6 state plate cam data")
cam_data.type = "ORTHO"
cam_data.clip_end = 3000.0
cam_data.ortho_scale = rec["ortho_scale"]
cam = bpy.data.objects.new("v6 state plate cam", cam_data)
scene.collection.objects.link(cam)
cam.location = rec["cam_location"]
cam.rotation_euler = rec["cam_rotation_euler"]
cam.scale = rec["cam_scale"]
scene.camera = cam

try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
    print("render device: METAL GPU")
except Exception as e:
    print("GPU setup failed, CPU fallback:", e)

scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.image_settings.color_mode = "RGBA"
scene.render.resolution_x = int(rec["full_resolution"][0] * SCALE)
scene.render.resolution_y = int(rec["full_resolution"][1] * SCALE)
scene.render.resolution_percentage = 100
os.makedirs(OUT_DIR, exist_ok=True)
suffix = "" if SCALE >= 1.0 else f"-test{SCALE}"
scene.render.filepath = os.path.join(OUT_DIR, f"v6-plate-{STATE}{suffix}.png")
bpy.ops.render.render(write_still=True)
print(f"STATE PLATE DONE {STATE} {scene.render.resolution_x}x{scene.render.resolution_y}")
