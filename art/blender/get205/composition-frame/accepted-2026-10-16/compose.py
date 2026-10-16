"""One-frame spatial study. Writes no runtime assets and does not alter the export pipeline."""
import bpy, math, json, hashlib
from pathlib import Path
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
ROOT=Path(__file__).resolve().parents[4]
OUT=Path(__file__).parent
BASE=ROOT/'art/blender/get205/.generated/hidzu-episode/episode.blend'
manifest=json.loads((ROOT/'the-getaway/public/environment/hidzu-episode/manifest.json').read_text())
bpy.ops.wm.open_mainfile(filepath=str(BASE))
scene=bpy.context.scene
W,H=1586,992
# Screen measurements, not a new district-size target, own this camera.
scale=W*(1.8*math.cos(math.radians(30)))/80
right=Vector((1,1,0)).normalized(); up=Vector((-.5,.5,math.sqrt(1.5))).normalized()
look=right*((W/2-668)/(W/scale))+up*((750-H/2)/(W/scale))
direction=Vector((1,-1,math.sqrt(2/3))).normalized()
cam=scene.camera;cam.location=look+direction*150;cam.rotation_euler=(look-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
scene.render.resolution_x=W;scene.render.resolution_y=H;scene.render.resolution_percentage=100
# Uniform native-source placements; source meshes and materials stay intact.
plan=[
 ('hidzu','corner',-8.247,6.945,.150,0),
 ('outer-east','hidzu',-6.4,18.5,.290,0),
 ('life','life-front',-12.8,-3.67,.290,0),
 ('west-return','life-return',-16.35,2.35,.210,0),
 ('north','life-back',-17.0,14.8,.180,0),
 ('outer-west','west-edge',-23.0,12.0,.220,0),
 ('outer-north-life','north-edge',-14.0,25.0,.220,0),
 ('outer-north-hidzu','hidzu-return',1.5,26.05,.240,0),
 ('service','east-background',5.65,18.78,.220,0),
 ('outer-east-north','foreground-center',11.14,-8.04,.180,180),
 ('south-return','foreground-left',8.37,-14.37,.300,0),
 ('outer-south','foreground-west',3.88,-16.18,.270,0),
 ('outer-west-return','southwest-edge',-6.0,-23.0,.170,0),
 ('outer-south-west','southeast-edge',19.38,-9.125,.200,0),
]
kept=[];provenance=[]
for old_id,new_id,x,y,s,rot in plan:
 old=next(b for b in manifest['buildings'] if b['id']==old_id)
 trans=Matrix.Translation((x,y,.16-3*s))@Matrix.Rotation(math.radians(rot-old['rotation']),4,'Z')@Matrix.Scale(s/old['scale'],4)@Matrix.Translation((-old['position'][0],-old['position'][1],-.2))
 members=[o for o in scene.objects if o.get('sourceObject') and o.name.startswith('HIDZU_EPISODE.'+old_id+'.')]
 for o in members:
  o.matrix_world=trans@o.matrix_world;o.hide_render=False;o.visible_camera=True;o['composition_role']=new_id;kept.append(o)
 provenance.append({'role':new_id,'source':old['source'],'uniformScale':s,'position':[x,y],'members':[o['sourceObject'] for o in members]})
for o in list(scene.objects):
 if o not in kept and o!=cam:bpy.data.objects.remove(o,do_unlink=True)

# Appended complete source bodies; finish-floor, not underside-of-foundation, owns height.
source=ROOT/'art/blender/get204/.generated/get204-source-catalog.blend'
inv=json.loads((ROOT/'art/blender/get204/.generated/catalog-inventory.json').read_text())
for prefix,role,x,y,s in [('MediumF','corner-wing',-9.8,7.8,.220),('MediumE','east-front',9.27,10.68,.14),('SmallB','east-street-return',11.35,5.5,.25)]:
 with bpy.data.libraries.load(str(source),link=False) as (src,dst):dst.objects=[name for name in src.objects if name.startswith(prefix+'_')]
 new_members=[o for o in dst.objects if o]
 for ob in new_members:scene.collection.objects.link(ob)
 bpy.context.view_layer.update()
 bounds=next(e for e in inv['entries'] if e['prefix']==prefix)['structural_bounds'];lo,hi=bounds['minimum'],bounds['maximum'];center=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,.26))
 transform=Matrix.Translation((x,y,.16))@Matrix.Rotation(math.pi/2 if role=='east-front' else 0,4,'Z')@Matrix.Scale(s,4)@Matrix.Translation(-center);members=[]
 for ob in new_members:
  if ob.type!='MESH' or any(token in ob.name for token in ['StoneFloor','Asphalt','Grass','TileDamage']):
   bpy.data.objects.remove(ob,do_unlink=True);continue
  source_name=ob.name;world=ob.matrix_world.copy();ob.parent=None;ob.matrix_world=transform@world;ob.hide_render=False;ob.hide_viewport=False;ob.hide_set(False);ob['sourceObject']=source_name;ob['sourcePack']='KitBash3D Neo Tokyo 2';ob['composition_role']=role;members.append(source_name)
 provenance.append({'role':role,'source':prefix,'uniformScale':s,'position':[x,y],'finishedFloor':.16,'members':members})

import sys
sys.path.insert(0,str(ROOT/'art/blender/get205/scripts'))
import build_reference_native_v6_facade_hero as source_tools
source_tools.relink_source_textures(ROOT)

def mat(name,color,rough=.6,metal=0,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*color,1);n.inputs['Roughness'].default_value=rough;n.inputs['Metallic'].default_value=metal
 if emit:n.inputs['Emission Color'].default_value=(*color,1);n.inputs['Emission Strength'].default_value=emit
 return m
road=mat('Study worn asphalt',(.07,.082,.09),.45,.05);stone=mat('Study pedestrian concrete',(.20,.20,.19),.72);curb=mat('Study curb',(.28,.28,.26));steel=mat('Study dark steel',(.045,.055,.065),.5,.4);ivory=mat('Study road markings',(.39,.39,.33));warm=mat('Study practical',(.9,.65,.35),.5,0,2);red=mat('Study security',(.48,.025,.015),.4,0,2)
# World-coordinate texture, consistent physical scale across slab sizes.
for material,size in [(road,9),(stone,4)]:
 nodes=material.node_tree.nodes;links=material.node_tree.links;n=nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=size;n.inputs['Detail'].default_value=4;c=nodes.new('ShaderNodeTexCoord');links.new(c.outputs['Object'],n.inputs['Vector']);b=nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.25;b.inputs['Distance'].default_value=.05;links.new(n.outputs['Fac'],b.inputs['Height']);links.new(b.outputs['Normal'],nodes.get('Principled BSDF').inputs['Normal'])
def box(name,loc,size,material,bevel=.02):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material)
 if bevel:m=o.modifiers.new('Soft edges','BEVEL');m.width=bevel;m.segments=2;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
box('Road',(0,0,-.12),(160,160,.20),road)
# Public pavements below are authored from the reference boundaries.
box('Hidzu front pavement',(-6.4,18.5,.02),(10.3,11.3,.20),stone,.10)
# Crossings flank, rather than fill, the central standing area.
for i in range(5):
 box('Gate crossing',(-2.6,11.2+i*.8,.006),(1.4,.4,.01),ivory,0)
 box('Life crossing',(-6.3,-1.7+i*.8,.006),(1.4,.4,.01),ivory,0)
# No isolated lane dashes in the compact junction.
# A compact checkpoint at the right of the junction.
for y in [10.8,14.8]:box('Barrier post',(-.2,y,.55),(.24,.24,1.1),steel)
box('Barrier',(-.2,12.8,1.0),(.09,4.0,.12),ivory)
for y in [11.1,12.1,13.1,14.1]:box('Red stripe',(-.15,y,1),(.015,.5,.13),red,0)
# The reference checkpoint has an open threshold, not a blocking booth.
# Dimensional HIDZU sign attached to source facade.
box('HIDZU sign',(-4.2,14.3,7.4),(5.1,.18,2.2),steel)
c=bpy.data.curves.new('HIDZU letters','FONT');c.body='HIDZU';c.align_x='CENTER';c.size=1.05;c.extrude=.035;o=bpy.data.objects.new('HIDZU letters',c);scene.collection.objects.link(o);o.location=(-4.2,14.17,7.0);o.rotation_euler=(math.pi/2,0,0);o.data.materials.append(curb)
# Transit and threshold furniture establish human dimensions.
for x in [-6.2,-3.2]:box('Shelter post',(x,-3.5,1.2),(.07,.07,2.4),steel)
box('Shelter roof',(-4.7,-3.5,2.42),(3.45,1.55,.15),steel)
box('Shelter bench',(-4.7,-3.65,.5),(2.8,.45,.12),stone)
# Open side panel keeps the two people visible at reference scale.
# Match the transit frontage axis, which rises to the right in the reference.
shelter_pivot=Vector((-4.7,-3.5,0))
shelter_turn=Matrix.Translation(shelter_pivot)@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Translation(-shelter_pivot)
for shelter_part in list(scene.objects):
 if shelter_part.name.startswith('Shelter '):shelter_part.matrix_world=shelter_turn@shelter_part.matrix_world
# Shelter rear framing follows the already fixed reference canopy.
shelter_glass=mat('Study shelter glazing',(.035,.065,.075),.22,.35)
nt=shelter_glass.node_tree;glass_shader=nt.nodes.get('Principled BSDF');transparent=nt.nodes.new('ShaderNodeBsdfTransparent');mix=nt.nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=.16;nt.links.new(transparent.outputs[0],mix.inputs[1]);nt.links.new(glass_shader.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],nt.nodes.get('Material Output').inputs['Surface'])
box('Shelter rear panel',(-5.44,-3.5,1.25),(.035,3.0,2.05),shelter_glass,.01)
for y in [-5.0,-3.5,-2.0]:box('Shelter rear mullion',(-5.40,y,1.25),(.07,.07,2.38),steel,.01)
for z in [.35,2.25]:box('Shelter rear rail',(-5.39,-3.5,z),(.07,3.0,.07),steel,.01)
# Generic obstructing cabinets removed; purpose-built reference fixtures follow.
for x,y in [(-6.1,4.8),(-10.0,3.1),(-10.4,-1.6),(3.3,8.0)]:
 box('Threshold planter',(x,y,.22),(.62,.62,.40),stone)
 # Low source-scale plant silhouettes; no random scattering.
 box('Clipped threshold shrub',(x,y,.53),(.48,.48,.27),mat('Planter green',(.065,.08,.04)),.08)
# Reference-traced street edge at the transit corner; authored geometry only.
def ground_xy(px,py):
 a=(px-668)/(W/scale/math.sqrt(2));b=(py-750)/(W/scale/(2*math.sqrt(2)));return ((a+b)/2,(a-b)/2)
# Crossing follows the reference's diagonal route across the narrow east arm.
cross_x,cross_y=ground_xy(774,638)
for i in range(5):box('East crossing',(cross_x+i*.55,cross_y,.006),(.28,1.3,.01),ivory,0)
def pavement(name,points):
 xy=[ground_xy(x,y) for x,y in points];n=len(xy)
 coords=[(x,y,z) for z in [-.04,.12] for x,y in xy]
 faces=[tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(coords,[],faces);ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob);ob.data.materials.append(stone)
 for a,b in zip(xy,xy[1:]+xy[:1]):
  av=Vector(a);bv=Vector(b);d=bv-av;count=max(1,round(d.length/.65))
  for j in range(count):
   q=av+d*((j+.5)/count);o=box(name+' kerbstone',(q.x,q.y,.12),(d.length/count-.018,.13,.23),curb,.025);o.rotation_euler.z=math.atan2(d.y,d.x)
pavement('Transit sidewalk',[(0,656),(225,545),(484,657),(513,679),(527,697),(529,716),(521,734),(501,750),(210,902),(0,800)])
pavement('Corner pedestrian apron',[(306,462),(523,553),(650,570),(848,473),(885,521),(672,636),(621,635),(294,482)])
pavement('East pedestrian edge',[(901,642),(1060,562),(1586,860),(1586,992),(1160,846),(860,735),(857,703)])
# Reference security frontage: a continuous wall rising rightwards, not an isolated box.
box('East frontage wall',(2.92,6.78,.98),(.34,5.51,1.64),stone,.035)
box('East frontage coping',(2.92,6.78,1.84),(.52,5.65,.14),steel,.025)
for y in [4.02,5.86,7.69,9.53]:box('Wall pier',(2.92,y,1.02),(.52,.25,1.78),curb,.025)
for y in [4.95,6.77,8.60]:
 box('Recessed street notice',(3.097,y,1.04),(.025,1.25,.86),steel,.015)
 box('Notice header',(3.114,y,1.35),(.015,1.0,.09),ivory,.005)
# The reference door is taller than the nearby standing person.
door_metal=mat('Door metal',(.11,.12,.12),.42,.3)
door_glass=mat('Door dark glazing',(.045,.06,.065),.26,.4)
def entrance(name,role,sample_px,sample_py,width=1.05,height=2.22):
 # Find the real source wall along the camera ray. No freestanding door proxies.
 bpy.context.view_layer.update();basis=cam.rotation_euler.to_matrix();raydir=basis@Vector((0,0,-1))
 origin=cam.location+basis@Vector(((sample_px-W/2)/(W/scale),(H/2-sample_py)/(W/scale),0))
 dg=bpy.context.evaluated_depsgraph_get();hit_obj=None
 for _ in range(40):
  hit,loc,norm,face,obj,matrix=scene.ray_cast(dg,origin,raydir)
  if not hit:break
  if obj.get('composition_role')==role and abs(norm.z)<.3:hit_obj=obj;break
  origin=loc+raydir*.03
 if hit_obj is None:raise RuntimeError('No source facade for '+name)
 norm.z=0;norm.normalize();tangent=Vector((-norm.y,norm.x,0));root=Vector((loc.x,loc.y,0))+norm*.07
 rot=Matrix(((tangent.x,-norm.x,0,0),(tangent.y,-norm.y,0,0),(0,0,1,0),(0,0,0,1)))
 parts=[]
 parts.append(box(name+' recess',(0,0,.16+height/2),(width,.12,height),door_glass,.015))
 for side in [-1,1]:parts.append(box(name+' jamb',(side*(width/2+.035),-.04,.16+height/2),(.07,.18,height+.10),door_metal,.012))
 parts.append(box(name+' lintel',(0,-.04,.16+height+.04),(width+.14,.18,.08),door_metal,.012))
 parts.append(box(name+' threshold',(0,-.1,.10),(width+.15,.3,.10),stone,.02))
 parts.append(box(name+' center mullion',(0,-.08,.16+height/2),(.035,.04,height),door_metal,.007))
 parts.append(box(name+' handle',(.22,-.1,1.1),(.025,.025,.3),curb,.007))
 for ob in parts:ob.matrix_world=Matrix.Translation(root)@rot@ob.matrix_world
 return {'name':name,'sourceWall':hit_obj.get('sourceObject'),'doorHeight':height,'heightPx':height*80/1.8,'world':list(root),'normal':list(norm),'tangent':list(tangent)}
doors=[entrance('Corner entry','corner',730,505,1.25,2.18),entrance('Life shop entry','life-front',210,587,1.1,2.16),entrance('Wing entry','corner-wing',505,470,1.05,2.16)]
worker_world=Vector(doors[-1]['world'])+Vector(doors[-1]['normal'])*.9+Vector(doors[-1]['tangent'])*1.39
worker_projection=world_to_camera_view(scene,cam,worker_world)
worker_feet=(worker_projection.x*W,(1-worker_projection.y)*H)

def area(name,pos,energy,color,size,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Sky',(-8,-6,30),4700,(.5,.61,.78),40,(0,5,0))
area('Sky return',(10,20,22),2400,(.64,.7,.82),30,(0,5,0))
for x,y in [(-6,5),(-10,0),(-4,-3.6),(-2,13.5),(3.4,9)]:area('Street practical',(x,y,2.1 if y==-3.6 else 2.5),45,(1,.70,.43),1.1,(x,y,0))
for door in doors:
 root=Vector(door['world']);normal=Vector(door['normal']);position=root+normal*.28+Vector((0,0,2.48))
 area(door['name']+' downlight',position,32,(1,.76,.52),.40,root+normal*.35)
scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.48
# Existing runtime actor atlas, camera-facing quads only for this composition proof.
atlas=bpy.data.images.load(str(ROOT/'the-getaway/public/characters/hidzu-cast/atlas.png'),check_existing=True)
import numpy as np
atlas_pixels=np.array(atlas.pixels[:],dtype=np.float32).reshape((atlas.size[1],atlas.size[0],4))
cam_up=cam.rotation_euler.to_matrix()@Vector((0,1,0));cam_right=cam.rotation_euler.to_matrix()@Vector((1,0,0))
def actor(name,px,py,frame,hpx=80):
 col=frame%4;row=frame//4;alpha=atlas_pixels[(5-row)*256:(6-row)*256,col*256:(col+1)*256,3]
 ys,xs=np.where(alpha>.376);bottom=int(ys.min());top=int(ys.max());body_h=top-bottom+1
 foot_z=0.0 if name=='Hero' else .14;ground_py=py+foot_z*(80/1.8)
 a=(px-668)/(W/scale/math.sqrt(2));b=(ground_py-750)/(W/scale/(2*math.sqrt(2)));x=(a+b)/2;y=(a-b)/2
 height=(hpx/(W/scale))*256/body_h;width=height
 foot=Vector((x,y,foot_z));verts=[foot+cam_right*dx*width+cam_up*dy*height for dx,dy in [(-.5,-bottom/256),(.5,-bottom/256),(.5,(256-bottom)/256),(-.5,(256-bottom)/256)]]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],[(0,1,2,3)]);mesh.uv_layers.new();col=frame%4;row=frame//4
 uv=[(col/4,1-(row+1)/6),((col+1)/4,1-(row+1)/6),((col+1)/4,1-row/6),(col/4,1-row/6)]
 for i,p in enumerate(uv):mesh.uv_layers.active.data[i].uv=p
 ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob)
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;n.clear();out=n.new('ShaderNodeOutputMaterial');mix=n.new('ShaderNodeMixShader');transparent=n.new('ShaderNodeBsdfTransparent');emit=n.new('ShaderNodeEmission');emit.inputs['Strength'].default_value=.7;tex=n.new('ShaderNodeTexImage');tex.image=atlas;tex.interpolation='Linear';l.new(tex.outputs['Alpha'],mix.inputs[0]);l.new(transparent.outputs[0],mix.inputs[1]);l.new(emit.outputs[0],mix.inputs[2]);l.new(tex.outputs['Color'],emit.inputs['Color']);l.new(mix.outputs[0],out.inputs['Surface']);ob.data.materials.append(m);ob.visible_shadow=True
 return {'id':name,'feet':[px,py],'heightPx':hpx,'alphaBounds':[int(xs.min()),bottom,int(xs.max()),top],'world':[x,y]}
actors=[actor('Hero',668,750,2),actor('Worker',*worker_feet,16,72),actor('Gate security',1056,462,8,74),actor('Shelter civilian A',324,721,17,70),actor('Shelter civilian B',365,738,16,70)]
exec(compile((OUT/'surface_study.py').read_text(),str(OUT/'surface_study.py'),'exec'))
scene.cycles.samples=48;scene.cycles.use_denoising=True;scene.render.film_transparent=False
scene.view_settings.exposure=.15
bpy.context.view_layer.update()
def project(x,y,z=0):
 p=world_to_camera_view(scene,cam,Vector((x,y,z)));return [p.x*W,(1-p.y)*H]
evidence={'reference':'art/references/get205/kitbash-reference2-blend-concept-v1.png','size':[W,H],'projection':{'origin':project(0,0),'humanHeight':project(0,0)[1]-project(0,0,1.8)[1],'orthoScale':scale},'placements':provenance,'actors':actors,'entrances':doors,'pipelineChanged':False,'runtimePublished':False}
(OUT/'study.json').write_text(json.dumps(evidence,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'composition.blend'))
scene.render.filepath=str(OUT/'composition.png');bpy.ops.render.render(write_still=True)
print('COMPOSITION_FRAME_COMPLETE')
