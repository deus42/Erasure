"""Build review-only W2 derivatives. Never writes the accepted W1 or public assets.

Blender --background --factory-startup --disable-autoexec --python-exit-code 1
  --python art/blender/get205/scripts/build_hidzu_props_w2.py -- --stage ground
"""
import argparse
import hashlib
import importlib.util
import json
import math
import random
from pathlib import Path
import sys

import bpy
from mathutils import Vector, Matrix
from mathutils.geometry import barycentric_transform

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import build_hidzu_wet_v1 as w1

ROOT = Path(__file__).resolve().parents[4]
OUT = ROOT / 'art/blender/get205/.generated/hidzu-props-w2'
JOURNAL = ROOT / 'art/blender/get205/manifests/hidzu-props-w2.json'
WET = ROOT / 'art/blender/get205/.generated/hidzu-wet-v1/wet.blend'
BASE_SHA = '7e978ba952813ae6fa3b790c452aab6c8d3cfaf87b672776b8548485fb16f5ca'
PAVEMENTS = ['Transit sidewalk', 'Corner pedestrian apron', 'East pedestrian edge', 'Hidzu front pavement']
METRICS = {'neutralPct': 63.4, 'warmPct': 7.9, 'coolPct': 28.4, 'coolShare': 78.3}


def dump(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def scalar(value):
    if isinstance(value, (str, float, int, bool)) or value is None:
        return value
    try:
        return list(value)
    except TypeError:
        return str(value)


def node_stamp(tree):
    if not tree:
        return None
    nodes = []
    for n in tree.nodes:
        entry = {'name': n.name, 'type': n.bl_idname,
                 'inputs': [[s.identifier, scalar(s.default_value)] for s in n.inputs if hasattr(s, 'default_value')]}
        for key in ['operation', 'blend_type', 'noise_dimensions', 'distribution', 'interpolation']:
            if hasattr(n, key): entry[key] = getattr(n, key)
        if n.type == 'VALTORGB':
            entry['ramp'] = [(e.position, list(e.color)) for e in n.color_ramp.elements]
        if n.type == 'TEX_IMAGE' and n.image:
            entry['image'] = n.image.name  # save-relative path rewriting is not a material change
        nodes.append(entry)
    return {'nodes': nodes, 'links': sorted((l.from_node.name, l.from_socket.identifier,
                                            l.to_node.name, l.to_socket.identifier) for l in tree.links)}


def snapshot(scene):
    result = w1.fingerprint(scene)
    result['sourceSha256'] = BASE_SHA
    result['materials'] = {m.name: node_stamp(m.node_tree) for m in bpy.data.materials}
    result['light'] = {o.name: {'energy': o.data.energy, 'color': list(o.data.color), 'nodes': node_stamp(o.data.node_tree)}
                       for o in scene.objects if o.type == 'LIGHT'}
    result['world'] = node_stamp(scene.world.node_tree)
    result['exposure'] = scene.view_settings.exposure
    # Keep the shared live tree out of Blender's mutation surface.
    result['frozenFiles'] = {str(p.relative_to(ROOT)): w1.sha(p) for p in [
        ROOT/'art/blender/get205/composition-frame/runtime-export/export.py',
        ROOT/'art/blender/get205/composition-frame/runtime-export/export_wet.py',
        ROOT/'docs/specs/block-1/tools/palette_balance.py',
        ROOT/'the-getaway/src/game/level0/episode/hidzuAcceptedGeometry.ts',
        ROOT/'the-getaway/src/game/level0/episode/hidzuEpisode.ts']}
    return json.loads(json.dumps(result))


def replaceable(name):
    if name.endswith('downlight'): return False
    return (' kerbstone' in name or name.startswith(('Gate crossing', 'Life crossing', 'East crossing',
            'Shelter ', 'Threshold planter', 'Clipped threshold shrub', 'Recessed street notice', 'Notice header'))
            or (name.startswith(('Corner entry', 'Life shop entry', 'Wing entry')) and not name.endswith('threshold')))


def verify(scene, folder):
    before = json.loads((OUT/'fingerprint-before.json').read_text())
    after = snapshot(scene)
    old = {o['name']: o for o in before['objects']}
    new = {o['name']: o for o in after['objects']}
    failures = [k for k in ['camera', 'light', 'world', 'exposure'] if before[k] != after[k]]
    shared_changes=[]
    for path,expected in before['frozenFiles'].items():
        if after['frozenFiles'].get(path)==expected: continue
        # Deus assigned the concurrent visible Brant -> Ban rename to Claude.
        # Verify that exact text-only change; do not waive geometry/source edits.
        if path=='the-getaway/src/game/level0/episode/hidzuEpisode.ts':
            original=w1.subprocess.check_output(['git','show','e52a1437:'+path],cwd=ROOT)
            text=original.decode();current=(ROOT/path).read_text()
            if hashlib.sha256(original).hexdigest()==expected and current==text.replace('Brant','Ban').replace('Брант','Бан'):
                shared_changes.append({'file':path,'before':expected,'after':after['frozenFiles'][path],
                                       'scope':'Concurrent approved courier display-name rename only; geometry byte-identical.'})
                continue
        failures.append('frozen file:'+path)
    failures += [name for name, value in old.items() if not replaceable(name) and new.get(name) != value]
    failures += ['material:' + name for name, value in before['materials'].items() if after['materials'].get(name) != value]
    diff = {'matches': not failures, 'failures': failures,
            'sharedChanges':shared_changes,
            'removedApprovedProps': sorted(set(old)-set(new)),
            'newObjects': sorted(set(new)-set(old)),
            'unchangedFrozenObjects': sum(not replaceable(n) for n in old)}
    dump(folder/'fingerprint-after.json', after)
    dump(folder/'fingerprint-diff.json', diff)
    if failures: raise RuntimeError('W2 STOP: frozen scene changed: '+str(failures))
    return diff


def provenance(obj, source):
    obj['w2_source'] = source
    return obj


def box(name, center, size, material, source, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    o = bpy.context.object; o.name = name; o.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    if bevel:
        mod = o.modifiers.new('W2 bevel', 'BEVEL'); mod.width = bevel; mod.segments = 3
        o.modifiers.new('W2 normals', 'WEIGHTED_NORMAL')
    return provenance(o, source)


def bounds(obj):
    points = [obj.matrix_world @ Vector(p) for p in obj.bound_box]
    return [Vector([f(v[i] for v in points) for i in range(3)]) for f in [min, max]]


def surface_polygon(obj):
    # The accepted custom slabs have mixed winding. Select their horizontal
    # footprint by projected area and height without changing any source mesh.
    faces = [[obj.matrix_world @ obj.data.vertices[i].co for i in face.vertices] for face in obj.data.polygons]
    def key(points):
        area=abs(sum(a.x*b.y-b.x*a.y for a,b in zip(points,points[1:]+points[:1])))
        return (round(area,5),sum(p.z for p in points)/len(points))
    return [p.xy.copy() for p in max(faces,key=key)]


def math_node(tree, operation, a, b=None):
    n = tree.nodes.new('ShaderNodeMath'); n.operation = operation
    for socket, v in zip(n.inputs, [a, b]):
        if v is None: continue
        if isinstance(v, (int, float)): socket.default_value = v
        else: tree.links.new(v, socket)
    return n.outputs[0]


def axis(tree, position, direction, origin):
    n = tree.nodes.new('ShaderNodeVectorMath'); n.operation = 'DOT_PRODUCT'
    tree.links.new(position, n.inputs[0]); n.inputs[1].default_value = (*direction, 0)
    return math_node(tree, 'SUBTRACT', n.outputs['Value'], Vector(direction).dot(Vector(origin)))


def rect_mask(tree, position, center, tangent, length, width):
    normal = (-tangent[1], tangent[0])
    u = axis(tree, position, tangent, center); v = axis(tree, position, normal, center)
    a = math_node(tree, 'LESS_THAN', math_node(tree, 'ABSOLUTE', u), length/2)
    b = math_node(tree, 'LESS_THAN', math_node(tree, 'ABSOLUTE', v), width/2)
    return math_node(tree, 'MULTIPLY', a, b), u, v


def overlay_color(tree, shader, mask, color):
    old = shader.inputs['Base Color'].links[0].from_socket if shader.inputs['Base Color'].is_linked else None
    mix = tree.nodes.new('ShaderNodeMixRGB')
    if old: tree.links.new(old, mix.inputs[1])
    else: mix.inputs[1].default_value = shader.inputs['Base Color'].default_value
    mix.inputs[2].default_value = color
    tree.links.new(mask, mix.inputs[0]); tree.links.new(mix.outputs[0], shader.inputs['Base Color'])


def build_kerbs(scene):
    records = []
    for name in PAVEMENTS[:3]:
        points = surface_polygon(scene.objects[name])
        old = [o for o in scene.objects if o.name.startswith(name+' kerbstone')]
        for o in old: bpy.data.objects.remove(o, do_unlink=True)
        count = 0
        for a, b in zip(points, points[1:]+points[:1]):
            delta = b-a; length = delta.length; tangent = delta.normalized()
            # One-metre stones with the last cut to the fixed endpoint.
            offset = 0
            while offset < length-1e-6:
                span = min(1.0, length-offset); center = a+tangent*(offset+span/2)
                o = box(f'{name} W2 kerb {count:03}', (*center, .06), (span-.018, .15, .12),
                        bpy.data.materials['Study curb'], 'authored:build_kerbs', .02)
                o.rotation_euler.z = math.atan2(tangent.y, tangent.x)
                count += 1; offset += span
        records.append({'pavement': name, 'oldSegments': len(old), 'newSegments': count})
    return records


def crossing_groups(scene):
    groups = []
    for prefix, along, across in [('Gate crossing', (0,1), (1,0)), ('Life crossing', (0,1), (1,0)), ('East crossing', (1,0), (0,1))]:
        objects = [o for o in scene.objects if o.name.startswith(prefix)]
        bb = [bounds(o) for o in objects]
        lo = Vector([min(b[0][i] for b in bb) for i in range(3)])
        hi = Vector([max(b[1][i] for b in bb) for i in range(3)])
        span = Vector(along).dot((hi-lo).xy); depth = Vector(across).dot((hi-lo).xy)
        groups.append({'name':prefix,'objects':objects,'center':((lo+hi)/2).xy,
                       'along':along,'across':across,'span':span,'depth':depth})
    return groups


def build_crossing_paint(scene, groups):
    material = bpy.data.materials['Study worn asphalt'].copy(); material.name = 'W2 asphalt with flush crossing paint'
    tree = material.node_tree; shader = tree.nodes.get('Principled BSDF')
    position = tree.nodes.new('ShaderNodeNewGeometry').outputs['Position']
    masks = []; records = []
    for group in groups:
        count = math.floor((group['span']+.45)/.90)
        span = count*.45+(count-1)*.45
        for i in range(count):
            center = group['center']+Vector(group['along'])*(-span/2+.225+i*.9)
            mask, _, _ = rect_mask(tree, position, center, group['along'], .45, group['depth'])
            masks.append(mask)
        for o in group['objects']: bpy.data.objects.remove(o, do_unlink=True)
        records.append({'name':group['name'],'count':count,'stripe':.45,'gap':.45,'span':span,'originalSpan':group['span'],'center':list(group['center'])})
    mask = masks[0]
    for m in masks[1:]: mask = math_node(tree, 'MAXIMUM', mask, m)
    wear = tree.nodes.new('ShaderNodeTexNoise'); wear.inputs['Scale'].default_value = 38
    tree.links.new(position, wear.inputs['Vector'])
    mask = math_node(tree, 'MULTIPLY', mask, math_node(tree, 'GREATER_THAN', wear.outputs['Fac'], .30))
    paint = bpy.data.materials['Study road markings'].node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value
    overlay_color(tree, shader, mask, paint)
    scene.objects['Road'].data.materials[0] = material
    provenance(scene.objects['Road'], 'authored:build_crossing_paint')
    return records


def build_paving(scene, groups):
    materials = {}; records = []
    for name in PAVEMENTS:
        obj = scene.objects[name]; original = obj.data.materials[0]
        material = original.copy(); material.name = 'W2 paving '+name
        tree = material.node_tree; shader = tree.nodes.get('Principled BSDF')
        geo = tree.nodes.new('ShaderNodeNewGeometry'); position = geo.outputs['Position']
        tile = tree.nodes.new('ShaderNodeTexBrick'); tile.offset = 0
        tree.links.new(position, tile.inputs['Vector'])
        for k,v in [('Scale',1),('Brick Width',.30),('Row Height',.30),('Mortar Size',.006),('Mortar Smooth',.002)]: tile.inputs[k].default_value=v
        tile.inputs['Color1'].default_value=(1,1,1,1); tile.inputs['Color2'].default_value=(.94,.94,.94,1); tile.inputs['Mortar'].default_value=(.24,.24,.24,1)
        old = shader.inputs['Base Color'].links[0].from_socket
        mul = tree.nodes.new('ShaderNodeMixRGB'); mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1
        tree.links.new(old,mul.inputs[1]);tree.links.new(tile.outputs['Color'],mul.inputs[2]);tree.links.new(mul.outputs[0],shader.inputs['Base Color'])
        bump=tree.nodes.new('ShaderNodeBump');bump.invert=True;bump.inputs['Strength'].default_value=.35;bump.inputs['Distance'].default_value=.002
        if shader.inputs['Normal'].is_linked: tree.links.new(shader.inputs['Normal'].links[0].from_socket,bump.inputs['Normal'])
        tree.links.new(tile.outputs['Fac'],bump.inputs['Height']);tree.links.new(bump.outputs[0],shader.inputs['Normal'])
        obj.data.materials[0]=material;provenance(obj,'authored:build_paving');materials[name]=(tree,shader,position)
    # Place bands on the existing pavement edge nearest each crossing end.
    edges=[(name,a,b) for name in PAVEMENTS for points in [surface_polygon(scene.objects[name])] for a,b in zip(points,points[1:]+points[:1])]
    for group in groups:
        # The painted strips are offset from the accepted irregular pavement
        # boundaries. Use the nearest edge on each of the two facing pavements,
        # not two points on the same edge (which would merge into a long band).
        target=group['center']; nearest={}
        for name,a,b in edges:
            t=max(0,min(1,(target-a).dot(b-a)/(b-a).length_squared));q=a+(b-a)*t
            option=((q-target).length,name,a,b,q)
            if name not in nearest or option[0]<nearest[name][0]: nearest[name]=option
        for side,(distance,name,a,b,q) in enumerate(sorted(nearest.values(),key=lambda x:x[0])[:2]):
            tangent=(b-a).normalized();tree,shader,position=materials[name]
            # Only the polygon's interior exists: a 0.60m symmetric mask yields
            # the approved 0.30m inward band without altering the polygon.
            mask,u,v=rect_mask(tree,position,q,tangent,min(group['span'],(b-a).length),.60)
            overlay_color(tree,shader,mask,(.30,.22,.045,1))
            du=math_node(tree,'SUBTRACT',math_node(tree,'PINGPONG',u,.06),.03)
            dv=math_node(tree,'SUBTRACT',math_node(tree,'PINGPONG',v,.06),.03)
            radius=math_node(tree,'ADD',math_node(tree,'MULTIPLY',du,du),math_node(tree,'MULTIPLY',dv,dv))
            studs=math_node(tree,'MULTIPLY',mask,math_node(tree,'LESS_THAN',radius,.0125**2))
            bump=tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.7;bump.inputs['Distance'].default_value=.004
            tree.links.new(shader.inputs['Normal'].links[0].from_socket,bump.inputs['Normal']);tree.links.new(studs,bump.inputs['Height']);tree.links.new(bump.outputs[0],shader.inputs['Normal'])
            records.append({'crossing':group['name'],'side':side,'pavement':name,'edgePoint':list(q),'distanceFromCrossingCenter':distance,'width':.30})
    return records


def soften_ground_treatment(scene):
    """Final review F2/F4: adjust only W2 surface shaders, never the street."""
    ground = json.loads((OUT/'step-1-ground-r2/pass.json').read_text())['changes']
    spans = {p['name']: p['span'] for p in ground['paint']}
    records = []
    for name in PAVEMENTS:
        tree = scene.objects[name].data.materials[0].node_tree
        bands = [n for n in tree.nodes if n.type == 'MIX_RGB' and
                 not n.inputs[2].is_linked and
                 all(abs(a-b)<1e-5 for a,b in zip(n.inputs[2].default_value, (.30,.22,.045,1)))]
        expected = [r for r in ground['paving'] if r['pavement'] == name]
        assert len(bands) == len(expected)
        for band, record in zip(bands, expected):
            mask = band.inputs[0].links[0].from_node
            length_limit = mask.inputs[0].links[0].from_node
            assert mask.operation == 'MULTIPLY' and length_limit.operation == 'LESS_THAN'
            old_length = length_limit.inputs[1].default_value*2
            length_limit.inputs[1].default_value = min(old_length, spans[record['crossing']])/2
            position = tree.nodes.new('ShaderNodeNewGeometry').outputs['Position']
            grime = tree.nodes.new('ShaderNodeTexNoise'); grime.inputs['Scale'].default_value = 13
            grime.inputs['Detail'].default_value = 3
            tree.links.new(position, grime.inputs['Vector'])
            ramp = tree.nodes.new('ShaderNodeValToRGB')
            ramp.color_ramp.elements[0].position = .25
            ramp.color_ramp.elements[0].color = (.12,.098,.05,1)
            ramp.color_ramp.elements[1].position = .75
            ramp.color_ramp.elements[1].color = (.24,.196,.10,1)
            tree.links.new(grime.outputs['Fac'], ramp.inputs['Fac'])
            tile = tree.nodes.get('Brick Texture')
            mix = tree.nodes.new('ShaderNodeMixRGB'); mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
            tree.links.new(ramp.outputs['Color'],mix.inputs[1]);tree.links.new(tile.outputs['Color'],mix.inputs[2])
            tree.links.new(mix.outputs[0],band.inputs[2])
            records.append({**record,'lengthBefore':old_length,
                            'lengthAfter':length_limit.inputs[1].default_value*2,
                            'materialOnly':True,'roughnessAndWetCoat':'retained'})
    tree = scene.objects['Road'].data.materials[0].node_tree
    wear = next(n for n in tree.nodes if n.type == 'TEX_NOISE' and abs(n.inputs['Scale'].default_value-38)<1e-5)
    threshold = next(l.to_node for l in wear.outputs['Fac'].links if l.to_node.type == 'MATH' and l.to_node.operation == 'GREATER_THAN')
    wear.inputs['Scale'].default_value = 25
    threshold.inputs[1].default_value = .42
    return {'tactileBands':records,'crossingWear':{'scale':25,'threshold':.42,
            'stripeAndGapMeters':.45,'flushSurface':True}}


def soften_crossing_wear(scene):
    """F4: broad faded paint patches instead of a hard dotted mask."""
    tree = scene.objects['Road'].data.materials[0].node_tree
    wear = next(n for n in tree.nodes if n.type == 'TEX_NOISE' and abs(n.inputs['Scale'].default_value-25)<1e-5)
    threshold = next(l.to_node for l in wear.outputs['Fac'].links if l.to_node.type == 'MATH' and l.to_node.operation == 'GREATER_THAN')
    destinations = [l.to_socket for l in threshold.outputs[0].links]
    wear.inputs['Scale'].default_value = 7
    wear.inputs['Detail'].default_value = 1
    ramp = tree.nodes.new('ShaderNodeValToRGB'); ramp.label = 'W2 broad faded paint patches'
    ramp.color_ramp.interpolation = 'EASE'
    ramp.color_ramp.elements[0].position = .28
    ramp.color_ramp.elements[0].color = (.18,.18,.18,1)
    ramp.color_ramp.elements[1].position = .46
    ramp.color_ramp.elements[1].color = (1,1,1,1)
    tree.links.new(wear.outputs['Fac'],ramp.inputs['Fac'])
    for socket in destinations: tree.links.new(ramp.outputs['Color'],socket)
    tree.nodes.remove(threshold)
    return {'crossingWear':{'scale':7,'detail':1,'softRamp':[.28,.46],
            'minimumPaintOpacity':.18,'stripeAndGapMeters':.45,'flushSurface':True}}


def preview_wing_door_tint(scene):
    """F1 proposal for Deus: local material tint; pack mesh/UVs stay intact."""
    obj = scene.objects['Wing entry W2 Door_C_Props']
    material = obj.data.materials[0].copy(); material.name = 'W2 Door_C muted steel proposal'
    tree = material.node_tree; shader = tree.nodes.get('Principled BSDF')
    original = shader.inputs['Base Color'].links[0].from_socket
    rgb = tree.nodes.new('ShaderNodeSeparateColor');rgb.mode='RGB'
    tree.links.new(original,rgb.inputs['Color'])
    red_green = math_node(tree,'GREATER_THAN',rgb.outputs['Red'],math_node(tree,'MULTIPLY',rgb.outputs['Green'],1.4))
    red_blue = math_node(tree,'GREATER_THAN',rgb.outputs['Red'],math_node(tree,'MULTIPLY',rgb.outputs['Blue'],1.4))
    mask = math_node(tree,'MULTIPLY',red_green,red_blue)
    gray = tree.nodes.new('ShaderNodeRGBToBW');tree.links.new(original,gray.inputs[0])
    steel = tree.nodes.new('ShaderNodeMixRGB');steel.blend_type='MULTIPLY';steel.inputs[0].default_value=1
    tree.links.new(gray.outputs[0],steel.inputs[1]);steel.inputs[2].default_value=(.36,.48,.54,1)
    mix = tree.nodes.new('ShaderNodeMixRGB')
    tree.links.new(mask,mix.inputs[0]);tree.links.new(original,mix.inputs[1]);tree.links.new(steel.outputs[0],mix.inputs[2])
    tree.links.new(mix.outputs[0],shader.inputs['Base Color']);obj.data.materials[0]=material
    obj['w2_materialTreatment']='W2-F1 muted steel proposal; pending Deus live acceptance'
    return {'object':obj.name,'source':obj['w2_source'],'material':material.name,
            'geometryAndUV':'unchanged','transom':'unchanged MetalBlack','acceptance':'pending Deus'}


def replace_wall_posters(scene):
    """F7: three named pack faces, fitted inside the frozen notice planes."""
    records = []
    for i, source_name in enumerate(['Posters_Props_A','Posters_Props_C','Posters_Props_E']):
        obj = scene.objects[f'Recessed street notice W2 poster {i}']
        source = append_pack(scene, source_name)[0]
        uv = source.data.uv_layers.active
        u0,u1 = min(v.uv.x for v in uv.data),max(v.uv.x for v in uv.data)
        v0,v1 = min(v.uv.y for v in uv.data),max(v.uv.y for v in uv.data)
        # Fit the original atlas aspect within the same 1.25 x .86 m plane.
        # Transparent margins retain the wall behind; no stretched lettering.
        aspect = (u1-u0)/(v1-v0)
        height = min(.86,1.25/aspect); width = height*aspect
        lo,hi = bounds(obj)
        for loop in obj.data.loops:
            p = obj.matrix_world@obj.data.vertices[loop.vertex_index].co
            u = (p.y-(lo.y+hi.y)/2)/width+.5
            v = (p.z-(lo.z+hi.z)/2)/height+.5
            obj.data.uv_layers.active.data[loop.index].uv = (u0+u*(u1-u0),v0+v*(v1-v0))
        material=source.data.materials[0].copy();material.name='W2 wall notice '+source_name
        tree=material.node_tree
        coords=tree.nodes.new('ShaderNodeTexCoord')
        xyz=tree.nodes.new('ShaderNodeSeparateXYZ');tree.links.new(coords.outputs['UV'],xyz.inputs[0])
        mask=math_node(tree,'MULTIPLY',math_node(tree,'GREATER_THAN',xyz.outputs['X'],u0),math_node(tree,'LESS_THAN',xyz.outputs['X'],u1))
        mask=math_node(tree,'MULTIPLY',mask,math_node(tree,'GREATER_THAN',xyz.outputs['Y'],v0))
        mask=math_node(tree,'MULTIPLY',mask,math_node(tree,'LESS_THAN',xyz.outputs['Y'],v1))
        output=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
        surface=output.inputs['Surface'].links[0].from_socket
        clear=tree.nodes.new('ShaderNodeBsdfTransparent');mix=tree.nodes.new('ShaderNodeMixShader')
        tree.links.new(mask,mix.inputs[0]);tree.links.new(clear.outputs[0],mix.inputs[1]);tree.links.new(surface,mix.inputs[2]);tree.links.new(mix.outputs[0],output.inputs['Surface'])
        obj.data.materials[0]=material
        obj['sourceObject']=source_name;obj['w2_source']='pack:'+source_name
        obj['materialProvenance']='Props / KB3D_NTT_Props_diffuse.jpg / full native poster face; aspect fit'
        records.append({'object':obj.name,'source':'pack:'+source_name,'atlasBounds':[u0,v0,u1,v1],
                        'posterMeters':[width,height],'planeGeometry':'unchanged','redElectionPoster':'removed'})
        bpy.data.objects.remove(source,do_unlink=True)
    return {'wallPosters':records,'advertisement':'unchanged pack:Posters_Props_E'}


def append_pack(scene, prefix):
    catalog=ROOT/'art/blender/get204/.generated/get204-source-catalog.blend'
    with bpy.data.libraries.load(str(catalog),link=False) as (src,dst):
        dst.objects=[name for name in src.objects if name == prefix or name.startswith(prefix+'_')]
    parts=[]
    texture_root=ROOT/'art/blender/get204/.staging/get205-v6-texture-cache/Textures'
    new_images={}
    for obj in dst.objects:
        if obj is None: continue
        if obj.type!='MESH':
            bpy.data.objects.remove(obj,do_unlink=True);continue
        scene.collection.objects.link(obj)
        obj.hide_render=False;obj.hide_viewport=False;obj.hide_set(False)
        obj.visible_camera=True;obj.is_holdout=False
        for material in obj.data.materials:
            if not material.use_nodes: continue
            for node in material.node_tree.nodes:
                if node.type!='TEX_IMAGE' or not node.image: continue
                image=node.image
                if image.name not in new_images:
                    path=texture_root/Path(image.filepath.replace('\\','/')).name
                    if not path.is_file(): raise RuntimeError('W2 STOP: missing pack texture '+str(path))
                    copied=image.copy();copied.name='W2 pack '+image.name;copied.filepath=str(path);copied.reload()
                    new_images[image.name]=copied
                node.image=new_images[image.name]
        obj['sourcePack']='KitBash3D Neo Tokyo 2'
        obj['sourceObject']=obj.name.split('.')[0]
        provenance(obj,'pack:'+obj['sourceObject'])
        parts.append(obj)
    bpy.context.view_layer.update()
    if not parts: raise RuntimeError('W2 STOP: missing source assembly '+prefix)
    return parts


def set_constant_uv(obj,uv):
    layer=obj.data.uv_layers.active or obj.data.uv_layers.new()
    for loop in layer.data: loop.uv=uv


def inherit_wall_uv(obj,wall):
    """Continue the real facade mapping across the retained niche reveal."""
    layer=obj.data.uv_layers.active or obj.data.uv_layers.new()
    source_uv=wall.data.uv_layers.active
    if not source_uv: return
    inverse=wall.matrix_world.inverted()
    for loop in obj.data.loops:
        p=inverse@(obj.matrix_world@obj.data.vertices[loop.vertex_index].co)
        hit,point,normal,index=wall.closest_point_on_mesh(p)
        if not hit: raise RuntimeError('W2 STOP: niche source wall UV cannot be sampled')
        polygon=wall.data.polygons[index]
        ids=list(polygon.loop_indices)[:3]
        tri=[wall.data.vertices[wall.data.loops[i].vertex_index].co for i in ids]
        uvs=[Vector((*source_uv.data[i].uv,0)) for i in ids]
        layer.data[loop.index].uv=barycentric_transform(point,*tri,*uvs).xy


def build_door_sidelight(name,width,height,side,glass,props,uv,transform,front):
    centre=side*(1.10-width)/2
    created=[]
    created.append(box(name+' sidelight glass',(centre,front+.054,.16+height/2),
                       (width-.05,.006,height-.05),glass,'authored:build_door_sidelight'))
    for sign in [-1,1]:
        created.append(box(name+' sidelight stile',(centre+sign*(width/2-.0125),front+.025,.16+height/2),
                           (.025,.05,height),props,'authored:build_door_sidelight',.003))
        created.append(box(name+' sidelight rail',(centre,front+.025,.16+height/2+sign*(height/2-.0125)),
                           (width-.05,.05,.025),props,'authored:build_door_sidelight',.003))
    for obj in created:
        if obj.data.materials[0]==props: set_constant_uv(obj,uv)
        obj.matrix_world=transform@obj.matrix_world
        obj['sourcePack']='KitBash3D Neo Tokyo 2'
        obj['materialProvenance']='Glass' if obj.data.materials[0]==glass else 'Props:Door_D frame atlas region'
    return created


def build_transom(name,width,height,door_height,material,transform,front,depth):
    obj=box(name+' transom',(0,front+depth/2,.16+door_height+height/2),
            (width,depth,height),material,'authored:build_transom',.003)
    obj.matrix_world=transform@obj.matrix_world
    obj['sourcePack']='KitBash3D Neo Tokyo 2';obj['materialProvenance']='MetalBlack'
    return obj


def build_doors(scene):
    study=json.loads((ROOT/'art/blender/get205/composition-frame/accepted-2026-10-16/study.json').read_text())
    records=[]
    for name,prefix,opening,role in [('Corner entry','Door_B',1.25,'corner'),('Life shop entry','Door_D',1.10,'life-front'),('Wing entry','Door_C',1.05,'corner-wing')]:
        recess=scene.objects[name+' recess'];opening_height=recess.dimensions.z
        basis=recess.matrix_world.to_3x3().to_4x4()
        root=recess.matrix_world.translation-basis.to_3x3()@Vector((0,0,.16+opening_height/2))
        transform=Matrix.Translation(root)@basis
        inverse=transform.inverted()
        handle=inverse@scene.objects[name+' handle'].matrix_world.translation
        handle_side=1 if handle.x>0 else -1
        # Retain the established opening/frame face, not a newly offset door.
        jamb=scene.objects[name+' jamb']
        front=min((inverse@(jamb.matrix_world@Vector(p))).y for p in jamb.bound_box)
        entry=next(e for e in study['entrances'] if e['name']==name)
        wall=next(o for o in scene.objects if o.get('sourceObject')==entry['sourceWall'] and o.get('composition_role')==role)
        wall_material=wall.data.materials[0]
        old=[o for o in scene.objects if o.type=='MESH' and o.name.startswith(name) and not o.name.endswith('threshold')]
        for obj in old: bpy.data.objects.remove(obj,do_unlink=True)
        parts=append_pack(scene,prefix)
        bb=[bounds(o) for o in parts]
        low=Vector([min(b[0][i] for b in bb) for i in range(3)])
        high=Vector([max(b[1][i] for b in bb) for i in range(3)])
        dimensions=high-low;centre_x=(low.x+high.x)/2
        # Preserve the opening centre. Only Door_D's leaf occupies one side
        # of it, leaving the approved fixed light opposite the existing handle.
        width_gap=opening-dimensions.x
        offset_x=handle_side*width_gap/2 if prefix=='Door_D' else 0
        source_transform=Matrix.Translation((offset_x,front,.16))@Matrix.Translation((-centre_x,-low.y,-low.z))
        original_sizes={o['sourceObject']:list(bounds(o)[1]-bounds(o)[0]) for o in parts}
        props=next(o.data.materials[0] for o in parts if o['sourceObject'].endswith('_Props'))
        if prefix=='Door_D':
            frame=next(o for o in parts if o['sourceObject']=='Door_D_Props')
            frame_uv=[d.uv.copy() for d in frame.data.uv_layers.active.data if d.uv.x>.75 and d.uv.y<.25]
            if not frame_uv: raise RuntimeError('W2 STOP: Door_D frame atlas region not found')
            uv=sum(frame_uv,Vector((0,0)))/len(frame_uv)
            glass=next(o.data.materials[0] for o in parts if o['sourceObject']=='Door_D_Glass')
        for obj in parts:
            source_name=obj['sourceObject'];obj.name=name+' W2 '+source_name
            world=obj.matrix_world.copy();obj.parent=None
            obj.matrix_world=transform@source_transform@world
            obj['w2_nativeScale']=1.0
            # Rotation/translation only; no geometry or UV edit on pack parts.
            assert all(abs(s-1)<1e-5 for s in obj.matrix_world.to_scale())
        reveal=box(name+' W2 niche reveal',(0,-.06,.16+opening_height/2),
                   (opening,.001,opening_height),wall_material,'authored:retain_niche_reveal')
        reveal.matrix_world=transform@reveal.matrix_world
        inherit_wall_uv(reveal,wall)
        fills=[]
        if prefix=='Door_D':
            fills=build_door_sidelight(name+' W2',width_gap,dimensions.z,-handle_side,glass,props,uv,transform,front)
        elif prefix=='Door_C':
            metal=next(o.data.materials[0] for o in parts if o['sourceObject']=='Door_C_MetalBlack')
            fills=[build_transom(name+' W2',dimensions.x,opening_height-dimensions.z,dimensions.z,metal,transform,front,dimensions.y)]
        records.append({'entry':name,'sourceAssembly':prefix,'nativeDimensions':list(dimensions),'scale':1,
                        'sourceParts':original_sizes,'openingCentre':list(root),'frontPlaneLocalY':front,
                        'thresholdUnchanged':name+' threshold','inheritedHandleSide':handle_side,
                        'sideGap':width_gap/2,'headGap':opening_height-dimensions.z,'fills':[o.name for o in fills],
                        'sidelightFrameUV':list(uv) if prefix=='Door_D' else None})
    return records


def mesh_object(name, vertices, faces, material, source):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(obj)
    mesh.materials.append(material)
    return provenance(obj,source)


def tube(name,points,radius,material,source):
    data=bpy.data.curves.new(name,'CURVE');data.dimensions='3D'
    data.bevel_depth=radius;data.bevel_resolution=3;data.resolution_u=12
    spline=data.splines.new('BEZIER');spline.bezier_points.add(len(points)-1)
    for p,co in zip(spline.bezier_points,points):
        p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    obj=bpy.data.objects.new(name,data);bpy.context.scene.collection.objects.link(obj)
    data.materials.append(material);return provenance(obj,source)


def poster(scene,source_name,name,centre,width,height):
    """Reuse the named printed pack mesh's UVs on a flush YZ notice plane."""
    original=append_pack(scene,source_name)[0]
    low,high=bounds(original)
    vertices=[]
    for v in original.data.vertices:
        p=original.matrix_world@v.co
        u=(p.x-low.x)/(high.x-low.x);z=(p.z-low.z)/(high.z-low.z)
        vertices.append((centre[0],centre[1]+(u-.5)*width,centre[2]+(z-.5)*height))
    obj=mesh_object(name,vertices,[tuple(p.vertices) for p in original.data.polygons],
                    original.data.materials[0],'pack:'+source_name)
    uv=obj.data.uv_layers.new()
    for dest,src in zip(uv.data,original.data.uv_layers.active.data): dest.uv=src.uv
    obj['sourceObject']=source_name;obj['sourcePack']='KitBash3D Neo Tokyo 2'
    obj['materialProvenance']='Props / KB3D_NTT_Props_diffuse.jpg / original poster UVs'
    bpy.data.objects.remove(original,do_unlink=True)
    return obj


def build_shelter(scene):
    steel=bpy.data.materials['Study dark steel'];metal=bpy.data.materials['Door metal']
    glass=bpy.data.materials['Study shelter glazing'];cyan=bpy.data.materials['Device cyan.001']
    for obj in list(scene.objects):
        if obj.name.startswith('Shelter '): bpy.data.objects.remove(obj,do_unlink=True)
    source='authored:build_shelter'
    # Rear glazing and its frame remain wholly inside the transit-glazing blocker.
    for y in [-5,-3.5,-2]:
        box('Shelter W2 rear post',(-5.42,y,1.17),(.06,.06,2.34),steel,source,.006)
    for y in [-5,-2]:
        box('Shelter W2 front column',(-4.7,y,1.17),(.07,.07,2.34),steel,source,.008)
    for z in [.26,2.25]:
        box('Shelter W2 rear rail',(-5.42,-3.5,z),(.06,3.06,.05),steel,source,.005)
    for y in [-4.25,-2.75]:
        box('Shelter W2 glass',(-5.44,y,1.255),(.012,1.44,1.94),glass,source)
    # A shallow folded roof fits exactly inside the old roof envelope.
    vertices=[]
    for y in [-5.225,-1.775]:
        for dz in [0,-.035]:
            for i in range(13):
                t=i/12;vertices.append((-5.475+1.55*t,y,2.38+.115*math.sin(math.pi*t)+dz))
    faces=[]
    for i in range(12):
        faces.extend([(i,i+1,27+i,26+i),(13+i,39+i,40+i,14+i)])
    faces += [(0,26,39,13),(12,25,51,38)]
    for base in [0,26]:
        faces += [(base+i,base+13+i,base+14+i,base+1+i) for i in range(12)]
    roof=mesh_object('Shelter W2 folded roof',vertices,faces,steel,source)
    bevel=roof.modifiers.new('Roof folded edges','BEVEL');bevel.width=.008;bevel.segments=3
    roof.modifiers.new('Roof normals','WEIGHTED_NORMAL')
    box('Shelter W2 rain gutter',(-5.445,-3.5,2.37),(.06,3.45,.055),steel,source,.009)
    box('Shelter W2 roof device strip',(-3.929,-3.5,2.355),(.012,3.20,.018),cyan,source,.002)
    # Three separate pressed-metal seats and four dividing arms.
    source='authored:build_bench'
    for y in [-4.43,-3.5,-2.57]:
        for x in [-4.72,-4.61,-4.50,-4.39]:
            box('Shelter W2 seat slat',(x,y,.50),(.092,.83,.045),metal,source,.016)
        for z in [.72,.84]:
            back=box('Shelter W2 back slat',(-4.78,y,z),(.045,.83,.09),metal,source,.014)
            back.rotation_euler.y=-.12
    for y in [-4.86,-3.965,-3.035,-2.14]:
        tube('Shelter W2 armrest',[(-4.76,y,.52),(-4.74,y,.72),(-4.47,y,.72),(-4.36,y,.62)],.019,metal,source)
    for y in [-4.55,-2.45]:
        box('Shelter W2 bench pedestal',(-4.55,y,.295),(.08,.09,.35),steel,source,.01)
        box('Shelter W2 bench foot',(-4.55,y,.145),(.40,.14,.05),steel,source,.012)
    # Retain the old ground-support envelope used by the frozen layer depth rule.
    for x in [-4.76,-4.34]:
        box('Shelter W2 seat bearer',(x,-3.5,.455),(.03,2.8,.035),steel,source,.004)
    for y in [-4.885,-2.115]:
        box('Shelter W2 seat end bearer',(-4.55,y,.455),(.45,.03,.035),steel,source,.004)
    source='authored:build_shelter'
    # One static timetable device: cyan lettering, not a cyan floodlight panel.
    box('Shelter W2 timetable housing',(-5.395,-4.58,1.50),(.08,.56,.64),steel,source,.018)
    box('Shelter W2 timetable glass',(-5.347,-4.58,1.50),(.005,.49,.57),metal,source,.008)
    data=bpy.data.curves.new('Shelter W2 timetable lettering','FONT')
    data.body='HIDZU\nTRANSIT\n\n18:40\n19:00\n19:20';data.size=.065;data.align_x='CENTER';data.align_y='CENTER';data.space_line=1.2
    obj=bpy.data.objects.new('Shelter W2 timetable lettering',data);scene.collection.objects.link(obj)
    # Local text x -> world y, y -> world z, normal -> +x.
    obj.matrix_world=Matrix(((0,0,1,-5.342),(1,0,0,-4.58),(0,1,0,1.50),(0,0,0,1)))
    data.materials.append(cyan);provenance(obj,source)
    box('Shelter W2 advertising frame',(-5.395,-3.98,1.00),(.08,.566,.731),steel,source,.014)
    poster(scene,'Posters_Props_E','Shelter W2 printed advertisement',(-5.349,-3.98,1.00),.516037,.680657)
    return {'seats':3,'armrests':4,'glazingBlocker':[-5.49,-5.03,.14,3.06],
            'adPoster':'pack:Posters_Props_E','adEmissive':False,'newLights':0,
            'devices':['HIDZU timetable lettering','roof strip'],'roofEnvelope':[1.55,3.45,.15]}


def finish_wall_barrier(scene):
    wall=scene.objects['East frontage wall']
    material=wall.data.materials[0].copy();material.name='W2 concrete wall panels'
    tree=material.node_tree
    brick=next(n for n in tree.nodes if n.type=='TEX_BRICK')
    pos=tree.nodes.new('ShaderNodeNewGeometry');sep=tree.nodes.new('ShaderNodeSeparateXYZ');comb=tree.nodes.new('ShaderNodeCombineXYZ')
    tree.links.new(pos.outputs['Position'],sep.inputs[0]);tree.links.new(sep.outputs['Y'],comb.inputs['X']);tree.links.new(sep.outputs['Z'],comb.inputs['Y'])
    tree.links.new(comb.outputs[0],brick.inputs['Vector'])
    brick.offset=0;brick.inputs['Brick Width'].default_value=1.83;brick.inputs['Row Height'].default_value=.82
    brick.inputs['Mortar Size'].default_value=.008
    wall.data.materials[0]=material;provenance(wall,'authored:finish_wall_panels')
    notices=[o for o in scene.objects if o.name.startswith('Recessed street notice')]
    for i,obj in enumerate(notices):
        centre=obj.location.copy();centre.x+=.014
        poster(scene,'Posters_Props_D',f'Recessed street notice W2 poster {i}',centre,1.25,.86)
        bpy.data.objects.remove(obj,do_unlink=True)
    for obj in list(scene.objects):
        if obj.name.startswith('Notice header'): bpy.data.objects.remove(obj,do_unlink=True)
    for obj in scene.objects:
        if obj.name.startswith(('Barrier','Red stripe')):
            for mod in obj.modifiers:
                if mod.type=='BEVEL': mod.segments=3
            provenance(obj,'authored:finish_barrier')
    return {'wallGeometry':'unchanged','panelSeamsMeters':[1.83,.82],
            'noticePoster':'pack:Posters_Props_D','notices':len(notices),'barrier':'same dimensions and W1 materials; rounded bevels'}


def build_planters(scene):
    asset_dir=OUT/'downloads/shrub_04'
    with bpy.data.libraries.load(str(asset_dir/'shrub_04_2k.blend'),link=False) as (src,dst):
        dst.objects=[name for name in src.objects if name.endswith('_LOD0')]
    originals={obj.name:obj for obj in dst.objects if obj and obj.type=='MESH'}
    if len(originals)!=4: raise RuntimeError('W2 STOP: expected four native shrub_04 branches')
    for material in set(m for o in originals.values() for m in o.data.materials):
        for node in material.node_tree.nodes:
            if node.type=='TEX_IMAGE' and node.image:
                path=asset_dir/'textures'/Path(node.image.filepath).name
                if not path.is_file(): raise RuntimeError('W2 STOP: missing plant texture '+str(path))
                node.image.filepath=str(path);node.image.reload()
    soil=bpy.data.materials.new('W2 planter soil');soil.use_nodes=True
    shader=soil.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(.035,.022,.012,1);shader.inputs['Roughness'].default_value=.9
    old=[o for o in scene.objects if o.name.startswith('Threshold planter')]
    records=[]
    for i,old_pot in enumerate(old):
        x,y=old_pot.location.xy;material=old_pot.data.materials[0]
        vertices=[]
        # Tapered shell with an open top, inset soil and a real rim.
        for half,z in [(.26,.02),(.31,.42),(.265,.42),(.225,.08)]:
            vertices += [(x+sx*half,y+sy*half,z) for sx,sy in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        faces=[(3,2,1,0),(12,13,14,15)]
        for ring in range(3):
            faces += [(ring*4+j,ring*4+(j+1)%4,(ring+1)*4+(j+1)%4,(ring+1)*4+j) for j in range(4)]
        pot=mesh_object(f'Threshold planter W2 shell {i}',vertices,faces,material,'authored:build_planters')
        bevel=pot.modifiers.new('Concrete rim bevel','BEVEL');bevel.width=.008;bevel.segments=3
        pot.modifiers.new('Concrete normals','WEIGHTED_NORMAL')
        box(f'Threshold planter W2 soil {i}',(x,y,.36),(.51,.51,.02),soil,'authored:build_planters',.006)
        bpy.data.objects.remove(old_pot,do_unlink=True)
        branches=[]
        for j,variant in enumerate(['c','d','b','c','d','a']):
            source=originals[f'shrub_04_{variant}_LOD0']
            obj=source.copy();obj.data=source.data;scene.collection.objects.link(obj)
            obj.name=f'Threshold planter W2 shrub {i} branch {j}'
            # Source branch meshes have local roots at zero; catalogue row
            # translations are discarded. Only rotation and translation follow.
            angle=math.radians(j*60+i*23)
            local_z=min(v.co.z for v in source.data.vertices)
            obj.parent=None;obj.matrix_world=Matrix.Translation((x+.07*math.cos(angle),y+.07*math.sin(angle),.37-local_z))@Matrix.Rotation(angle+.8,4,'Z')
            obj.hide_render=False;obj.hide_viewport=False;obj.hide_set(False)
            obj['sourceObject']=source.name;obj['sourcePack']='Poly Haven shrub_04 (CC0)'
            obj['w2_nativeScale']=1.;provenance(obj,'external:Poly Haven shrub_04/'+source.name)
            assert all(abs(s-1)<1e-6 for s in obj.matrix_world.to_scale())
            branches.append(obj)
        bpy.context.view_layer.update()
        # Actual transformed vertices, not inflated rotated bounding boxes.
        points=[o.matrix_world@v.co for o in branches for v in o.data.vertices]
        low=Vector([min(p[k] for p in points) for k in range(3)])
        high=Vector([max(p[k] for p in points) for k in range(3)])
        crown=high-low
        if crown.x>.48 or crown.y>.48 or high.z-.37>.30:
            raise RuntimeError('W2 STOP: native shrub exceeds approved crown; do not scale')
        records.append({'centre':[x,y],'shellMeters':[.62,.62,.40],'soilZ':.37,
                        'branches':6,'scale':1,'crownMeters':list(crown),'heightAboveSoil':high.z-.37,
                        'source':'https://polyhaven.com/a/shrub_04','licence':'CC0'})
    for obj in list(scene.objects):
        if obj.name.startswith('Clipped threshold shrub'): bpy.data.objects.remove(obj,do_unlink=True)
    for obj in originals.values(): bpy.data.objects.remove(obj,do_unlink=True)
    return records


def build_full_shrub(scene):
    """Deus-approved source exception: a full crown made of authored leaves."""
    approval=json.loads(JOURNAL.read_text()).get('approvedPlantException',{})
    if approval.get('approvedBy')!='Deus' or approval.get('source')!='authored:build_full_shrub':
        raise RuntimeError('W2 STOP: authored shrub requires the recorded Deus exception')
    for obj in list(scene.objects):
        if obj.name.startswith('Threshold planter W2 shrub '):
            bpy.data.objects.remove(obj,do_unlink=True)
    leaf_materials=[]
    for i,factor in enumerate([.82,.94,1.,1.08]):
        material=bpy.data.materials['Planter green'].copy();material.name=f'W2 authored leaf {i}'
        shader=next(n for n in material.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        shader.inputs['Base Color'].default_value=(.065*factor,.080*factor,.040*factor,1)
        shader.inputs['Roughness'].default_value=.38
        shader.inputs['Coat Weight'].default_value=.12;shader.inputs['Coat Roughness'].default_value=.3
        leaf_materials.append(material)
    twig=bpy.data.materials.new('W2 shrub twigs');twig.use_nodes=True
    twig.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.046,.029,.017,1)
    twig.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.75
    records=[]
    for i,(x,y) in enumerate([(-6.1,4.8),(-10,3.1),(-10.4,-1.6),(3.3,8)]):
        rng=random.Random(22700+i);vertices=[];faces=[];colours=[]
        # Staggered leaf shells form one crown, without a solid filler sphere.
        for count,radius in [(480,.202),(160,.155),(100,.105)]:
            for j in range(count):
                nz=1-2*(j+.5)/count
                angle=j*math.pi*(3-math.sqrt(5))+i*.73+rng.uniform(-.10,.10)
                n=Vector((math.sqrt(1-nz*nz)*math.cos(angle),math.sqrt(1-nz*nz)*math.sin(angle),nz))
                p=Vector((x+radius*n.x,y+radius*n.y,.515+.118*n.z))
                normal=Vector((n.x,n.y,n.z*1.4)).normalized()
                tangent=normal.cross(Vector((0,0,1)))
                if tangent.length<.01: tangent=Vector((1,0,0))
                tangent.normalize();bitangent=normal.cross(tangent).normalized()
                twist=rng.uniform(0,math.tau)
                u=math.cos(twist)*tangent+math.sin(twist)*bitangent
                v=normal.cross(u).normalized()
                length=rng.uniform(.037,.050);width=length*rng.uniform(.42,.55)
                offset=len(vertices)
                # Pointed oval with a raised central vein and gently folded edges.
                shape=[(-.5,0,0),(-.18,-.48,-.04),(.22,-.42,-.03),(.5,0,0),(.22,.42,-.03),(-.18,.48,-.04),(0,0,.055)]
                vertices += [tuple(p+u*(a*length)+v*(b*width)+normal*(c*length)) for a,b,c in shape]
                faces += [(offset+6,offset+k,offset+(k+1)%6) for k in range(6)]
                colours += [rng.randrange(4)]*6
        obj=mesh_object(f'Threshold planter W2 full shrub {i}',vertices,faces,leaf_materials[0],'authored:build_full_shrub')
        for material in leaf_materials[1:]: obj.data.materials.append(material)
        for polygon,index in zip(obj.data.polygons,colours): polygon.material_index=index;polygon.use_smooth=True
        obj['w2_authoredLeafCount']=740;obj['w2_species']='unnamed';obj['w2_sourceException']='Deus 2026-10-22'
        for j in range(7):
            a=j*math.tau/7+i*.4
            tube(f'Threshold planter W2 shrub stem {i}-{j}',[(x,y,.37),(x+.045*math.cos(a),y+.045*math.sin(a),.46),(x+.15*math.cos(a),y+.15*math.sin(a),.535)],.0025,twig,'authored:build_full_shrub')
        bpy.context.view_layer.update();low,high=bounds(obj);crown=high-low
        if crown.x>.48 or crown.y>.48 or high.z>.67 or low.z<.37:
            raise RuntimeError('W2 STOP: authored crown exceeds approved envelope')
        records.append({'centre':[x,y],'source':'authored:build_full_shrub','leaves':740,
                        'crownMeters':list(crown),'heightAboveSoil':high.z-.37,'planterUnchanged':True})
    return records


def restore_column_bases(scene):
    records=[]
    for obj in scene.objects:
        if not obj.name.startswith(('Shelter W2 rear post','Shelter W2 front column')): continue
        low,high=bounds(obj);inverse=obj.matrix_world.inverted()
        for vertex in obj.data.vertices:
            point=obj.matrix_world@vertex.co
            if abs(point.z-low.z)<1e-5:
                point.z=0.;vertex.co=inverse@point
        obj.data.update()
        records.append({'object':obj.name,'bottomBefore':low.z,'bottomAfter':0.,'topUnchanged':high.z})
    if len(records)!=5: raise RuntimeError('Expected the five authored shelter supports')
    return records


def verify_layers(scene,folder):
    from bpy_extras.object_utils import world_to_camera_view
    original=json.loads((ROOT/'the-getaway/public/environment/hidzu-wet/manifest.json').read_text())
    records=[]
    for layer in original['layers']:
        base=[]
        for obj in scene.objects:
            if obj.type!='MESH' or w1.layer_for(obj)!=layer['id']: continue
            for vertex in obj.data.vertices:
                point=obj.matrix_world@vertex.co
                if point.z<.6: base.append((1-world_to_camera_view(scene,scene.camera,point).y)*992)
        depth=max(base) if base else {'shelter':790,'wall':790,'barrier':560}.get(layer['id'],1000)
        records.append({'layer':layer['id'],'before':layer['depth'],'after':round(depth+8,3)})
    dump(folder/'layer-depth-check.json',records)
    if any(r['before']!=r['after'] for r in records): raise RuntimeError('W2 STOP: layer registration differs')
    return records


def export_review(scene,folder,source):
    """Run the frozen W1 exporter into an unpublished W2 review directory.

    Only output paths and W2's approved validation contract are supplied here.
    Layer selection, holdouts, projection, render settings and Lanczos are the
    unchanged export_wet.py implementation, whose hash is in the fingerprint.
    """
    journal=json.loads(JOURNAL.read_text())
    latest=json.loads((source.parent/'pass.json').read_text())
    assert latest['palettePassed']
    verify_layers(scene,folder);verify(scene,folder)
    saved=folder/'wet.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(saved))
    export_journal=folder/'export-journal.json'
    dump(export_journal,{'passes':[{'render':latest['render'],'wetSourceSha256':w1.sha(saved)}]})
    path=ROOT/'art/blender/get205/composition-frame/runtime-export/export_wet.py'
    spec=importlib.util.spec_from_file_location('frozen_w1_export',path)
    exporter=importlib.util.module_from_spec(spec);spec.loader.exec_module(exporter)
    exporter.GENERATED=folder;exporter.PUBLIC=folder/'plates';exporter.JOURNAL=export_journal
    def check_palette(record,metrics,source_sha):
        delta={k:round(metrics[k]-v,1) for k,v in METRICS.items()}
        if any(abs(v)>2 for v in delta.values()): raise RuntimeError('W2 STOP: palette outside approved +/-2 points '+str(delta))
        return {'passed':True,'measurements':metrics,'deltaPoints':delta,'sourceSha256':source_sha}
    exporter.check_palette=check_palette
    original_verify=w1.verify_scene
    w1.verify_scene=lambda current,name:verify(current,folder)
    try: exporter.render()
    finally: w1.verify_scene=original_verify
    # Pillow/NumPy run in the existing uv environment, outside Blender.
    # The same immutable exporter does the downsampling and registration check.
    finish=folder/'finish.py'
    finish.write_text('import importlib.util,json\nfrom pathlib import Path\n'
        +f'p=Path({str(path)!r}); folder=Path({str(folder)!r})\n'
        +'s=importlib.util.spec_from_file_location("frozen_export",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)\n'
        +'m.GENERATED=folder;m.PUBLIC=folder/"plates";m.JOURNAL=folder/"export-journal.json"\n'
        +f'target={METRICS!r}\n'
        +'def gate(j,metrics,sha):\n'
        +' d={k:round(metrics[k]-v,1) for k,v in target.items()}\n'
        +' if any(abs(v)>2 for v in d.values()): raise RuntimeError("W2 STOP: palette outside approved band "+str(d))\n'
        +' return {"passed":True,"deltaPoints":d,"measurements":metrics,"sourceSha256":sha}\n'
        +'m.check_palette=gate;m.finish()\n')
    w1.subprocess.run(['/opt/homebrew/bin/uv','run','--with','pillow','--with','numpy','python','-I',str(finish)],check=True)
    report=json.loads(export_journal.read_text())
    journal['export']={**report['export'],'directory':str(folder.relative_to(ROOT)),'published':False,
                       'fingerprintDiff':str((folder/'fingerprint-diff.json').relative_to(ROOT)),
                       'frozenExporterSha256':w1.sha(path),'pipelineImplementation':'unchanged export_wet.py; W2 paths and approved validation supplied'}
    journal['layerRegistrationStop']['fixApplied']=True
    journal['status']='exported-review-only-awaiting-live-proof';journal['stage']='export'
    dump(JOURNAL,journal)


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--stage',choices=['ground','doors','shelter','plants','full-shrub','column-bases','timetable','panels','ad-visible','ground-treatment','door-tint','paint-wear','wall-posters','export'],required=True)
    parser.add_argument('--pass-id',default='step-1-ground')
    parser.add_argument('--input',type=Path)
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    journal=json.loads(JOURNAL.read_text());assert journal['review']['step1Authorized']
    assert w1.sha(WET)==BASE_SHA
    assert '/' not in args.pass_id and '..' not in args.pass_id
    folder=OUT/args.pass_id;folder.mkdir(exist_ok=False)
    source=WET if args.stage=='ground' else args.input
    if source is None or not source.resolve().is_relative_to(OUT.resolve()) and source!=WET:
        raise RuntimeError('W2 input must be an owned derivative')
    bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False,use_scripts=False)
    scene=bpy.context.scene
    if args.stage=='export':
        export_review(scene,folder,source.resolve());return
    for material in bpy.data.materials: material.use_fake_user=True
    if args.stage=='ground':
        dump(OUT/'fingerprint-before.json',snapshot(scene))
        groups=crossing_groups(scene)
        result={'kerbs':build_kerbs(scene),'paving':build_paving(scene,groups),'paint':build_crossing_paint(scene,groups)}
        stage=1
    elif args.stage=='doors':
        result={'doors':build_doors(scene)};stage=2
    elif args.stage=='shelter':
        result={'shelter':build_shelter(scene),'wallBarrier':finish_wall_barrier(scene)};stage=3
    elif args.stage=='plants':
        result={'plants':build_planters(scene)};stage=4
    elif args.stage=='full-shrub':
        result={'plants':build_full_shrub(scene)};stage=4
    elif args.stage=='ground-treatment':
        result=soften_ground_treatment(scene);stage=4
    elif args.stage=='door-tint':
        result=preview_wing_door_tint(scene);stage=4
    elif args.stage=='paint-wear':
        result=soften_crossing_wear(scene);stage=4
    elif args.stage=='wall-posters':
        result=replace_wall_posters(scene);stage=4
    elif args.stage=='timetable':
        names=['Shelter W2 timetable housing','Shelter W2 timetable glass','Shelter W2 timetable lettering']
        for name in names:
            obj=scene.objects[name]
            assert abs(obj.location.z-1.65)<.0001
            obj.location.z=1.20
        result={'timetable':{'objects':names,'beforeCentreZ':1.65,'afterCentreZ':1.20,
                            'reason':'Timetable hidden by roof in live 200% view; lower within existing frame.'}}
        stage=4
    elif args.stage=='panels':
        # Placement-only correction of the two authored devices. Original W1
        # frame, glass blocker, lighting and all support geometry stay frozen.
        for name in ['Shelter W2 timetable housing','Shelter W2 timetable glass','Shelter W2 timetable lettering']:
            obj=scene.objects[name]
            assert abs(obj.location.z-1.20)<.0001 and abs(obj.location.y+2.42)<.0001
            obj.location.y=-4.58;obj.location.z=1.50
        scene.objects['Shelter W2 advertising frame'].location.y=-2.42
        # poster() writes mesh coordinates in world space, with identity transform.
        poster_obj=scene.objects['Shelter W2 printed advertisement']
        assert poster_obj.location.length<.0001
        poster_obj.location.y=2.16
        result={'panels':{'timetableCentre':[-5.395,-4.58,1.50],
                          'advertisementCentre':[-5.395,-2.42,1.57],
                          'reason':'Claude visual review: make timetable visible at reading height through open end.'}}
        stage=4
    elif args.stage=='ad-visible':
        # Keep the pack poster visible beside the timetable, still flush to the
        # same glazing/frame and above the existing bench. No new surface/blocker.
        frame=scene.objects['Shelter W2 advertising frame']
        assert abs(frame.location.y+2.42)<.0001
        frame.location.y=-3.98;frame.location.z=1.00
        scene.objects['Shelter W2 printed advertisement'].location.y=.60
        scene.objects['Shelter W2 printed advertisement'].location.z=-.57
        result={'advertisement':{'centre':[-5.395,-3.98,1.00],
                                 'sizeUnchanged':True,'source':'pack:Posters_Props_E',
                                 'reason':'Swap hid the poster completely; show it beside the timetable within the same frame.'}}
        stage=4
    else:
        result={'shelterSupports':restore_column_bases(scene)};stage=4
    bpy.context.view_layer.update()
    diff=verify(scene,folder)
    if args.stage in ['column-bases','timetable','panels','ad-visible','ground-treatment','door-tint','paint-wear','wall-posters']: result['layers']=verify_layers(scene,folder)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'scene.blend'))
    render=w1.preview(scene,folder)
    deltas={k:round(render['metrics'][k]-v,1) for k,v in METRICS.items()}
    record={'stage':stage,'changes':result,'fingerprint':diff,'render':render,'paletteDeltaPoints':deltas,'palettePassed':all(abs(v)<=2 for v in deltas.values())}
    dump(folder/'pass.json',record)
    journal['passes']=[json.loads(p.read_text()) for p in sorted(OUT.glob('step-*/pass.json'))]
    journal['objects']=[{'name':o.name,'source':o.get('w2_source'),'layer':w1.layer_for(o)} for o in scene.objects if o.get('w2_source')]
    journal['stage']=args.stage
    journal['status']=args.stage+'-awaiting-inspection' if record['palettePassed'] else 'stopped-palette-outside-approved-band'
    dump(JOURNAL,journal)
    print('W2_PASS',json.dumps({'stage':stage,'palette':render['metrics'],'deltas':deltas,'passed':record['palettePassed']}),flush=True)
    if not record['palettePassed']: raise RuntimeError('W2 STOP: palette outside accepted +/-2 points')


if __name__=='__main__': main()
