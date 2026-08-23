"""Acceptance renders from the calm2 master (in-memory transforms only).

Usage:
  blender --background calm2.blend --python render_reference_native_v6_state_hero.py -- <dusk|blue-hour|curfew|mask>

States render the frozen hero camera at 1440x900 with authored presence
visible (acceptance frames, not runtime plates). `mask` renders the
source-architecture-only occlusion-aware silhouette mask used for the
massing-parity IoU gate.
"""
import os
import sys

import bpy

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
MODE = ARGS[0] if ARGS else "blue-hour"
OUT = "/Users/deus/Projects/The Getaway/art/references/get205/.generated/mockups"

scene = bpy.context.scene
scene.camera = bpy.data.objects["GET205 V6 frozen camera"]
scene.render.resolution_x = 1440
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100

for o in bpy.data.objects:
    if ".raw-source-" in o.name:
        o.hide_render = True

try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as error:
    print("GPU fallback:", error)

if MODE == "mask":
    # Source-only building silhouette: every per-parcel source collection plus
    # the shared architecture pool (hero dressing collections excluded).
    keep_names = set()
    for col in bpy.data.collections:
        if not col.name.startswith("GET205_V6_SOURCE_"):
            continue
        if "HERO" in col.name:
            continue
        for o in col.all_objects:
            if o.type == "MESH" and not o.hide_render and ".raw-source-" not in o.name:
                keep_names.add(o.name)
    for o in bpy.data.objects:
        if o.type in {"MESH", "CURVE", "FONT"} and o.name not in keep_names:
            o.hide_render = True
    white = bpy.data.materials.new("SILHOUETTE WHITE")
    white.use_nodes = True
    nodes = white.node_tree.nodes
    nodes.clear()
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Strength"].default_value = 1.0
    output = nodes.new("ShaderNodeOutputMaterial")
    white.node_tree.links.new(emission.outputs[0], output.inputs[0])
    scene.view_layers[0].material_override = white
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    scene.cycles.samples = 16
    scene.render.filepath = os.path.join(OUT, "v6-silhouette-mask-calm2-1440x900.png")
    bpy.ops.render.render(write_still=True)
    print("MASK DONE")
    raise SystemExit(0)

P = {
    "blue-hour": dict(lit_prob=None, strength=None, pools=1.0, fills=1.0, fill_warm=None,
                      reds=1.0, spills=1.0, atmosphere=1.0, world=None, ring=1.0, citypools=1.0),
    "dusk": dict(lit_prob=0.60, strength=1.5, pools=1.35, fills=1.45, fill_warm=(1.0, 0.92, 0.82),
                 reds=1.0, spills=1.0, atmosphere=0.7, world=(1.9, (1.0, 0.80, 0.62)), ring=1.1, citypools=1.15),
    "curfew": dict(lit_prob=0.22, strength=1.1, pools=0.55, fills=0.6, fill_warm=None,
                   reds=1.5, spills=0.8, atmosphere=1.5, world=None, ring=0.45, citypools=0.8),
}[MODE]


def find_principled(mat):
    for n in mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            return n
    return None


warm = bpy.data.materials.get("GET205 V6 source windows warm clustered")
if warm and P["lit_prob"] is not None:
    for n in warm.node_tree.nodes:
        if n.type == "MATH" and n.operation == "LESS_THAN" and 0.3 <= n.inputs[1].default_value <= 0.7:
            n.inputs[1].default_value = P["lit_prob"]
        if n.type == "MATH" and n.operation == "MULTIPLY" and 1.2 <= n.inputs[1].default_value <= 1.5:
            n.inputs[1].default_value = P["strength"]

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

for m in bpy.data.materials:
    if m.name.startswith(("CITY.", "BD.")) and "ads" not in m.name.lower() and m.use_nodes:
        pn = find_principled(m)
        if pn and pn.inputs.get("Emission Strength") and pn.inputs["Emission Strength"].default_value > 0.02:
            pn.inputs["Emission Strength"].default_value *= P["ring"]

atm = bpy.data.collections.get("GET205_V6_SOURCE_HERO_ATMOSPHERE")
if atm and P["atmosphere"] != 1.0:
    for o in atm.objects:
        for slot in o.material_slots:
            m = slot.material
            if m and m.use_nodes:
                pn = find_principled(m)
                if pn and pn.inputs.get("Alpha"):
                    pn.inputs["Alpha"].default_value = min(1.0, pn.inputs["Alpha"].default_value * P["atmosphere"])

if P["world"] and scene.world and scene.world.use_nodes:
    for n in scene.world.node_tree.nodes:
        if n.type == "BACKGROUND":
            n.inputs["Strength"].default_value *= P["world"][0]
            if not n.inputs["Color"].is_linked:
                n.inputs["Color"].default_value = (*P["world"][1], 1.0)
            break

scene.cycles.samples = 128
scene.render.filepath = os.path.join(OUT, f"v6-state-{MODE}-calm2-1440x900.png")
bpy.ops.render.render(write_still=True)
print(f"STATE HERO DONE {MODE}")
