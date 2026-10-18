"""Fresh, source-native HIDZU encounter. No previous city geometry is imported."""
import bpy, json, math, sys, hashlib
from pathlib import Path
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

ROOT = Path(__file__).resolve().parents[4]
OUT = ROOT / 'the-getaway/public/environment/hidzu-episode'
WORK = ROOT / 'art/blender/get205/.generated/hidzu-episode'
OUT.mkdir(parents=True, exist_ok=True)
WORK.mkdir(parents=True, exist_ok=True)
SOURCE = ROOT / 'art/blender/get204/.generated/get204-source-catalog.blend'
sys.path.insert(0, str(Path(__file__).parent))
import build_reference_native_v6_facade_hero as source_tools

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
with bpy.data.libraries.load(str(SOURCE), link=False) as (src, dst):
    dst.objects = [name for name in src.objects if name.startswith(('MediumE_', 'MediumI_', 'MediumG_', 'SmallF_', 'SmallB_', 'SmallJ_', 'SmallE_', 'MediumD_', 'MediumA_', 'LargeB_', 'MediumB_', 'MediumH_', 'MediumC_', 'MediumJ_', 'SmallA_', 'SmallH_'))]
donors = [obj for obj in dst.objects if obj]
for obj in donors: scene.collection.objects.link(obj)
bpy.context.view_layer.update()
worlds = {obj.name: obj.matrix_world.copy() for obj in donors}
source_tools.relink_source_textures(ROOT)

def material(name, color, rough=.5, metal=0, emission=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if emission:
        p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emission
    return m

road=material('Wet blue-black asphalt',(.042,.055,.067),.21,.18)
stone=material('Cool concrete sidewalk',(.15,.17,.18),.48)
curb=material('Pale worn curb',(.28,.30,.30),.5)
steel=material('Charcoal steel',(.055,.068,.08),.3,.7)
paint=material('Worn ivory road paint',(.55,.55,.45),.6)
warm=material('Practical warm white',(.92,.66,.32),.4,0,3)
cyan=material('Device cyan',(.14,.55,.65),.3,0,2)
red=material('Security warning',(.5,.035,.025),.3,0,2)
glass=material('Shelter dark glass',(.06,.13,.15),.15,.5)

def box(name,loc,size,mat,bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name
    o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    if bevel:
        mod=o.modifiers.new('Edge wear','BEVEL');mod.width=bevel;mod.segments=2
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o

def area(name,loc,energy,color,size=4,target=None):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc
    o.rotation_euler=((Vector(target or (loc[0],loc[1],0))-o.location).to_track_quat('-Z','Y').to_euler())
    return o

# One consistent road surface; no coplanar overlapping street rectangles.
box('Continuous asphalt', (0,7,-.13),(260,260,.2), road)
for x,y,w,h in [(-17,18,24,22),(16,24,21,20),(-20,-19,27,18),(21,-17,21,18)]:
    box('Raised sidewalk', (x,y,.02),(w+3,h+3,.24),stone,.12)
    for edge in [-1,1]:
        box('Curb', (x+edge*(w/2+1.5),y,.14),(.2,h+3,.18),curb,.03)
        box('Curb', (x,y+edge*(h/2+1.5),.14),(w+3,.2,.18),curb,.03)
# Road crossings and lane markings are physical paint geometry, not light guides.
for j in range(6):
    box('Crosswalk south',(-3.5+j*1.4,-5,.005),(.65,2.8,.008),paint)
    box('Crosswalk west',(-6,-3.5+j*1.4,.005),(2.8,.65,.008),paint)
for y in [-22,-16,17,24,31,38]:box('Broken lane stripe',(0,y,.005),(.12,2.5,.008),paint)
for x in [-32,-24,-17,13,20,28,35]:box('Life street stripe',(x,0,.005),(2.5,.12,.008),paint)

inventory={e['prefix']:e for e in json.loads((ROOT/'art/blender/get204/.generated/catalog-inventory.json').read_text())['entries']}
placements=[
    ('hidzu','MediumE',16,24,0),
    ('corner','MediumI',-15,15,0),
    ('life','SmallF',-29,14,0),
    ('west-return','SmallB',-26,-19,180),
    ('south-return','SmallE',-12,-20,0),
    ('service','SmallJ',22,-17,0),
    ('north','MediumG',-14,35,0),
    ('outer-west','MediumD',-47,14,0),
    ('outer-west-return','MediumA',-47,-18,0),
    ('outer-north-hidzu','LargeB',15,47,0),
    ('outer-east-north','MediumB',48,34,0),
    ('outer-east','MediumH',44,7,0),
    ('outer-north-life','MediumC',-33,39,0),
    ('outer-south-west','MediumJ',-16,-42,0),
    ('outer-south','SmallA',10,-39,0),
    ('outer-east-return','SmallH',43,-20,0),
]
groups={};evidence=[]
for key,prefix,x,y,degrees in placements:
    native=inventory[prefix]['structural_bounds'];lo=native['minimum'];hi=native['maximum']
    center=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]))
    transform=Matrix.Translation(Vector((x,y,.2))) @ Matrix.Rotation(math.radians(degrees),4,'Z') @ Matrix.Scale(1/3,4) @ Matrix.Translation(-center)
    objects=[]
    for original in donors:
        if original.type!='MESH' or not original.name.startswith(prefix+'_'):continue
        # Keep the complete modeled architecture; ground has its own single owner.
        if any(s in original.name for s in ['StoneFloor','Asphalt','Grass','TileDamage']):continue
        o=original.copy();o.data=original.data;scene.collection.objects.link(o)
        o.parent=None;o.matrix_world=transform@worlds[original.name];o.name='HIDZU_EPISODE.'+key+'.'+original.name
        o.hide_render=False;o.hide_viewport=False;o.hide_set(False)
        o['sourcePack']='KitBash3D Neo Tokyo 2';o['sourceObject']=original.name
        objects.append(o)
    groups[key]=objects
    evidence.append({'id':key,'source':prefix,'scale':1/3,'rotation':degrees,'position':[x,y], 'objects':[o['sourceObject'] for o in objects]})
for o in donors:bpy.data.objects.remove(o,do_unlink=True)

# Illuminate a restrained subset of actual source window polygons.
window=material('Sparse inhabited windows',(.7,.60,.40),.3,0,.65)
window_count=0
for objects in groups.values():
    for o in objects:
        glass_slots={i for i,s in enumerate(o.material_slots) if s.material and s.material.name in ['Glass','GlassTri','Light']}
        if not glass_slots:continue
        o.data=o.data.copy();idx=len(o.data.materials);o.data.materials.append(window)
        for face in o.data.polygons:
            if face.material_index in glass_slots and .08 < face.area/9 < 5 and (face.index*47+len(o.name)*13)%19<3:
                face.material_index=idx;window_count+=1

# Preserve source albedo detail. Reduce glaring advertising emission, not architecture.
for m in bpy.data.materials:
    if not m.use_nodes:continue
    for n in m.node_tree.nodes:
        if n.type=='BSDF_PRINCIPLED':
            inp=n.inputs.get('Emission Strength')
            if inp and m not in [warm,cyan,red]:inp.default_value=min(inp.default_value,.4)

# Human-scale gatehouse, checkpoint and a physically connected service route.
box('Gate cabin',(5.7,10,1.6),(3.3,3.5,3.2),steel,.1)
box('Gate window',(5.7,8.23,1.9),(2.4,.04,1),glass)
box('Gate practical',(5.7,8.15,2.7),(1.8,.1,.12),warm)
for x in [-7.6,4.3]:
    box('Barrier post',(x,9,.6),(.45,.45,1.2),steel,.04)
    box('Red stop lamp',(x,9,1.3),(.15,.15,.18),red)
box('Barrier arm',(-1.65,9,1.05),(11.9,.16,.18),paint)
for x in range(-7,5,2):box('Barrier red stripe',(x,8.91,1.05),(.7,.02,.19),red)
for x in range(8,27,3):
    box('Perimeter bollard',(x,7.5,.5),(.16,.16,1),steel)
box('Service screen',(29,17,1.3),(.35,6,2.6),steel,.06)
box('Service cargo',(32,22,.7),(2.2,3.6,1.4),stone,.12)
box('Medkit locker',(29,31,1),(1.2,.6,2),steel,.04)
box('Locker latch',(28.96,30.65,1.25),(.18,.08,.25),cyan)

# Real dimensional letters on a mounted, freestanding facade sign.
sign=box('HIDZU mounted sign',(16,15.7,7.6),(10,.32,2.5),steel,.08)
curve=bpy.data.curves.new('HIDZU dimensional lettering','FONT');curve.body='HIDZU';curve.align_x='CENTER';curve.size=1.8;curve.extrude=.06;curve.bevel_depth=.015
text=bpy.data.objects.new('HIDZU',curve);scene.collection.objects.link(text)
text.location=(16,15.47,7);text.rotation_euler=(math.pi/2,0,0);text.data.materials.append(curb)
for x in [11.8,20.2]:box('Sign brackets',(x,16,7.6),(.14,.8,2),steel)
groups['hidzu'].extend([sign,text]+[o for o in scene.objects if o.name.startswith('Sign brackets')])

# Transit shelter and café threshold ground the public street in human use.
for x in [-17,-12]:box('Shelter posts',(x,-5.9,1.35),(.08,.08,2.7),steel)
box('Shelter roof',(-14.5,-5.9,2.8),(5.7,2.6,.16),steel,.06)
box('Shelter rear glass',(-14.5,-6.8,1.4),(5.4,.06,2.5),glass)
box('Shelter bench',(-14.5,-6.1,.55),(4,.5,.12),stone,.05)
box('Shelter strip',(-14.5,-5.8,2.6),(4,.12,.08),warm)
box('Timetable',(-11.5,-5.9,1.5),(.1,.7,1.2),steel)
box('Timetable face',(-11.42,-5.9,1.5),(.02,.55,.95),curb)
for x,y in [(-6,5),(7,-6),(-24,5),(27,8),(28,29)]:
    box('Street lamp',(x,y,2.4),(.09,.09,4.8),steel)
    box('Lamp head',(x,y,4.8),(.5,.7,.15),warm)
    area('Warm street pool',(x,y,4.65),190,(1,.72,.45),1.2)
area('Shelter light',(-14.5,-5.8,2.5),95,(1,.72,.47),3)
area('Gate light',(5.7,8,2.7),150,(.8,.87,1),2)
area('Service threshold',(28,30,3),140,(.55,.69,.8),2)
area('Blue hour sky',(-10,-15,50),11000,(.4,.53,.76),65,target=(0,10,0))
area('Soft dusk rim',(20,40,40),8000,(.75,.79,.9),45,target=(0,5,8))
scene.world=bpy.data.worlds.new('Blue hour');scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.07,.1,.17,1)
scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.45

# Small-scale roughness variation, no painted or generated building replacement.
nt=road.node_tree;noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=7
ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(.1,.1,.1,1);ramp.color_ramp.elements[1].color=(.33,.33,.33,1)
nt.links.new(noise.outputs['Fac'],ramp.inputs['Fac']);nt.links.new(ramp.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Roughness'])
fine=nt.nodes.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=34;fine.inputs['Detail'].default_value=3
bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.22;bump.inputs['Distance'].default_value=.045
nt.links.new(fine.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],nt.nodes.get('Principled BSDF').inputs['Normal'])
sn=stone.node_tree;coord=sn.nodes.new('ShaderNodeTexCoord');brick=sn.nodes.new('ShaderNodeTexBrick')
brick.inputs['Color1'].default_value=(.13,.16,.18,1);brick.inputs['Color2'].default_value=(.20,.22,.24,1);brick.inputs['Mortar'].default_value=(.075,.085,.095,1)
brick.inputs['Scale'].default_value=1.8;brick.inputs['Mortar Size'].default_value=.012;brick.inputs['Brick Width'].default_value=1;brick.inputs['Row Height'].default_value=.5
sn.links.new(coord.outputs['Object'],brick.inputs['Vector']);sn.links.new(brick.outputs['Color'],sn.nodes.get('Principled BSDF').inputs['Base Color'])

target=Vector((1,7,4));direction=Vector((1,-1,.94)).normalized()
camdata=bpy.data.cameras.new('Episode camera');cam=bpy.data.objects.new('Episode camera',camdata);scene.collection.objects.link(cam)
cam.location=target+direction*150;cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();camdata.type='ORTHO';camdata.ortho_scale=82;scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=True
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
    for d in prefs.devices:d.use=d.type=='METAL'
    scene.cycles.device='GPU'
except Exception:pass
scene.render.resolution_x=1920;scene.render.resolution_y=1200;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.4
bpy.context.view_layer.update()
def project(x,y,z=0):
    p=world_to_camera_view(scene,cam,Vector((x,y,z)));return {'x':p.x*1920,'y':(1-p.y)*1200}
manifest={'id':'hidzu-episode-v1','width':1920,'height':1200,'origin':project(0,0),'axisX':project(1,0),'axisY':project(0,1),'humanHeightPx':project(0,0)['y']-project(0,0,1.8)['y'],'sourceSha256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'buildings':evidence,'layers':[]}
bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'episode.blend'))
scene.render.filepath=str(WORK/'beauty.png');bpy.ops.render.render(write_still=True)
architecture=[o for key,items in groups.items() if not key.startswith('outer-') for o in items]
for o in architecture:o.visible_camera=False
scene.render.filepath=str(OUT/'world.png');bpy.ops.render.render(write_still=True)
for o in architecture:o.visible_camera=True
# Occlusion layers share the exact same camera/registration; alpha only where source exists.
scene.render.film_transparent=True
all_visible=[o for o in scene.objects if o.type not in ['CAMERA','LIGHT'] and not o.hide_render]
for key in [k for k in groups if not k.startswith('outer-')]:
    selected=set(groups[key])
    for o in all_visible:o.hide_render=o not in selected
    scene.render.filepath=str(OUT/(key+'.png'));bpy.ops.render.render(write_still=True)
    manifest['layers'].append({'id':key,'path':'/environment/hidzu-episode/'+key+'.png'})
for o in all_visible:o.hide_render=False
scene.render.film_transparent=False
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2))
(WORK/'provenance.json').write_text(json.dumps(manifest,indent=2))
print('HIDZU_EPISODE_EXPORT_COMPLETE',json.dumps({'origin':manifest['origin'],'human':manifest['humanHeightPx']}))
