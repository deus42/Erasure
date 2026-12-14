"""Rebuild HIDZU from licensed local sources. Run blender -b --python-exit-code 1 -P this_file."""
import json
import math
from pathlib import Path
import re
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import convex_hull_2d

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from corner_materials import Library, standard

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "art/blender"
WET = ART / "get205/.generated/hidzu-h3-w4/export-23/wet.blend"
CATALOG = ART / "get204/.generated/get204-source-catalog.blend"
TEXTURES = ART / "get204/.staging/get205-v6-texture-cache/Textures"
QA = ROOT / "output/e0-1/build"
OUT = ROOT / "godot-app/assets/env"
# Blender XY. The imported GLB is Y-up, +Z south. No scale or offset at the root.
PLAY = (-16, -13, 16, 19)
SLABS = ("Transit sidewalk", "Corner pedestrian apron", "East pedestrian edge", "Hidzu front pavement")
ROAD = -.02
WALK = .12
BUILDING = re.compile(r"^(?:HIDZU_EPISODE\.[^.]+\.)?(?:Small|Medium|Large)[A-Z]_")
report = {"play_xy": PLAY, "colliders": {}, "parked": {}}


def link(name, mesh):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def geometry(name, vertices, faces, mat=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    if mat:
        mesh.materials.append(mat)
    return link(name, mesh)


def prism(name, ring, lo, hi, mat=None):
    n = len(ring)
    verts = [(x, y, z) for z in (lo, hi) for x, y in ring]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2*n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, j+n, i+n))
    return geometry(name, verts, faces, mat)


def box(name, center, size, mat=None):
    x, y, z = center
    a, b, c = (d / 2 for d in size)
    return prism(name, [(x-a,y-b), (x+a,y-b), (x+a,y+b), (x-a,y+b)], z-c, z+c, mat)


def coords(mesh):
    points = np.empty((len(mesh.vertices), 3), dtype=np.float32)
    mesh.vertices.foreach_get("co", points.ravel())
    return points


def proxy(name, parts, building=False):
    # Project actual geometry in the pedestrian band. Ignore projecting upper floors,
    # antennae and awnings. Clip crossing edges too (walls can have no low vertices).
    outlines = []
    top = ROAD
    for part in parts:
        mesh = part.data
        points = coords(mesh)
        top = max(top, float(points[:, 2].max()))
        if not building:
            outlines.append(points[:, :2])
            continue
        indices = np.empty((len(mesh.edges), 2), dtype=np.int32)
        mesh.edges.foreach_get("vertices", indices.ravel())
        a, b = points[indices[:, 0]], points[indices[:, 1]]
        bottom, ceiling = .20, 2.0
        outlines.append(points[(points[:, 2] >= bottom) & (points[:, 2] <= ceiling), :2])
        for z in (bottom, ceiling):
            cross = (a[:, 2] < z) != (b[:, 2] < z)
            delta = b[cross] - a[cross]
            t = (z - a[cross, 2]) / delta[:, 2]
            outlines.append(a[cross, :2] + t[:, None] * delta[:, :2])
    points = [Vector(p) for p in np.unique(np.concatenate(outlines).round(4), axis=0)]
    hull = [points[i] for i in convex_hull_2d(points)]
    if len(hull) < 3:
        raise ValueError(f"No solid footprint for {name}")
    if sum(p.cross(q) for p, q in zip(hull, hull[1:] + hull[:1])) < 0:
        hull.reverse()
    prism(name + "-colonly", hull, ROAD, top)
    report["colliders"][name] = dict(sources=[o.name for o in parts], top=top,
                                      hull=[list(p) for p in hull])
    return hull


def freeze(o, graph):
    evaluated = o.evaluated_get(graph)
    mesh = bpy.data.meshes.new_from_object(evaluated, preserve_all_data_layers=True, depsgraph=graph)
    if not mesh.polygons:
        raise ValueError(f"No geometry for {o.name}")
    world = evaluated.matrix_world.copy()
    mesh.transform(world)
    if (world.to_3x3().determinant() < 0) != (o.name in SLABS[:3]):
        mesh.flip_normals()
    for i, slot in enumerate(o.material_slots):
        mesh.materials[i] = slot.material
    if "kerb" in o.name:
        # Wet's kerb caps are coplanar with the slab. Raise the shared visual/collider
        # by 4 mm so the stone joints survive depth quantization at street distance.
        mesh.transform(Matrix.Translation((0, 0, .004)))
    if o.name == "Road" or o.name in SLABS:
        uv = mesh.uv_layers.active or mesh.uv_layers.new(name="UVMap")
        width, depth = (6.4, 3.2) if o.name == "Road" else (3.2, 3.2)
        for loop in mesh.loops:
            p = mesh.vertices[loop.vertex_index].co
            uv.uv[loop.index].vector = p.x/width, p.y/depth
    return mesh


def add_catalog():
    with bpy.data.libraries.load(str(CATALOG), link=False) as (source, target):
        target.objects = [n for n in source.objects if n.startswith(("Bollard_", "Vending_A_", "Vending_B_"))]
    for obj in target.objects:
        obj.hide_render = False
        bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    return [o for o in target.objects if o.type == "MESH"]


def place(parts, x, y, floor, yaw=0):
    vertices = np.concatenate([coords(o.data) for o in parts])
    center = (vertices.min(0) + vertices.max(0)) / 2
    center[2] = vertices[:, 2].min()
    transform = (Matrix.Translation((x, y, floor)) @ Matrix.Rotation(math.radians(yaw), 4, "Z")
                 @ Matrix.Translation(-Vector(center)))
    for part in parts:
        part.data.transform(transform)
    return transform


def label(name, size, position, yaw, material):
    font = bpy.data.curves.new(name, "FONT")
    font.body = "HIDZU"
    font.align_x = "CENTER"
    font.align_y = "CENTER"
    font.size = size
    font.extrude = .002
    font.materials.append(material)
    obj = link(name, font)
    obj.location = position
    obj.rotation_euler = (math.pi/2, 0, math.radians(yaw))
    bpy.context.view_layer.update()
    mesh = freeze(obj, bpy.context.evaluated_depsgraph_get())
    bpy.data.objects.remove(obj, do_unlink=True)
    return link(name, mesh)


def booth():
    # The wet master has the barrier but no booth. Keep its swing and posts clear.
    steel = standard("Gate steel", (.055, .074, .086), .42)[0]
    panel = standard("Gate enamel", (.51, .54, .52), .36)[0]
    glazing = standard("Gate tinted windows", (.033, .085, .105), .14)[0]
    x, y = 1.12, 12.08
    walls = [
        box("Booth plinth", (x,y,.08), (1.72,2.1,.2), steel),
        box("Booth panel", (x,y,.61), (1.66,2.04,.86), panel),
        box("Booth sill", (x,y,1.08), (1.71,2.1,.08), steel),
        box("Booth glass", (x,y,1.65), (1.6,2.,1.06), glazing),
        box("Booth header", (x,y,2.32), (1.66,2.04,.28), panel),
    ]
    for dx in (-.79, .79):
        for dy in (-.99, 0, .99):
            box("Booth mullion", (x+dx,y+dy,1.65), (.09,.075,1.06), steel)
    box("Booth roof", (x,y,2.52), (2.,2.34,.12), steel)
    label("Booth ID", .205, (x, y-1.024, 2.32), 0, steel)
    proxy("GateBooth", walls)


def fit_van_hardware(parts, tyre_floor):
    """Keep the supplied wheel wells above the road and the sliding rail on the panel."""
    shell = next(o for o in parts if o.name.startswith("Van_Body - Body paint"))
    chassis = next(o for o in parts if o.name.startswith("Van_Chassis"))
    trim = next(o for o in parts if o.name.startswith("Van_Rear doors") and "Trim" in o.name)
    # Reduce only the lower arc of the inner wells. Leave tyres, axles and hubs untouched.
    bottom = min(v.co.z for v in chassis.data.vertices)
    clearance = tyre_floor + .015
    pivot = tyre_floor + .16
    if bottom < clearance:
        for v in chassis.data.vertices:
            if v.co.z < pivot:
                v.co.z = pivot - (pivot - v.co.z) * (pivot - clearance) / (pivot - bottom)
    # The rail curls into open air behind the tail lamp. Taper the correction to
    # zero over the rear metre of the side panel, preserving the rear-door handle.
    rear = min(v.co.x for v in shell.data.vertices)
    rail_end = min(v.co.x for v in trim.data.vertices)
    anchor = rear + 1.0
    if rail_end < rear:
        for v in trim.data.vertices:
            if v.co.x < anchor and v.co.y < -.5:
                v.co.x += (rear + .10 - rail_end) * (anchor - v.co.x) / (anchor - rail_end)


def vehicle(asset, name, x, y, yaw):
    path = ROOT / "tmp/3d-sources/vehicles" / (asset + ".glb")
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    new = [o for o in bpy.data.objects if o not in before]
    graph = bpy.context.evaluated_depsgraph_get()
    meshes = [(o.name, freeze(o, graph)) for o in new if o.type == "MESH"]
    for obj in new:
        bpy.data.objects.remove(obj, do_unlink=True)
    parts = [link(name + "_" + n, mesh) for n, mesh in meshes]
    tyres = [o for o in parts if "Tyres" in o.name]
    tyre_floor = min(float(coords(o.data)[:, 2].min()) for o in tyres)
    if name == "Van":
        fit_van_hardware(parts, tyre_floor)
        ink = standard("Fleet ink", (.018, .054, .066), .6)[0]
        parts.append(label("Van_Fleet", .36, (-1.24, -.964, 1.47), 0, ink))
    body = np.concatenate([coords(o.data) for o in parts])
    if abs(float(body[:, 2].min()) - tyre_floor) > .0001:
        raise ValueError(f"{name} geometry extends below tyres")
    place(parts, x, y, ROAD, yaw)
    proxy(name + "Block", parts)
    report["parked"][name] = dict(asset=path.name, center=[x, y], yaw=yaw, parts=len(parts),
                                  xyz_m=np.ptp(body, axis=0).tolist(),
                                  tyre_z=[float(coords(o.data)[:, 2].min()) for o in tyres])


def add_crossing_paint(road, source):
    """Turn the procedural crosswalk rectangles into flush, non-solid decals."""
    def stripe_edge(socket):
        if not socket.is_linked:
            return None
        threshold = socket.links[0].from_node
        if threshold.type != "MATH" or threshold.operation != "LESS_THAN":
            return None
        absolute = threshold.inputs[0].links[0].from_node
        center = absolute.inputs[0].links[0].from_node
        direction = center.inputs[0].links[0].from_node
        return Vector(direction.inputs[1].default_value), center.inputs[1].default_value, threshold.inputs[1].default_value

    vertices, faces = [], []
    top = max((road.matrix_world @ vertex.co).z for vertex in road.data.vertices)
    for node in source.node_tree.nodes:
        if node.type != "MATH" or node.operation != "MULTIPLY":
            continue
        edges = [stripe_edge(socket) for socket in node.inputs[:2]]
        if not all(edges):
            continue
        (u, a, half_u), (v, b, half_v) = edges
        offset = len(vertices)
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            point = u * (a + sx * half_u) + v * (b + sy * half_v)
            vertices.append((point.x, point.y, top + 0.002))
        indices = tuple(range(offset, offset + 4))
        faces.append(indices if u.cross(v).z > 0 else indices[::-1])

    if not faces:
        raise ValueError("No crossing stripe rectangles found in the road material")
    mesh = bpy.data.meshes.new("Crossing paint")
    mesh.from_pydata(vertices, [], faces)
    decal = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.scene.collection.objects.link(decal)
    material, bsdf = standard("Weathered crossing paint")
    bsdf.inputs["Base Color"].default_value = (0.31, 0.30, 0.26, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.48
    decal.data.materials.append(material)
    return decal


def build():
    QA.mkdir(exist_ok=True, parents=True)
    OUT.mkdir(exist_ok=True, parents=True)
    bpy.ops.wm.open_mainfile(filepath=str(WET), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    if scene.unit_settings.scale_length != 1.0:
        raise ValueError("Expected metre scene")
    source = list(scene.objects)
    catalog = add_catalog()
    graph = bpy.context.evaluated_depsgraph_get()
    frozen = {}
    for obj in source + catalog:
        if obj.type not in ("MESH", "CURVE", "FONT") or obj.hide_render:
            continue
        if obj.name in ("Medkit locker", "Locker latch"):
            continue  # legacy props 39 m north, beyond the skyline
        frozen[obj.name] = freeze(obj, graph)

    road = scene.objects["Road"]
    if abs(coords(frozen["Road"])[:, 2].max() - ROAD) > 1e-4:
        raise ValueError("Road elevation changed")
    add_crossing_paint(road, road.data.materials[0])
    for obj in source + catalog:
        bpy.data.objects.remove(obj, do_unlink=True)
    for obj in list(scene.objects):
        if obj.type == "EMPTY":
            bpy.data.objects.remove(obj, do_unlink=True)

    lib = Library(TEXTURES)
    buildings = {}
    catalog_parts = {}
    bench = []
    for name, mesh in frozen.items():
        for i, material in enumerate(mesh.materials):
            if material:
                mesh.materials[i] = lib.convert(material)
        node = name.replace(".", "_").replace(" ", "_")
        if name.startswith(("Bollard_", "Vending_")):
            catalog_parts.setdefault(name.rsplit("_", 1)[0], []).append(mesh)
        elif BUILDING.match(name):
            group = node.rsplit("_", 1)[0]
            buildings.setdefault(group, []).append(link(node, mesh))
        elif name == "Road":
            link("Asphalt", mesh)
            x0, y0, x1, y1 = PLAY
            box("RoadSurface-colonly", ((x0+x1)/2, (y0+y1)/2, ROAD-.1), (x1-x0,y1-y0,.2))
        elif name in SLABS or name.endswith("threshold") or "kerb" in name:
            tag = "Curb_" if "kerb" in name else "Walk_"
            link(tag + node + "-col", mesh)
        elif name.startswith(("Shelter W2 seat", "Shelter W2 bench", "Shelter W2 back",
                              "Shelter W2 armrest")):
            bench.append(link(node, mesh))
        elif name.startswith(("Red stripe", "Recessed street notice", "Threshold planter W2 full",
                              "Threshold planter W2 shrub", "Threshold planter W2 soil",
                              "HIDZU ", "Shelter W2 printed", "Shelter W2 timetable lettering")):
            link(node, mesh)
        else:
            link(node + "-col", mesh)
    for name, parts in buildings.items():
        proxy("Building_" + name.removeprefix("HIDZU_EPISODE_"), parts, building=True)
    proxy("ShelterBench", bench)
    for key, name, x, y, angle in [
        ("Vending_A", "VendingA", -6.3, -6.38, 90),
        ("Vending_B", "VendingB", -6.3, -7.84, 90),
        ("Bollard", "BollardA", .61, 6.43, 0),
        ("Bollard", "BollardB", .61, 8.19, 0),
        ("Bollard", "BollardC", .61, 9.95, 0),
    ]:
        parts = [link(f"{name}_{i}", mesh.copy()) for i, mesh in enumerate(catalog_parts[key])]
        place(parts, x, y, WALK, angle)
        proxy(name, parts)
    booth()
    vehicle("city-bus-ev", "Bus", -.50, -6.44, -90)
    vehicle("panel-van", "Van", 5.85, .58, 6)
    lib.write_report(QA / "textures.json")
    # Keep pivots near their own geometry, with no inherited scale or rotation.
    for obj in scene.objects:
        if obj.type != "MESH":
            continue
        vertices = coords(obj.data)
        center = Vector((vertices.min(0) + vertices.max(0)) / 2)
        obj.data.transform(Matrix.Translation(-center))
        obj.location = center
        if obj.data.uv_layers and any(len(p.vertices) > 4 for p in obj.data.polygons):
            modifier = obj.modifiers.new("Triangulate for tangent generation", "TRIANGULATE")
            modifier.min_vertices = 5
    bpy.context.view_layer.update()
    report["bodies"] = sorted(o.name for o in scene.objects if o.name.endswith(("-col", "-colonly")))
    report["buildings"] = len(buildings)
    (QA / "corner.json").write_text(json.dumps(report, indent=2))
    print("Writing HIDZU", len(buildings), "buildings", len(lib.used), "maps", flush=True)
    dest = OUT / "corner.glb"
    result = bpy.ops.export_scene.gltf(
        filepath=str(dest), export_format="GLB", export_yup=True, export_animations=False,
        export_cameras=False, export_lights=False, export_extras=False, export_tangents=True,
        export_attributes=False, export_image_format="AUTO", export_apply=True)
    if result != {"FINISHED"}:
        raise RuntimeError("Corner export failed")
    print("Corner GLB", dest.stat().st_size, "bytes", flush=True)


if __name__ == "__main__":
    build()
