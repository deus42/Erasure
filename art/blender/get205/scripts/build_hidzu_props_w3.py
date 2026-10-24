"""W3 source derivatives. Accepted W2 source and public runtime stay untouched.

Blender --background --factory-startup --disable-autoexec --python-exit-code 1
  --python art/blender/get205/scripts/build_hidzu_props_w3.py -- --pass cafe-01
"""
import argparse
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import build_hidzu_props_w2 as w2
import build_hidzu_wet_v1 as w1

ROOT = Path(__file__).resolve().parents[4]
OUT = ROOT / 'art/blender/get205/.generated/hidzu-props-w3'
JOURNAL = ROOT / 'art/blender/get205/manifests/hidzu-props-w3.json'
SOURCE = ROOT / 'art/blender/get205/.generated/hidzu-props-w2/step-8-distinct-posters/scene.blend'
PAVEMENT_Z = .14


def dump(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n')


def mark(obj, source, layer):
    obj['w3_source'] = source
    obj['w3_layer'] = layer
    return obj


def material(name, color, roughness=.65, metallic=0):
    mat = bpy.data.materials.new('W3 ' + name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metallic
    return mat


def box(name, center, size, mat, source, layer='cafe', bevel=.008):
    return mark(w2.box('W3 ' + name, center, size, mat, source, bevel), source, layer)


def tube(name, points, radius, mat, source, layer='cafe'):
    return mark(w2.tube('W3 ' + name, points, radius, mat, source), source, layer)


def pack(scene, prefix, name, bottom, angle, layer):
    """Rigid placement of the complete native assembly; never rescales its mesh."""
    parts = w2.append_pack(scene, prefix)
    bounds = [w2.bounds(o) for o in parts]
    low = Vector([min(pair[0][i] for pair in bounds) for i in range(3)])
    high = Vector([max(pair[1][i] for pair in bounds) for i in range(3)])
    base = Vector(((low.x + high.x) / 2, (low.y + high.y) / 2, low.z))
    transform = Matrix.Translation(bottom) @ Matrix.Rotation(angle, 4, 'Z') @ Matrix.Translation(-base)
    for obj in parts:
        obj.matrix_world = transform @ obj.matrix_world
        obj.name = 'W3 ' + name + ' ' + obj['sourceObject']
        mark(obj, 'pack:' + obj['sourceObject'], layer)
        obj['w3_native_dimensions'] = list(high - low)
    bpy.context.view_layer.update()
    return parts


def striped_awning(mat):
    """Recolour approved fabric, retaining the named native Awning_A geometry."""
    tree = mat.node_tree
    shader = tree.nodes.get('Principled BSDF')
    coord = tree.nodes.new('ShaderNodeTexCoord')
    separate = tree.nodes.new('ShaderNodeSeparateXYZ')
    tree.links.new(coord.outputs['Generated'], separate.inputs[0])
    wave = tree.nodes.new('ShaderNodeMath'); wave.operation = 'MULTIPLY'
    tree.links.new(separate.outputs['X'], wave.inputs[0]); wave.inputs[1].default_value = 20
    modulo = tree.nodes.new('ShaderNodeMath'); modulo.operation = 'PINGPONG'
    tree.links.new(wave.outputs[0], modulo.inputs[0]); modulo.inputs[1].default_value = 1
    band = tree.nodes.new('ShaderNodeMath'); band.operation = 'GREATER_THAN'
    tree.links.new(modulo.outputs[0], band.inputs[0]); band.inputs[1].default_value = .5
    mix = tree.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value = (.025, .055, .038, 1)
    mix.inputs[2].default_value = (.38, .34, .25, 1)
    tree.links.new(band.outputs[0], mix.inputs[0]); tree.links.new(mix.outputs[0], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = .8


def build_cafe_menu_board(scene):
    """Deus-approved native authored A-board: 0.55 m wide, 1.0 m tall."""
    source = 'authored:build_cafe_menu_board'
    x, y, floor = -7.80, -.50, PAVEMENT_Z
    frame = material('menu timber frame', (.10, .065, .036), .78)
    slate = material('menu chalkboard', (.016, .026, .022), .94)
    chalk = material('menu chalk', (.46, .43, .34), .96)
    metal = material('menu hinge', (.045, .048, .040), .55, .5)
    # Width and height include the frame. Feet open within a 0.55 m square.
    foot, top = floor + .0175, floor + .9825
    span = top - foot
    slope = .2575 / span
    created = []
    for side in [-1, 1]:
        def face(z):
            return x + side * slope * (top - z)
        for offset in [-.2575, .2575]:
            obj = tube('menu leg', [(x+side*.2575,y+offset,foot), (x,y+offset,top)], .0175, frame, source)
            created.append(obj)
        for z in [floor+.25, top]:
            created.append(tube('menu crosspiece', [(face(z),y-.2575,z), (face(z),y+.2575,z)], .0175, frame, source))
        low, high = floor + .275, floor + .955
        vertices = [(face(z),y+dy,z) for dy,z in [(-.235,low),(.235,low),(.235,high),(-.235,high)]]
        obj = w2.mesh_object('W3 menu chalkboard', vertices, [(0,1,2,3)], slate, source)
        mark(obj, source, 'cafe');created.append(obj)
        # Graphic-only menu: no invented prices, lore, interaction or light.
        if side == 1:
            right = Vector((0,1,0)); up = Vector((-slope,0,1)).normalized()
            normal = right.cross(up)
            data = bpy.data.curves.new('W3 menu heading', 'FONT')
            data.body = 'MENU';data.size = .065;data.align_x = 'CENTER'
            text = bpy.data.objects.new('W3 menu heading', data);scene.collection.objects.link(text)
            text.matrix_world = Matrix.Translation((face(floor+.84)+.003,y,floor+.84)) @ Matrix((right,up,normal)).transposed().to_4x4()
            data.materials.append(chalk);mark(text,source,'cafe');created.append(text)
            for z, half in [(floor+.76,.15),(floor+.63,.13),(floor+.54,.16),(floor+.45,.11)]:
                created.append(tube('menu chalk line', [(face(z)+.003,y-half,z),(face(z)+.003,y+half,z)], .0025, chalk, source))
    created.append(tube('menu top hinge', [(x,y-.25,top),(x,y+.25,top)], .01, metal, source))
    for offset in [-.22,.22]:
        created.append(tube('menu stay', [(x-.15,y+offset,floor+.42),(x+.15,y+offset,floor+.42)], .006, metal, source))
    bpy.context.view_layer.update()
    bounds = [w2.bounds(o) for o in created]
    low = [min(b[0][i] for b in bounds) for i in range(3)]
    high = [max(b[1][i] for b in bounds) for i in range(3)]
    assert high[1]-low[1] <= .551 and high[2]-floor <= 1.001, (low,high)
    return {'source':source,'center':[x,y],'widthMeters':.55,'heightMeters':1.,'bounds':[low,high],'shelterClearanceMeters':round(-5.49-(x+.275),3)}


def build_cafe(scene):
    steel = material('cafe painted steel', (.035, .042, .040), .58, .4)
    timber = material('cafe worn timber', (.12, .078, .040), .68)
    fabric = material('awning green cream', (.03, .06, .04), .8)
    striped_awning(fabric)
    rear, front = -7.98, -6.27449462890625
    south, north = -6.69, -1.542874755859375
    parts = pack(scene, 'Awning_A', 'cafe canopy', ((rear+front)/2, (south+north)/2, 2.248232374191284), math.pi/2, 'cafe')
    for obj in parts:
        if obj['sourceObject'] == 'Awning_A_Props':
            obj.data = obj.data.copy(); obj.data.materials.clear(); obj.data.materials.append(fabric)
    # Four end posts only. No middle post in the 1.71 m through-route.
    for x, top in [(rear, 3.44), (front, 2.68)]:
        for y in [south+.06, north-.06]:
            tube('cafe frame upright', [(x,y,PAVEMENT_Z), (x,y,top)], .04, steel, 'authored:build_cafe_frame')
        box('cafe frame beam', (x,(south+north)/2,top), (.08,north-south,.12), steel, 'authored:build_cafe_frame')
    for y in [south+.06,north-.06]:
        tube('cafe frame end', [(rear,y,3.44),(front,y,2.68)], .035, steel, 'authored:build_cafe_frame')
    for table, (x,y) in enumerate([(-7.62,-5.8),(-7.62,-3.9)]):
        # Slatted square tops, pedestal and two side-facing chairs.
        for slat in range(5):
            box(f'cafe table {table} slat {slat}', (x-.24+slat*.12,y,.89), (.112,.60,.035), timber, 'authored:build_cafe_tables', bevel=.007)
        tube(f'cafe table {table} pedestal', [(x,y,.19),(x,y,.87)], .032, steel, 'authored:build_cafe_tables')
        for dx,dy in [(.24,0),(0,.24)]:
            box(f'cafe table {table} foot', (x,y,.17), (dx*2+.04,dy*2+.04,.045), steel, 'authored:build_cafe_tables')
        for side in [-1,1]:
            cy=y+side*.57
            for slat in range(4):
                box(f'cafe chair {table} {side} seat {slat}', (x-.15+slat*.10,cy,.60), (.092,.38,.025), timber, 'authored:build_cafe_chairs', bevel=.005)
            for dx in [-.16,.16]:
                for dy in [-.15,.15]:
                    tube(f'cafe chair {table} {side} leg', [(x+dx,cy+dy,.15),(x+dx,cy+dy,.60)], .012, steel, 'authored:build_cafe_chairs')
                tube(f'cafe chair {table} {side} back', [(x+dx,cy+side*.16,.58),(x+dx,cy+side*.18,1.03)], .014, steel, 'authored:build_cafe_chairs')
            for z in [.86,.97]:
                box(f'cafe chair {table} {side} back slat', (x,cy+side*.18,z), (.36,.025,.07), timber, 'authored:build_cafe_chairs', bevel=.005)
    # Copy the accepted complete W2 planter, including its approved authored shrub.
    originals=[o for o in scene.objects if o.name in ['Threshold planter W2 shell 0','Threshold planter W2 soil 0','Threshold planter W2 full shrub 0'] or o.name.startswith('Threshold planter W2 shrub stem 0-')]
    assert len(originals)==10, [o.name for o in originals]
    for i,xy in enumerate([(-7.65,-7.10),(-7.65,-1.20)]):
        offset=Vector((xy[0]+6.1,xy[1]-4.8,PAVEMENT_Z))
        for original in originals:
            obj=original.copy();scene.collection.objects.link(obj)
            obj.matrix_world=Matrix.Translation(offset)@original.matrix_world
            obj.name=f'W3 cafe planter {i} '+original.name
            mark(obj,'accepted:W2/'+original.get('w2_source','unknown'),'cafe')
    # State geometry sits before the existing low glazing; no facade edits.
    shutter = material('cafe shutter',(.10,.115,.105),.62,.5)
    for y in [-5.75,-4.45]:
        box('cafe shutter cassette',(-8.10,y,1.43),(.12,1.27,.14),steel,'authored:build_cafe_shutters')
        for j in range(12):
            obj=box('cafe closed shutter',(-8.07,y,.48+j*.073),(.045,1.22,.07),shutter,'authored:build_cafe_shutters',bevel=.004)
            obj['w3_state']='closed';obj.hide_render=True
    menu = build_cafe_menu_board(scene)
    return {'awning':'pack:Awning_A','nativeScale':1,'frame':'four end posts','tableCenters':[[-7.62,-5.8],[-7.62,-3.9]],'tables':2,'chairs':4,'planters':2,'menuBoard':menu}


def build_trees(scene):
    directory=OUT/'downloads/tree_small_02'
    with bpy.data.libraries.load(str(directory/'tree_small_02_1k.blend'),link=False) as (src,dst):
        dst.objects=['tree_small_02_LOD0']
    original=dst.objects[0]
    for mat in original.data.materials:
        for node in mat.node_tree.nodes:
            if node.type=='TEX_IMAGE' and node.image:
                path=directory/'textures'/Path(node.image.filepath.replace('\\','/')).name
                if not path.is_file():raise RuntimeError('W3 missing tree texture '+str(path))
                node.image.filepath=str(path);node.image.reload()
    steel=material('tree grate',(.045,.052,.05),.7,.5)
    rows=[]
    for i,(x,y,angle) in enumerate([(-6.8,-8.55,math.pi/2),(-3.3,-9.6,0)]):
        obj=original.copy();scene.collection.objects.link(obj)
        obj.matrix_world=Matrix.Translation((x,y,PAVEMENT_Z+.024104))@Matrix.Rotation(angle,4,'Z')
        obj.name=f'W3 tree {i} tree_small_02_LOD0'
        obj.hide_render=False;obj.hide_set(False);obj.hide_viewport=False
        mark(obj,'external:Poly Haven/tree_small_02/tree_small_02_LOD0',f'tree-{i}')
        # Native trunk root is zero. Keep root position and full native size.
        for q in range(-5,6):
            for side in [-1,1]:
                # Open central 0.24 m square around the trunk.
                lo=.13 if abs(q)<=1 else 0
                length=.47-lo
                box(f'tree {i} grate bar', (x+q*.085,y+side*(lo+length/2),PAVEMENT_Z+.012),(.022,length,.024),steel,'authored:build_tree_grates',f'tree-{i}',.002)
        for dx,dy,sx,sy in [(0,-.49,1,.025),(0,.49,1,.025),(-.49,0,.025,1),(.49,0,.025,1)]:
            box(f'tree {i} grate rim',(x+dx,y+dy,PAVEMENT_Z+.012),(sx,sy,.025),steel,'authored:build_tree_grates',f'tree-{i}',.003)
        bpy.context.view_layer.update();low,high=w2.bounds(obj)
        rows.append({'root':[x,y],'nativeScale':1,'rotationDegrees':math.degrees(angle),'bounds':[list(low),list(high)],'source':'https://polyhaven.com/a/tree_small_02','licence':'CC0'})
    bpy.data.objects.remove(original,do_unlink=True)
    return rows


def build_street_objects(scene):
    steel=material('street steel',(.045,.049,.043),.6,.5)
    wood=material('shrine dark wood',(.12,.065,.030),.7)
    roof=material('shrine roof',(.04,.045,.040),.65,.25)
    boxmat=material('courier cardboard',(.22,.145,.072),.9)
    tape=material('parcel tape',(.33,.26,.17),.65)
    rubber=material('trolley tyres',(.012,.014,.014),.9)
    # Lamp pole is 2.8 m from the pavement, with the original complete fixture.
    x,y=-3.35,3.8
    tube('lamp pole',[(x,y,PAVEMENT_Z),(x,y,PAVEMENT_Z+2.8)],.045,steel,'authored:build_lamp_pole','lamp')
    box('lamp base',(x,y,PAVEMENT_Z+.045),(.22,.22,.09),steel,'authored:build_lamp_pole','lamp',.02)
    pack(scene,'Lamp_A','crossing lamp',(x,y-.06,PAVEMENT_Z+2.45),0,'lamp')
    light=bpy.data.lights.new('W3 crossing practical','AREA');light.energy=12
    light.color=(1,.70,.43);light.shape='DISK';light.size=.35
    obj=bpy.data.objects.new('W3 crossing practical',light);scene.collection.objects.link(obj)
    obj.location=(x,y-.08,2.78);obj.rotation_euler=(0,0,0)
    mark(obj,'authored:build_lamp_pole','lamp')
    for i,xy in enumerate([(-4.7,-6.1),(-5.6,3.6)]):
        pack(scene,'RubbishBin',f'bin {i}',(*xy,PAVEMENT_Z),math.pi/2,'bin-'+str(i))
    pack(scene,'Vending_D','coffee machine',(-6.6,-.60,PAVEMENT_Z),math.pi/2,'vending')
    # Hokora stands in the wall gap. Its approach stays on the narrow pavement.
    x,y=-11,3.48
    box('shrine stone foot',(x,y,.20),(.68,.48,.24),steel,'authored:build_hokora','shrine',.02)
    box('shrine floor',(x,y,.42),(.60,.42,.09),wood,'authored:build_hokora','shrine')
    box('shrine back',(x,y+.17,.75),(.55,.045,.64),wood,'authored:build_hokora','shrine')
    for dx in [-.255,.255]:
        box('shrine side',(x+dx,y,.75),(.045,.38,.64),wood,'authored:build_hokora','shrine')
        box('shrine front post',(x+dx,y-.19,.75),(.045,.045,.70),wood,'authored:build_hokora','shrine')
    vertices=[(x-.4,y-.29,1.07),(x,y-.29,1.35),(x+.4,y-.29,1.07),(x-.4,y+.29,1.07),(x,y+.29,1.35),(x+.4,y+.29,1.07)]
    obj=w2.mesh_object('W3 shrine pitched roof',vertices,[(0,1,4,3),(1,2,5,4)],roof,'authored:build_hokora')
    mark(obj,'authored:build_hokora','shrine');mod=obj.modifiers.new('Roof thickness','SOLIDIFY');mod.thickness=.04
    box('shrine altar',(x,y+.04,.54),(.23,.17,.12),wood,'authored:build_hokora','shrine')
    pack(scene,'Lantern_A','shrine lantern',(x+.49,y,.27),0,'shrine')
    # Daisya with low deck, four wheels, handle and secured delivery cartons.
    x,y=1.9,9.45
    box('trolley deck',(x,y,.34),(.55,.85,.055),steel,'authored:build_courier_trolley','trolley',.025)
    for dx in [-.21,.21]:
        for dy in [-.30,.30]:
            bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=.075,depth=.045,location=(x+dx,y+dy,.235),rotation=(0,math.pi/2,0))
            obj=bpy.context.object;obj.name='W3 trolley wheel';obj.data.materials.append(rubber)
            mark(obj,'authored:build_courier_trolley','trolley')
        tube('trolley handle',[(x+dx,y+.34,.35),(x+dx,y+.34,.98)],.018,steel,'authored:build_courier_trolley','trolley')
    tube('trolley handle grip',[(x-.21,y+.34,.98),(x+.21,y+.34,.98)],.022,steel,'authored:build_courier_trolley','trolley')
    for i,(dy,z,depth,height) in enumerate([(-.13,.57,.48,.40),(-.13,.90,.40,.26)]):
        box(f'courier carton {i}',(x,y+dy,z),(.45,depth,height),boxmat,'authored:build_courier_trolley','trolley',.008)
        box(f'courier tape {i}',(x,y+dy,z+height/2+.002),(.055,depth,.003),tape,'authored:build_courier_trolley','trolley',0)
        data=bpy.data.curves.new('W3 FRAGILE','FONT');data.body='FRAGILE';data.size=.055;data.align_x='CENTER'
        obj=bpy.data.objects.new('W3 FRAGILE carton print',data);scene.collection.objects.link(obj)
        obj.location=(x,y+dy-depth/2-.003,z);obj.rotation_euler=(math.pi/2,0,0);data.materials.append(steel)
        mark(obj,'authored:build_courier_trolley','trolley')
    return {'lampPoleMeters':2.8,'lampWatts':12,'lampColor':[1,.70,.43],'vending':'Vending_D','bins':2,'shrine':[-11,3.48],'trolley':[1.9,9.45]}


def snapshot(scene):
    result=w1.fingerprint(scene)
    result['materials']={m.name:w2.node_stamp(m.node_tree) for m in bpy.data.materials}
    result['world']=w2.node_stamp(scene.world.node_tree)
    result['light']={o.name:{'energy':o.data.energy,'color':list(o.data.color),'nodes':w2.node_stamp(o.data.node_tree)} for o in scene.objects if o.type=='LIGHT'}
    result['exposure']=scene.view_settings.exposure
    result['frozenFiles']={str(p.relative_to(ROOT)):w1.sha(p) for p in [ROOT/'art/blender/get205/composition-frame/runtime-export/export.py',ROOT/'art/blender/get205/composition-frame/runtime-export/export_wet.py',ROOT/'the-getaway/src/game/level0/episode/hidzuAcceptedGeometry.ts']}
    return json.loads(json.dumps(result))


def verify(before,scene,folder):
    after=snapshot(scene)
    old={o['name']:o for o in before['objects']}; new={o['name']:o for o in after['objects']}
    failures=[k for k in ['camera','world','exposure','frozenFiles'] if before[k]!=after[k]]
    failures += ['object:'+n for n,v in old.items() if new.get(n)!=v]
    failures += ['material:'+n for n,v in before['materials'].items() if after['materials'].get(n)!=v]
    failures += ['light:'+n for n,v in before['light'].items() if after['light'].get(n)!=v]
    diff={'matches':not failures,'failures':failures,'preservedObjects':len(old),'newObjects':sorted(set(new)-set(old))}
    dump(folder/'fingerprint-after.json',after);dump(folder/'fingerprint-diff.json',diff)
    if failures:raise RuntimeError('W3 STOP: frozen source changed '+str(failures))
    return diff


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--pass',dest='pass_name',required=True)
    parser.add_argument('--street',action='store_true')
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    journal=json.loads(JOURNAL.read_text());assert journal['authority']['step1Authorized']
    folder=OUT/args.pass_name;folder.mkdir(parents=True,exist_ok=False)
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE),load_ui=False,use_scripts=False)
    scene=bpy.context.scene;before=snapshot(scene);dump(folder/'fingerprint-before.json',before)
    result={'cafe':build_cafe(scene)}
    if args.street:
        result['trees']=build_trees(scene);result['street']=build_street_objects(scene)
    bpy.context.view_layer.update();diff=verify(before,scene,folder)
    scene.cycles.samples=256
    saved=folder/'scene.blend';bpy.ops.wm.save_as_mainfile(filepath=str(saved))
    render=w1.preview(scene,folder)
    delta={k:round(render['metrics'][k]-v,1) for k,v in w2.METRICS.items()}
    passed=all(abs(v)<=2 for v in delta.values())
    record={'pass':args.pass_name,'sourceSha256':w1.sha(SOURCE),'sceneSha256':w1.sha(saved),'result':result,'render':render,'deltaPoints':delta,'palettePassed':passed,'fingerprintMatches':diff['matches']}
    dump(folder/'pass.json',record)
    journal=json.loads(JOURNAL.read_text());journal.setdefault('passes',[]).append(record)
    journal['checks']['modellingStarted']=True
    journal['objects']=[{'name':o.name,'source':o['w3_source'],'layer':o['w3_layer']} for o in scene.objects if o.get('w3_source')]
    journal['status']='source-review' if passed else 'STOP-palette-outside-band'
    dump(JOURNAL,journal)
    print('W3_PASS',json.dumps(record),flush=True)
    if not passed:raise RuntimeError('W3 STOP: palette outside W1 +/-2 points '+str(delta))


if __name__=='__main__':main()
