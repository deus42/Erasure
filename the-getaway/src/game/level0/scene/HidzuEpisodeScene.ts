import Phaser from 'phaser';
import type { WorldPoint } from '../layout/types';
import type { Level0SceneRuntime } from './Level0Scene';
import {
  createHidzuEpisode, stepHidzuEpisode, interactHidzuEpisode, episodeGuardPose, episodeSightDistance, episodeWalkable,
  EPISODE_CONTACT, EPISODE_CACHE, EPISODE_EXIT, EPISODE_GATE, EPISODE_SECURITY, EPISODE_TRANSIT, EPISODE_COPY, episodeGroundHeight, episodeOccludingSources,
  type HidzuEpisodeState, HIDZU_EPISODE_INTERACT, HIDZU_EPISODE_CHOICE, chooseHidzuEpisode, episodeProgress, EPISODE_EXTRACTION_SECONDS, type EpisodeChoice,
} from '../episode/hidzuEpisode';
import { HIDZU_EPISODE_ACTOR_MANIFEST } from '../../../content/characters/spriteManifest';

interface EpisodeManifest {
  width:number;height:number;origin:WorldPoint;axisX:WorldPoint;axisY:WorldPoint;humanHeightPx:number;
  layers:{id:string;path:string;depth:number}[];
  buildings:{id:string;position:number[];source:string}[];
}
const LAYERS=['corner','life','east','foreground','shelter','wall','barrier','locker'];
const FOOT={x:.5,y:237/256};
const LAYER_SOURCES:Record<string,string[]>={corner:['corner','corner-wing'],life:['life-front','life-return'],east:['east-front','east-street-return'],foreground:['foreground-center','foreground-left','foreground-west','southeast-edge'],wall:['wall']};
export interface HidzuSceneRuntime extends Level0SceneRuntime {
  onEpisodeCheckpoint(episode:HidzuEpisodeState):void;
}

/** Blender registered plates and source layers, with live actors and simulation. */
export class HidzuEpisodeScene extends Phaser.Scene {
  private runtime:HidzuSceneRuntime;
  private model=createHidzuEpisode();
  private manifest!:EpisodeManifest;
  private hero!:Phaser.GameObjects.Sprite;
  private patrol!:Phaser.GameObjects.Sprite;
  private patrolMoving=false;
  private fixedGuard!:Phaser.GameObjects.Sprite;
  private civilian!:Phaser.GameObjects.Sprite;
  private transit:Phaser.GameObjects.Sprite[]=[];
  private orb!:Phaser.GameObjects.Container;
  private ring!:Phaser.GameObjects.Ellipse;
  private prompt!:Phaser.GameObjects.Text;
  private cue!:Phaser.GameObjects.Text;
  private vision!:Phaser.GameObjects.Graphics;
  private shadows:Phaser.GameObjects.Ellipse[]=[];
  private architecture:Phaser.GameObjects.Image[]=[];
  private alphaMasks=new Map<string,Uint8Array>();
  private controls!:Record<string,Phaser.Input.Keyboard.Key>;
  private destination:WorldPoint|null=null;
  private checkpointMs=0;
  private fitZoom=1;
  private viewportInitialized=false;
  private lastFeedback='';
  private lastFootstep=0;
  private blockedCueUntil=0;
  private audio:AudioContext|null=null;
  private drag:WorldPoint|null=null;
  private interaction=()=>{if(this.runtime.isMovementPaused())return;this.model=interactHidzuEpisode(this.model);this.destination=null;this.publish();this.chime();};
  private choice=(event:Event)=>{
    const id=(event as CustomEvent<EpisodeChoice>).detail;
    this.model=chooseHidzuEpisode(this.model,id);this.destination=null;
    Object.values(this.controls).forEach(key=>key.reset());this.publish();this.chime();
  };
  constructor(runtime:HidzuSceneRuntime){super('HidzuEpisodeScene');this.runtime=runtime;}
  preload():void{
    this.load.json('episode:manifest','/environment/hidzu-accepted/manifest.json');
    this.load.image('episode:world','/environment/hidzu-accepted/world.png');
    for(const id of LAYERS)this.load.image(`episode:${id}`,`/environment/hidzu-accepted/${id}.png`);
    const actors=HIDZU_EPISODE_ACTOR_MANIFEST;
    this.load.spritesheet(actors.textureKey,actors.path,{frameWidth:actors.frameWidth,frameHeight:actors.frameHeight});
    this.load.on('loaderror',()=>this.runtime.onSceneFailure('The HIDZU episode assets could not load. Reload to retry.'));
  }
  create():void{
    this.manifest=this.cache.json.get('episode:manifest') as EpisodeManifest;
    if(!this.manifest||!this.textures.exists('episode:world'))return;
    this.model=this.runtime.getRun()?.hidzuEpisode ?? createHidzuEpisode();
    this.add.image(0,0,'episode:world').setOrigin(0).setDepth(-10000);
    for(const layer of this.manifest.layers){
      const image=this.add.image(0,0,`episode:${layer.id}`).setOrigin(0).setDepth(layer.depth);
      image.setData('id',layer.id);this.architecture.push(image);
      // Read registered alpha once. Per-frame canvas readbacks stall the render loop.
      const surface=document.createElement('canvas');surface.width=this.manifest.width;surface.height=this.manifest.height;
      const ctx=surface.getContext('2d',{willReadFrequently:true})!;
      ctx.drawImage(image.texture.getSourceImage() as HTMLImageElement,0,0);
      const rgba=ctx.getImageData(0,0,surface.width,surface.height).data;
      const alpha=new Uint8Array(surface.width*surface.height);
      for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];
      this.alphaMasks.set(layer.id,alpha);
    }
    this.vision=this.add.graphics().setDepth(-1);
    this.hero=this.actor(2,80);this.patrol=this.actor(8,74);this.fixedGuard=this.actor(8,74);this.civilian=this.actor(16,72);
    this.transit=[this.actor(17,70),this.actor(16,70)];
    for(let i=0;i<6;i++)this.shadows.push(this.add.ellipse(0,0,14,5,0x03080a,.4));
    this.ring=this.add.ellipse(0,0,17,7).setStrokeStyle(1,0xb9cacb,.65);
    const core=this.add.circle(0,0,3,0x8ed5dc,.9);
    const halo=this.add.circle(0,0,6).setStrokeStyle(1,0x599ba8,.7);
    this.orb=this.add.container(0,0,[halo,core]).setDepth(3000);
    this.prompt=this.add.text(0,0,'',{fontFamily:'monospace',fontSize:'13px',color:'#d4dddd',backgroundColor:'#10171dd9',padding:{x:9,y:5}}).setOrigin(.5,1).setDepth(4000);
    this.cue=this.add.text(0,0,'',{fontFamily:'sans-serif',fontSize:'16px',color:'#dde5e5',backgroundColor:'#10171de8',padding:{x:20,y:13},wordWrap:{width:580}}).setOrigin(.5,0).setScrollFactor(0).setDepth(5000);
    this.controls=this.input.keyboard!.addKeys('W,A,S,D,E,O,SHIFT,UP,LEFT,DOWN,RIGHT') as Record<string,Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.addCapture(['W','A','S','D','E','O','UP','LEFT','DOWN','RIGHT']);
    this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
      if(this.runtime.isObservationActive()){this.drag={x:pointer.x,y:pointer.y};return;}
      if(this.runtime.isMovementPaused())return;
      if(this.model.phase==='captured'||this.model.phase==='complete')return;
      const hit=pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      const p=this.unproject(hit);
      if(episodeWalkable(p))this.destination=p;
      else this.blockedMovement();
      this.startAudio();
    });
    this.input.on('pointermove',(pointer:Phaser.Input.Pointer)=>{
      if(!this.drag||!pointer.isDown||!this.runtime.isObservationActive())return;
      this.cameras.main.scrollX-=(pointer.x-this.drag.x)/this.cameras.main.zoom;
      this.cameras.main.scrollY-=(pointer.y-this.drag.y)/this.cameras.main.zoom;
      this.drag={x:pointer.x,y:pointer.y};
    });
    this.input.on('pointerup',()=>{this.drag=null;});
    this.input.on('wheel',(_p:unknown,_o:unknown,_dx:number,dy:number)=>{
      this.cameras.main.setZoom(Phaser.Math.Clamp(this.cameras.main.zoom*(dy>0?.92:1.08),this.fitZoom,this.fitZoom*1.7));
    });
    window.addEventListener(HIDZU_EPISODE_INTERACT,this.interaction);
    window.addEventListener(HIDZU_EPISODE_CHOICE,this.choice);
    this.scale.on('resize',this.resize,this);this.resize();
    this.events.once('shutdown',()=>{
      window.removeEventListener(HIDZU_EPISODE_INTERACT,this.interaction);
      window.removeEventListener(HIDZU_EPISODE_CHOICE,this.choice);
      this.scale.off('resize',this.resize,this);this.alphaMasks.clear();void this.audio?.close();
    });
    this.runtime.onSceneReady(true);this.publish();this.present(false);
  }
  private actor(row:number,height:number):Phaser.GameObjects.Sprite{
    return this.add.sprite(0,0,HIDZU_EPISODE_ACTOR_MANIFEST.textureKey,row).setOrigin(FOOT.x,FOOT.y).setScale(height/(row===16?204:205));
  }
  private blockedMovement():void{
    this.destination=null;
    this.model={...this.model,feedback:'episode.movement_blocked'};
    this.blockedCueUntil=this.model.elapsed+3;
    this.publish();
  }
  private project(p:WorldPoint):WorldPoint{
    const m=this.manifest;return{x:m.origin.x+(m.axisX.x-m.origin.x)*p.x+(m.axisY.x-m.origin.x)*p.y,y:m.origin.y+(m.axisX.y-m.origin.y)*p.x+(m.axisY.y-m.origin.y)*p.y};
  }
  private unproject(p:WorldPoint):WorldPoint{
    const m=this.manifest,ax=m.axisX.x-m.origin.x,ay=m.axisX.y-m.origin.y,bx=m.axisY.x-m.origin.x,by=m.axisY.y-m.origin.y,det=ax*by-ay*bx;
    const x=p.x-m.origin.x,y=p.y-m.origin.y;return{x:(x*by-y*bx)/det,y:(y*ax-x*ay)/det};
  }
  private resize():void{
    const w=this.scale.width,h=this.scale.height;
    const hud=document.querySelector('.level0-runtime__dock')?.getBoundingClientRect().height ?? h*.20;
    const available=Math.max(200,h-hud);
    const previousCenter={...this.cameras.main.midPoint};
    const previousZoom=this.cameras.main.zoom;
    this.cameras.main.setViewport(0,0,w,available);
    this.fitZoom=Math.max(w/this.manifest.width,available/this.manifest.height);this.cameras.main.setZoom(this.fitZoom);
    if(this.viewportInitialized){
      this.cameras.main.setZoom(Math.max(this.fitZoom,previousZoom));
      this.cameras.main.centerOn(previousCenter.x,previousCenter.y);
    }else this.cameras.main.centerOn(this.manifest.width*.5,this.manifest.height*.5);
    this.viewportInitialized=true;
    this.cue.setPosition(w/2,available/2+((w<800?100:58)-available/2)/this.cameras.main.zoom).setScale(1/this.cameras.main.zoom).setWordWrapWidth(Math.min(580,w-64));
  }
  update(time:number,delta:number):void{
    if(!this.hero)return;
    if(!this.model.progress?.conversation&&Phaser.Input.Keyboard.JustDown(this.controls.O))this.runtime.onObservationToggle();
    if(this.runtime.isMovementPaused()){this.present(false);return;}
    if(Phaser.Input.Keyboard.JustDown(this.controls.E))this.interaction();
    const x=Number(this.controls.D.isDown||this.controls.RIGHT.isDown)-Number(this.controls.A.isDown||this.controls.LEFT.isDown);
    const y=Number(this.controls.S.isDown||this.controls.DOWN.isDown)-Number(this.controls.W.isDown||this.controls.UP.isDown);
    let input={x:(x+y)*Math.SQRT1_2,y:(x-y)*Math.SQRT1_2};
    if(x||y){this.destination=null;this.startAudio();}
    else if(this.destination){
      input={x:this.destination.x-this.model.position.x,y:this.destination.y-this.model.position.y};
      if(Math.hypot(input.x,input.y)<.2){input={x:0,y:0};this.destination=null;}
    }
    const previous=this.model.position;
    const previousGuard=episodeGuardPose(this.model).position;
    this.model=stepHidzuEpisode(this.model,input,delta/1000,this.controls.SHIFT.isDown);
    this.patrolMoving=Math.hypot(previousGuard.x-this.model.guardPosition.x,previousGuard.y-this.model.guardPosition.y)>.001;
    const moved=Math.hypot(previous.x-this.model.position.x,previous.y-this.model.position.y)>.001;
    if(this.destination&&!moved&&Math.hypot(input.x,input.y)>.2){
      if(this.model.phase==='captured'||this.model.phase==='complete')this.destination=null;
      else this.blockedMovement();
    }
    const camera=this.cameras.main, point=this.project(this.model.position);
    const halfW=camera.width/(2*camera.zoom),halfH=camera.height/(2*camera.zoom);
    // At the accepted overview the frame is fixed; follow only after deliberate zoom-in.
    const follow=(p:number,mid:number,half:number,extent:number):number=>{
      if(half*2>=extent)return extent/2;
      const edge=Phaser.Math.Clamp(p,mid-half*.9,mid+half*.9);
      return Phaser.Math.Clamp(mid+p-edge,half,extent-half);
    };
    camera.centerOn(follow(point.x,camera.midPoint.x,halfW,this.manifest.width),follow(point.y,camera.midPoint.y,halfH,this.manifest.height));
    this.present(moved);
    if(moved&&time-this.lastFootstep>410){this.lastFootstep=time;this.footstep();}
    this.checkpointMs+=delta;
    if(this.checkpointMs>150||this.lastFeedback!==this.model.feedback){this.publish();this.checkpointMs=0;}
  }
  private occludes(layer:Phaser.GameObjects.Image,p:WorldPoint,height:number,sources=episodeOccludingSources(p)):boolean{
    const roles=LAYER_SOURCES[layer.getData('id') as string]??[];
    if(!roles.some(id=>sources.includes(id)))return false;
    const ground=this.project(p),feet=ground.y-episodeGroundHeight(p)*80/1.8;
    const mask=this.alphaMasks.get(layer.getData('id') as string);
    return [feet-height*.7,feet-8].some(y=>(mask?.[Math.round(y)*this.manifest.width+Math.round(ground.x)]??0)>180);
  }
  private pose(sprite:Phaser.GameObjects.Sprite,p:WorldPoint,f:WorldPoint,row:number,walking:boolean,index:number):void{
    const ground=this.project(p);const feetY=ground.y-episodeGroundHeight(p)*80/1.8;
    const sources=episodeOccludingSources(p);
    const occluders=this.architecture.filter(layer=>this.occludes(layer,p,80,sources));
    const depth=occluders.length?Math.min(...occluders.map(layer=>layer.depth))-.5:2000+ground.y/1000;
    sprite.setPosition(ground.x,feetY).setDepth(depth);
    const d={x:this.project(f).x-this.manifest.origin.x,y:this.project(f).y-this.manifest.origin.y};
    const col=d.y>=0?(d.x<0?0:1):(d.x<0?2:3);
    const frame=row+col+(walking&&Math.floor(this.model.elapsed*5)%2===1?4:0);sprite.setFrame(frame);
    this.shadows[index]?.setPosition(ground.x,feetY-1).setDepth(depth-.1);
  }
  private present(moving:boolean):void{
    this.pose(this.hero,this.model.position,this.model.facing,0,moving,0);
    const guard=episodeGuardPose(this.model);
    this.pose(this.patrol,guard.position,guard.facing,8,this.patrolMoving,1);
    this.pose(this.fixedGuard,EPISODE_SECURITY,{x:0,y:-1},8,false,2);
    this.pose(this.civilian,EPISODE_CONTACT,{x:-1,y:-1},16,false,3);
    this.transit.forEach((actor,i)=>this.pose(actor,EPISODE_TRANSIT[i],i?{x:-1,y:-1}:{x:1,y:0},16,false,4+i));
    const p=this.project(this.model.position);this.ring.setPosition(p.x,this.hero.y).setDepth(this.hero.depth-.05);
    this.orb.setPosition(p.x+15,p.y-this.manifest.humanHeightPx*.75).setVisible(this.runtime.isGeorgePresentationVisible());
    const near=(point:WorldPoint,range:number)=>Math.hypot(point.x-this.model.position.x,point.y-this.model.position.y)<range;
    const uk=this.runtime.getLocale()==='uk';let label='';
    if(near(EPISODE_CONTACT,2.4))label=uk?'E · Запитати про обхід':'E · Ask about the service route';
    else if(near(EPISODE_GATE,2.4))label=uk?'E · Поговорити з охороною':'E · Speak to security';
    else if(near(EPISODE_CACHE,1.4)&&this.model.phase!=='return')label=uk?'E · Відкрити шафу':'E · Open service locker';
    else if(this.model.phase==='return'&&near(EPISODE_EXIT,1.8))label=uk?'E · Повернути вантаж':'E · Return the case';
    if(this.model.suspicion>0&&this.model.phase!=='captured')label=(this.model.security?.mode==='investigate' && !this.model.progress?.directlyObserved ? (uk?'Перевіряє останнє місце · ':'Checking last sighting · ') : (uk?'Увага охорони: ':'Guard attention: '))+Math.ceil(this.model.suspicion)+'%';
    if(this.model.phase==='captured')label=uk?'E · Повторити':'E · Retry encounter';
    const progress=episodeProgress(this.model);
    if(progress.extractionSeconds!==null)label=(uk?'Засувка: ':'Latch: ')+Math.ceil(EPISODE_EXTRACTION_SECONDS-progress.extractionSeconds)+(uk?' с · E — скасувати':'s · E — cancel')+(this.model.suspicion>0?` · ${Math.ceil(this.model.suspicion)}%`:'');
    if(this.model.phase==='complete')label=uk?'E · Підсумок':'E · Review outcome';
    if(progress.conversation)label='';
    this.prompt.setText(label).setPosition(p.x,p.y-this.manifest.humanHeightPx-8).setVisible(Boolean(label));
    const blockedCue=this.model.feedback==='episode.movement_blocked'&&this.model.elapsed<this.blockedCueUntil;
    const showCue=blockedCue||['episode.intro','episode.contact','episode.gate','episode.cache','episode.captured','episode.complete','episode.seen','episode.searching','episode.recovering','episode.cover_needed','episode.hidden'].includes(this.model.feedback);
    this.cue.setText(showCue?(EPISODE_COPY[this.model.feedback]?.[uk?'uk':'en']??''):'');
    this.cue.setVisible(!progress.conversation&&showCue&&!this.runtime.isObservationActive()&&(blockedCue||this.model.elapsed<8||this.model.phase==='captured'||this.model.phase==='complete'||Boolean(label)));
    this.vision.clear();
    if(this.runtime.isObservationActive()||this.model.suspicion>0){
      for(const watcher of [guard,{position:EPISODE_SECURITY,facing:{x:.4,y:-Math.sqrt(.84)}}]){
        const angle=Math.atan2(watcher.facing.y,watcher.facing.x),points=[this.project(watcher.position)];
        for(let a=-.98;a<=.99;a+=.08){
          const direction={x:Math.cos(angle+a),y:Math.sin(angle+a)};
          const range=this.controls.SHIFT.isDown?4.6:6.4;
          const r=episodeSightDistance(watcher.position,direction,range);
          points.push(this.project({x:watcher.position.x+direction.x*r,y:watcher.position.y+direction.y*r}));
        }
        this.vision.fillStyle(this.model.suspicion>0?0xbe5045:0xb1bcbf,.10);this.vision.fillPoints(points,true);
        this.vision.lineStyle(1,this.model.suspicion>0?0xd27b64:0xb1bcbf,.35);this.vision.strokePoints(points,true);
      }
    }
    // Alpha comes from the actual registered source silhouette, not a broad facade rectangle.
    const sources=episodeOccludingSources(this.model.position);
    for(const layer of this.architecture){
      const covered=this.occludes(layer,this.model.position,80,sources);
      layer.setAlpha(covered?.28:1);
    }
  }

  private publish():void{this.lastFeedback=this.model.feedback;this.runtime.onEpisodeCheckpoint(this.model);}
  private startAudio():void{
    if(!this.audio){this.audio=new AudioContext();}
    if(this.audio.state==='suspended')void this.audio.resume();
  }
  private footstep():void{
    if(!this.audio||this.audio.state!=='running')return;
    const osc=this.audio.createOscillator(),gain=this.audio.createGain();osc.type='triangle';osc.frequency.value=95;
    gain.gain.setValueAtTime(.008,this.audio.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,this.audio.currentTime+.07);
    osc.connect(gain);gain.connect(this.audio.destination);osc.start();osc.stop(this.audio.currentTime+.08);
  }
  private chime():void{
    if(!this.audio)return;const o=this.audio.createOscillator(),g=this.audio.createGain();o.frequency.value=this.model.phase==='captured'?150:540;
    g.gain.setValueAtTime(.015,this.audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,this.audio.currentTime+.25);o.connect(g);g.connect(this.audio.destination);o.start();o.stop(this.audio.currentTime+.26);
  }
}
