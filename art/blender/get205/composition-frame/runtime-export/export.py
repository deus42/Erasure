"""Export the accepted source through the existing registered plate/layer path.
No placement, camera, material or HUD changes. The accepted scene is read-only.
"""
import bpy,json,hashlib,sys
from pathlib import Path
from mathutils import Vector, Matrix
import math
from bpy_extras.object_utils import world_to_camera_view
P=Path(__file__).resolve().parent;ROOT=P.parents[4];ACCEPTED=P.parent/'accepted-2026-10-16'
OUT=ROOT/'the-getaway/public/environment/hidzu-accepted';OUT.mkdir(parents=True,exist_ok=True)
lock=json.loads((ACCEPTED/'acceptance.json').read_text())
for file,sha in lock['files'].items():assert hashlib.sha256((ACCEPTED/file).read_bytes()).hexdigest()==sha,file
bpy.ops.wm.open_mainfile(filepath=str(ACCEPTED/'composition.blend'));scene=bpy.context.scene
study=json.loads((ACCEPTED/'study.json').read_text());W,H=study['size']
for a in study['actors']:bpy.data.objects.remove(scene.objects[a['id']],do_unlink=True)
# Reuse the existing encounter's physical objective cabinet. No new building/art direction.
with bpy.data.libraries.load(str(ROOT/'art/blender/get205/.generated/hidzu-episode/episode.blend'),link=False) as (src,dst):
 dst.objects=[n for n in src.objects if n in ['Medkit locker','Locker latch']]
for ob in dst.objects:
 scene.collection.objects.link(ob)
 ob.matrix_world=Matrix.Translation((2.0,17.7,.14))@Matrix.Rotation(-math.pi/2,4,'Z')@Matrix.Scale(.72,4)@Matrix.Translation((-29,-31,0))@ob.matrix_world
 ob['episode_fixture']='locker'
bpy.context.view_layer.update()

def project(x,y,z=0):
 p=world_to_camera_view(scene,scene.camera,Vector((x,y,z)));return {'x':p.x*W,'y':(1-p.y)*H}
def hull(points):
 points=sorted(set((round(p[0],4),round(p[1],4)) for p in points))
 def cross(o,a,b):return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
 lo=[];hi=[]
 for p in points:
  while len(lo)>1 and cross(lo[-2],lo[-1],p)<=0:lo.pop()
  lo.append(p)
 for p in reversed(points):
  while len(hi)>1 and cross(hi[-2],hi[-1],p)<=0:hi.pop()
  hi.append(p)
 return lo[:-1]+hi[:-1]
footprints=[]
for placement in study['placements']:
 role=placement['role'];points=[]
 for o in scene.objects:
  if o.type!='MESH' or o.get('composition_role')!=role:continue
  if any(s in o.get('sourceObject','') for s in ['Props','Ads','Light','Tar','Solar','GlassTri']):continue
  mesh=o.data;vs=[o.matrix_world@v.co for v in mesh.vertices]
  for edge in mesh.edges:
   a,b=(vs[i] for i in edge.vertices)
   if (a.z<=.45<b.z) or (b.z<=.45<a.z):
    v=a+(b-a)*((.45-a.z)/(b.z-a.z));points.append((v.x,v.y))
 if len(points)<3:
  for o in scene.objects:
   if o.type=='MESH' and o.get('composition_role')==role:
    points.extend((v.x,v.y) for v in (o.matrix_world@vert.co for vert in o.data.vertices) if v.z<1.2)
 poly=hull(points)
 footprints.append({'id':role,'polygon':[{'x':x,'y':y} for x,y in poly]})
# Registration and footprints are emitted before expensive rendering for runtime integration.
geometry={'id':'hidzu-accepted-2026-10-16','width':W,'height':H,'origin':project(0,0),'axisX':project(1,0),'axisY':project(0,1),'humanHeightPx':80,'sourceSha256':lock['files']['composition.blend'],'acceptedRenderSha256':lock['files']['composition.png'],'actors':study['actors'],'footprints':footprints}
geometry['pavements']=[{'polygon':[{'x':v.co.x,'y':v.co.y} for v in scene.objects[name].data.vertices if v.co.z>.1],'height':.14} for name in ['Transit sidewalk','Corner pedestrian apron','East pedestrian edge']]
source=ROOT/'the-getaway/src/game/level0/episode/hidzuAcceptedGeometry.ts'
source.write_text('// Generated from the accepted Blender scene by composition-frame/runtime-export/export.py.\nexport const HIDZU_ACCEPTED_GEOMETRY = '+json.dumps({k:geometry[k] for k in ['origin','axisX','axisY','footprints','pavements']},separators=(',',':'))+';\n')
(P/'geometry.json').write_text(json.dumps(geometry,indent=2));print('GEOMETRY_READY',flush=True)
if '--geometry-only' in sys.argv:sys.exit(0)
# Foreground native buildings and authored fixtures retain independent occlusion layers.
groups={
 'corner':['corner','corner-wing'], 'life':['life-front','life-return'],
 'east':['east-front','east-street-return'],
 'foreground':['foreground-center','foreground-left','foreground-west','southeast-edge'],
 'shelter':[], 'wall':[], 'barrier':[], 'locker':[],
}
selected={k:[] for k in groups}
for o in scene.objects:
 if o.type not in ['MESH','FONT','CURVE']:continue
 role=o.get('composition_role');name=o.name
 key=next((k for k,roles in groups.items() if role in roles),None)
 if name.startswith(('Corner entry','Wing entry')):key='corner'
 if name.startswith('Life shop entry'):key='life'
 if name.startswith('Shelter '):key='shelter'
 if name.startswith(('East frontage','Wall pier','Recessed street notice','Notice header')):key='wall'
 if name.startswith(('Barrier','Red stripe')):key='barrier'
 if o.get('episode_fixture')=='locker':key='locker'
 if key:selected[key].append(o)
all_layer_objects={o for members in selected.values() for o in members}
# Retain all original rays for cast shadows and indirect lighting, hide only primary camera rays.
scene.cycles.samples=48;scene.cycles.use_denoising=True
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=False
for o in all_layer_objects:o.visible_camera=False
scene.render.filepath=str(OUT/'world.png');bpy.ops.render.render(write_still=True)
for o in all_layer_objects:o.visible_camera=True
scene.render.film_transparent=True
visible=[o for o in scene.objects if o.type in ['MESH','FONT','CURVE'] and not o.hide_render]
layers=json.loads((OUT/'manifest.json').read_text())['layers'] if '--locker-only' in sys.argv else []
for key,members in selected.items():
 if '--locker-only' in sys.argv and key!='locker':continue
 for o in visible:o.is_holdout=o not in members
 scene.render.filepath=str(OUT/(key+'.png'));bpy.ops.render.render(write_still=True)
 # Ground-order uses the source base, not the roof or assembly center.
 base=[]
 for o in members:
  if o.type=='MESH':base.extend(project(*(o.matrix_world@v.co))['y'] for v in o.data.vertices if (o.matrix_world@v.co).z<.6)
 depth=max(base) if base else {'shelter':790,'wall':790,'barrier':560}.get(key,1000)
 layers.append({'id':key,'path':key+'.png','depth':round(depth+8,3)})
 print('LAYER_READY',key,flush=True)
for o in visible:o.is_holdout=False
manifest={**geometry,'layers':layers,'buildings':[{'id':b['role'],'source':b['source'],'position':b['position'],'scale':b['uniformScale']} for b in study['placements']]}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2))
assert hashlib.sha256((ACCEPTED/'composition.blend').read_bytes()).hexdigest()==lock['files']['composition.blend']
print('ACCEPTED_EXPORT_COMPLETE',flush=True)
