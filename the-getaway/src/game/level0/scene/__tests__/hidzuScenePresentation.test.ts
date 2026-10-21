jest.mock('phaser', () => ({ __esModule: true, default: { Scene: class {}, GameObjects:{Container:class {}}, Math:{Distance:{Between:(x:number,y:number,a:number,b:number)=>Math.hypot(x-a,y-b)}} } }));
import * as episodeGeometry from '../../episode/hidzuEpisode';
import { HidzuEpisodeScene, type HidzuSceneRuntime } from '../HidzuEpisodeScene';
import { createHidzuOperation } from '../../episode/hidzuOperation';
import { HIDZU_CONTACT_ACTOR_MANIFEST } from '../../../../content/characters/spriteManifest';
import type { WorldPoint } from '../../layout/types';

const chain = () => {
  const object = { setPosition: jest.fn(), setDepth: jest.fn(), setFrame: jest.fn(), setOrigin: jest.fn(), setScale: jest.fn(), setWordWrapWidth: jest.fn(), setWrapWidth: jest.fn(), setStrokeStyle: jest.fn(), placeAt: jest.fn() };
  Object.values(object).forEach(method => method.mockReturnValue(object));
  return object;
};
type Sprite = ReturnType<typeof chain> & { texture: { key: string } };
type Layer = { depth: number; getData: jest.Mock };
type Presentation = {
  manifest: { width:number; height:number; origin:WorldPoint; axisX:WorldPoint; axisY:WorldPoint };
  model:ReturnType<typeof createHidzuOperation>;
  alphaMasks:Map<string,Uint8Array>; architecture:Layer[]; lira:Sprite; contactFrames:{height:number;originX:number}[]; shadows:ReturnType<typeof chain>[];
  scale:{width:number;height:number}; cue:ReturnType<typeof chain>; prompt:ReturnType<typeof chain>; orb:ReturnType<typeof chain>; ring:ReturnType<typeof chain>; dpr:number;
  cameras:{main:{midPoint:WorldPoint;zoom:number;setViewport:jest.Mock;setZoom:jest.Mock;centerOn:jest.Mock}};
  project(p:WorldPoint):WorldPoint; unproject(p:WorldPoint):WorldPoint; resize():void;
  visibleLocker():boolean;
  occludes(layer:Layer,p:WorldPoint,height:number,sources:string[]):boolean;
  pose(sprite:Sprite,p:WorldPoint,f:WorldPoint,row:number,walking:boolean,index:number):void;
};
function scene():Presentation {
  const result=new HidzuEpisodeScene({} as HidzuSceneRuntime) as unknown as Presentation;
  result.manifest={width:1600,height:1000,origin:{x:800,y:500},axisX:{x:820,y:510},axisY:{x:780,y:510}};
  result.model=createHidzuOperation();
  return result;
}
describe('accepted composition and grounded actor presentation',()=>{
  it('identifies the physical locker only during the mission, nearby and through unobstructed sight',()=>{
    const s=scene();s.model.position={x:1,y:15.5};
    expect(s.visibleLocker()).toBe(false);
    s.model.operation!.departed=true;expect(s.visibleLocker()).toBe(true);
    s.model.position={x:0,y:0};expect(s.visibleLocker()).toBe(false);
    s.model.position={x:1,y:15.5};
    const sight=jest.spyOn(episodeGeometry,'episodeSightDistance').mockReturnValue(.4);
    expect(s.visibleLocker()).toBe(false);sight.mockRestore();
    s.model.operation!.medkits=true;expect(s.visibleLocker()).toBe(false);
  });
  it('round-trips click coordinates through the accepted projection without changing world scale',()=>{
    const s=scene();
    for(const point of [{x:0,y:0},{x:4.2,y:7},{x:-7.59873,y:3.52697}]){
      const restored=s.unproject(s.project(point));
      expect(restored.x).toBeCloseTo(point.x,10);expect(restored.y).toBeCloseTo(point.y,10);
    }
  });
  it('reserves the actual HUD height and retains deliberate camera framing through resize',()=>{
    const s=scene(),dock=document.createElement('div');dock.className='level0-runtime__dock';
    dock.getBoundingClientRect=()=>({height:180}) as DOMRect;document.body.append(dock);
    s.scale={width:1280,height:720};s.cue=chain();s.prompt=chain();s.orb=chain();s.ring=chain();
    const camera={midPoint:{x:800,y:500},zoom:1,setViewport:jest.fn(),setZoom:jest.fn(),centerOn:jest.fn()};
    camera.setZoom.mockImplementation((zoom:number)=>{camera.zoom=zoom;});s.cameras={main:camera};
    try {
      s.resize();expect(camera.setViewport).toHaveBeenLastCalledWith(0,0,1280,540);expect(camera.centerOn).toHaveBeenLastCalledWith(800,500);
      camera.midPoint={x:920,y:450};camera.zoom=1.3;s.scale={width:1440,height:900};s.resize();
      expect(camera.setViewport).toHaveBeenLastCalledWith(0,0,1440,720);expect(camera.zoom).toBe(1.3);
      expect(camera.centerOn).toHaveBeenLastCalledWith(920,450);
    } finally {dock.remove();}
  });
  it('measures the dock in CSS pixels and keeps labels, cue and orb at CSS size on a DPR 2 canvas (V3)',()=>{
    const s=scene(),dock=document.createElement('div');dock.className='level0-runtime__dock';
    dock.getBoundingClientRect=()=>({height:180}) as DOMRect;document.body.append(dock);
    s.dpr=2;s.scale={width:2560,height:1440};s.cue=chain();s.prompt=chain();s.orb=chain();s.ring=chain();
    const camera={midPoint:{x:800,y:500},zoom:1,height:0,setViewport:jest.fn(),setZoom:jest.fn(),centerOn:jest.fn()};
    camera.setViewport.mockImplementation((_x:number,_y:number,_w:number,h:number)=>{camera.height=h;});
    camera.setZoom.mockImplementation((zoom:number)=>{camera.zoom=zoom;});s.cameras={main:camera};
    try {
      s.resize();
      expect(camera.setViewport).toHaveBeenLastCalledWith(0,0,2560,1080);
      const zoom=camera.zoom;
      expect(s.prompt.setScale).toHaveBeenLastCalledWith(2/zoom);
      expect(s.cue.setScale).toHaveBeenLastCalledWith(2/zoom);
      // 150 CSS px from the top of the canvas, under the evening timeline.
      const [x,y]=s.cue.setPosition.mock.lastCall!;
      expect(x).toBe(1280);expect(540+(y-540)*zoom).toBeCloseTo(300,6);
      expect(s.cue.setWrapWidth).toHaveBeenLastCalledWith(580);
      expect(s.orb.setScale).toHaveBeenLastCalledWith((30/128)*(2/zoom));
      expect(s.ring.setStrokeStyle.mock.lastCall![0]).toBeCloseTo(2/zoom,10);
    } finally {dock.remove();}
  });
  it('uses the registered opaque silhouette and source role instead of fading an entire facade rectangle',()=>{
    const s=scene(),layer={depth:1700,getData:jest.fn(()=> 'wall')};
    const mask=new Uint8Array(1600*1000);mask[444*1600+800]=255;s.alphaMasks.set('wall',mask);
    expect(s.occludes(layer,{x:0,y:0},80,['wall'])).toBe(true);
    expect(s.occludes(layer,{x:0,y:0},80,['corner'])).toBe(false);
    expect(s.occludes(layer,{x:1,y:0},80,['wall'])).toBe(false);
  });
  it('grounds named contacts by measured foot anchors at the same human height and applies source occlusion depth',()=>{
    const s=scene(),lira={...chain(),texture:{key:HIDZU_CONTACT_ACTOR_MANIFEST.textureKey}};
    s.lira=lira;s.contactFrames=Array.from({length:16},()=>({height:200,originX:.42}));s.shadows=[chain()];
    const layer={depth:1700,getData:jest.fn(()=> 'wall')};s.architecture=[layer];
    jest.spyOn(s,'occludes').mockReturnValue(true);
    s.pose(lira,{x:0,y:0},{x:1,y:0},16,false,0);
    expect(lira.setPosition).toHaveBeenCalledWith(800,500);expect(lira.setDepth).toHaveBeenCalledWith(1699.5);
    expect(lira.setOrigin).toHaveBeenCalledWith(.42,1);expect(lira.setScale).toHaveBeenCalledWith(72/200);
    expect(lira.setFrame).toHaveBeenCalledWith(1);expect(s.shadows[0].setPosition).toHaveBeenCalledWith(800,499);
    const naila={...chain(),texture:{key:HIDZU_CONTACT_ACTOR_MANIFEST.textureKey}};
    s.pose(naila,{x:0,y:0},{x:1,y:0},16,false,0);expect(naila.setFrame).toHaveBeenCalledWith(9);
    const hero={...chain(),texture:{key:'hidzu-episode:cast'}};s.model.elapsed=.3;
    s.pose(hero,{x:0,y:0},{x:1,y:0},0,true,0);expect(hero.setFrame).toHaveBeenCalledWith(5);expect(hero.setScale).not.toHaveBeenCalled();
  });
});
