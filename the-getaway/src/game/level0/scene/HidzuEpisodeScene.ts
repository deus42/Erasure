import { level0Available, level0ContactPassed } from '../episode/eveningTimetable';
import { operationKnownMarkers, operationTime } from '../episode/hidzuKnowledge';
import { level0EndingOf, type Level0Ending } from '../episode/endings';
import { currentStep, type Level0StepTargetId } from '../episode/currentStep';
import { resolveLabelOverlaps, WorldCue, WorldLabel, WORLD_LABEL_COLOR } from './worldLabels';
import { civicDisplayLines, CIVIC_STATUS_COPY } from './civicDisplayCopy';
import { ensureGeorgeOrbTexture, georgeOrbScale, GEORGE_ORB_FLOAT_MS, GEORGE_ORB_FLOAT_PX } from './georgeOrbTexture';
import { LOGISTICS_CAMERAS, logisticsCameraPoses, isHidzuRestrictedPoint } from '../episode/hidzuNetwork';
import { Level0ThresholdAmbience } from '../audio/thresholdAmbience';
import { streetStageAt } from '../city/streetMoments';
import { primeLevel0AudioCues } from '../../feedback/audioCues';
import { OPERATION_ANCHORS, operationNear, operationInteractionRadius, type OperationAnchor } from '../episode/hidzuOperation';
import Phaser from 'phaser';
import type { WorldPoint } from '../layout/types';
import type { Level0SceneRuntime } from './Level0Scene';
import {
  createHidzuEpisode, stepHidzuEpisode, interactHidzuEpisode, episodeGuardPose, episodeSightDistance, episodeWalkable, episodeGateOccupied,
  EPISODE_CONTACT, EPISODE_CACHE, EPISODE_EXIT, EPISODE_GATE, EPISODE_SECURITY, EPISODE_TRANSIT, EPISODE_COPY, episodeGroundHeight, episodeOccludingSources,
  type HidzuEpisodeState, HIDZU_EPISODE_INTERACT, HIDZU_EPISODE_CHOICE, chooseHidzuEpisode, episodeProgress, EPISODE_EXTRACTION_SECONDS, type EpisodeChoice,
} from '../episode/hidzuEpisode';
import { HIDZU_CONTACT_ACTOR_MANIFEST, HIDZU_EPISODE_ACTOR_MANIFEST } from '../../../content/characters/spriteManifest';

interface ContactFrame {x:number;y:number;width:number;height:number;originX:number}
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
  onOperationInteraction(anchor?:OperationAnchor):void;
}

/** Blender registered plates and source layers, with live actors and simulation. */
export class HidzuEpisodeScene extends Phaser.Scene {
  private runtime:HidzuSceneRuntime;
  private model=createHidzuEpisode();
  private manifest!:EpisodeManifest;
  private contactFrames:ContactFrame[]=[];
  private hero!:Phaser.GameObjects.Sprite;
  private patrol!:Phaser.GameObjects.Sprite;
  private patrolMoving=false;
  private fixedGuard!:Phaser.GameObjects.Sprite;
  private civilian!:Phaser.GameObjects.Sprite;
  private lira!:Phaser.GameObjects.Sprite;
  private transit:Phaser.GameObjects.Sprite[]=[];
  private orb!:Phaser.GameObjects.Image;
  private orbFloat={v:0};
  private ring!:Phaser.GameObjects.Ellipse;
  private prompt!:WorldLabel;
  private cue!:WorldCue;
  private vision!:Phaser.GameObjects.Graphics;
  // Block 1, V3: labels, prompt, cue and displays keep their CSS size at any zoom (dpr / camera.zoom).
  private dpr=1;
  private knownLabels=new Map<string,WorldLabel>();
  private civicDisplays:WorldLabel[]=[];
  private civicDisplayBottoms:WorldPoint[]=[];
  private devices!:Phaser.GameObjects.Graphics;
  private ambience=new Level0ThresholdAmbience();
  private shadows:Phaser.GameObjects.Ellipse[]=[];
  private architecture:Phaser.GameObjects.Image[]=[];
  private alphaMasks=new Map<string,Uint8Array>();
  private controls!:Record<string,Phaser.Input.Keyboard.Key>;
  private destination:WorldPoint|null=null;
  private destinationStopRadius=.2;
  private checkpointMs=0;
  private fitZoom=1;
  private viewportInitialized=false;
  private endingId:Level0Ending['id']|null=null;
  private endingCameraReturn:WorldPoint|null=null;
  private endingCameraTarget:WorldPoint|null=null;
  private lastFeedback='';
  private lastFootstep=0;
  private blockedCueUntil=0;
  private audio:AudioContext|null=null;
  private needleHum:{tone:OscillatorNode;gain:GainNode;pan:StereoPannerNode}|null=null;
  private drag:WorldPoint|null=null;
  private interaction=()=>{
    if(this.runtime.isMovementPaused())return;
    if(this.model.operation){
      if(this.visibleLocker()&&operationNear(this.model.position,EPISODE_CACHE,1.4)&&!operationNear(this.model.position,EPISODE_CACHE,operationInteractionRadius('cache'))&&episodeProgress(this.model).extractionSeconds===null){this.approachContact('cache');return;}
      this.publish();this.runtime.onOperationInteraction();this.model=this.runtime.getRun()!.hidzuEpisode!;this.destination=null;this.chime();return;
    }
    this.model=interactHidzuEpisode(this.model);this.destination=null;this.publish();this.chime();
  };
  private choice=(event:Event)=>{
    const id=(event as CustomEvent<EpisodeChoice>).detail;
    this.model=chooseHidzuEpisode(this.model,id);this.destination=null;
    Object.values(this.controls).forEach(key=>key.reset());this.publish();this.chime();
  };
  constructor(runtime:HidzuSceneRuntime){super('HidzuEpisodeScene');this.runtime=runtime;}
  preload():void{
    const plateFolder = window.devicePixelRatio >= 1.5 ? '2x' : '1x';
    const plateRoot = `/environment/hidzu-wet/${plateFolder}`;
    this.load.json('episode:manifest','/environment/hidzu-wet/manifest.json');
    this.load.image('episode:world', `${plateRoot}/world.png`);
    for (const id of LAYERS) {
      this.load.image(`episode:${id}`, `${plateRoot}/${id}.png`);
      if (plateFolder === '2x') this.load.image(`episode:mask:${id}`, `/environment/hidzu-wet/1x/${id}.png`);
    }
    const actors=HIDZU_EPISODE_ACTOR_MANIFEST;
    this.load.spritesheet(actors.textureKey,actors.path,{frameWidth:actors.frameWidth,frameHeight:actors.frameHeight});
    this.load.image(HIDZU_CONTACT_ACTOR_MANIFEST.textureKey,HIDZU_CONTACT_ACTOR_MANIFEST.path);
    this.load.json('episode:contact-frames',HIDZU_CONTACT_ACTOR_MANIFEST.metadata);
    this.load.on('loaderror',()=>this.runtime.onSceneFailure('The HIDZU episode assets could not load. Reload to retry.'));
  }
  create():void{
    this.manifest=this.cache.json.get('episode:manifest') as EpisodeManifest;
    if(!this.manifest||!this.textures.exists('episode:world'))return;
    this.model=this.runtime.getRun()?.hidzuEpisode ?? createHidzuEpisode();
    const textureScale=(this.textures.get('episode:world').getSourceImage() as HTMLImageElement).width/this.manifest.width;
    this.add.image(0,0,'episode:world').setOrigin(0).setScale(1/textureScale).setDepth(-10000);
    for(const layer of this.manifest.layers){
      const image=this.add.image(0,0,`episode:${layer.id}`).setOrigin(0).setScale(1/textureScale).setDepth(layer.depth);
      image.setData('id',layer.id);this.architecture.push(image);
      // Read registered alpha once. Per-frame canvas readbacks stall the render loop.
      const surface=document.createElement('canvas');surface.width=this.manifest.width;surface.height=this.manifest.height;
      const ctx=surface.getContext('2d',{willReadFrequently:true})!;
      // Use the original 1x alpha at both densities, including antialiased edges.
      const maskKey = `episode:mask:${layer.id}`;
      const maskTexture = textureScale === 1 ? image.texture : this.textures.get(maskKey);
      ctx.drawImage(maskTexture.getSourceImage() as HTMLImageElement,0,0,this.manifest.width,this.manifest.height);
      if (textureScale !== 1) this.textures.remove(maskKey);
      const rgba=ctx.getImageData(0,0,surface.width,surface.height).data;
      const alpha=new Uint8Array(surface.width*surface.height);
      for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];
      this.alphaMasks.set(layer.id,alpha);
    }
    this.dpr=1/this.scale.zoom;
    this.vision=this.add.graphics().setDepth(-1);
    this.devices=this.add.graphics().setDepth(2800);
    for(const [index,position] of [{x:-3.1,y:-4.2},{x:-1.4,y:11.8},OPERATION_ANCHORS.camera].entries()){
      const p=this.project(position);
      this.civicDisplayBottoms.push({x:p.x,y:p.y-(index===0?170:70)});
      this.civicDisplays.push(new WorldLabel(this,'display',this.dpr).setDepth(2801).setVisible(false));
    }
    this.contactFrames=this.cache.json.get('episode:contact-frames').frames as ContactFrame[];
    this.contactFrames.forEach((frame,index)=>this.textures.get(HIDZU_CONTACT_ACTOR_MANIFEST.textureKey).add(index,0,frame.x,frame.y,frame.width,frame.height));
    this.hero=this.actor(2,80);this.patrol=this.actor(8,74);this.fixedGuard=this.actor(8,74);this.civilian=this.actor(16,72);
    this.transit=[this.actor(17,70),this.actor(16,70)];
    this.lira=this.actor(16,72).setTexture(HIDZU_CONTACT_ACTOR_MANIFEST.textureKey,0);
    this.transit[1].setTexture(HIDZU_CONTACT_ACTOR_MANIFEST.textureKey,8);
    for(const [actor,id] of [[this.lira,'lira'],[this.transit[1],'naila'],[this.civilian,'brant'],[this.fixedGuard,'gate']] as const){
      actor.setInteractive({pixelPerfect:true,alphaTolerance:1,useHandCursor:true}).on('pointerdown',(_pointer:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData)=>{event.stopPropagation();this.approachContact(id);});
    }
    for(let i=0;i<7;i++)this.shadows.push(this.add.ellipse(0,0,14,5,0x03080a,.4));
    // The hero keeps a quiet 1-pixel ring; places have no rings (GDR-UI-009).
    this.ring=this.add.ellipse(0,0,17,7).setStrokeStyle(1,WORLD_LABEL_COLOR.heroRing,WORLD_LABEL_COLOR.heroRingAlpha);
    this.orb=this.add.image(0,0,ensureGeorgeOrbTexture(this)).setDepth(3000);
    if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)this.tweens.add({targets:this.orbFloat,v:1,duration:GEORGE_ORB_FLOAT_MS/2,ease:'Sine.easeInOut',yoyo:true,repeat:-1});
    this.prompt=new WorldLabel(this,'prompt',this.dpr).setDepth(4000).setVisible(false);
    this.cue=new WorldCue(this,this.dpr).setScrollFactor(0,0,true).setDepth(5000).setVisible(false);
    this.controls=this.input.keyboard!.addKeys('W,A,S,D,E,O,UP,LEFT,DOWN,RIGHT') as Record<string,Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.on('keydown-E',(event:KeyboardEvent)=>{if(!event.repeat)this.interaction();});
    this.input.keyboard!.addCapture(['W','A','S','D','E','O','UP','LEFT','DOWN','RIGHT']);
    this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
      if(this.endingId)return;
      if(this.runtime.isObservationActive()){this.drag={x:pointer.x,y:pointer.y};return;}
      if(this.runtime.isMovementPaused())return;
      if(this.model.phase==='captured'||this.model.phase==='complete')return;
      const hit=pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      const p=this.unproject(hit);
      if(episodeWalkable(p,.22,this.model.operation?.publicAuthorized,this.eveningConditions().serviceGapOpen)){this.destination=p;this.destinationStopRadius=.2;}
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
      if(this.endingId)return;
      this.cameras.main.setZoom(Phaser.Math.Clamp(this.cameras.main.zoom*(dy>0?.92:1.08),this.fitZoom,this.fitZoom*1.7));
      this.applyUiScale();
    });
    window.addEventListener(HIDZU_EPISODE_INTERACT,this.interaction);
    window.addEventListener(HIDZU_EPISODE_CHOICE,this.choice);
    this.scale.on('resize',this.resize,this);this.resize();
    this.events.once('shutdown',()=>{
      window.removeEventListener(HIDZU_EPISODE_INTERACT,this.interaction);
      window.removeEventListener(HIDZU_EPISODE_CHOICE,this.choice);
      this.scale.off('resize',this.resize,this);this.alphaMasks.clear();this.ambience.dispose();void this.audio?.close();
    });
    this.runtime.onSceneReady(true);this.publish();this.present(false);
  }
  private approachContact(id:OperationAnchor):void{
    if(this.runtime.isMovementPaused())return;
    const latest=this.runtime.getRun()?.hidzuEpisode;
    if(!latest?.operation||latest.phase==='captured'||latest.phase==='complete')return;
    if(latest.operation.revision!==this.model.operation?.revision)this.model=latest;
    const target=OPERATION_ANCHORS[id];
    if(!operationNear(this.model.position,target,id==='cache'?.35:1.4)){
      this.destination={...target};this.destinationStopRadius=id==='cache'?.2:.9;this.startAudio();return;
    }
    this.destination=null;this.publish();this.runtime.onOperationInteraction(id);
    this.model=this.runtime.getRun()!.hidzuEpisode!;this.chime();
  }
  private actor(row:number,height:number):Phaser.GameObjects.Sprite{
    return this.add.sprite(0,0,HIDZU_EPISODE_ACTOR_MANIFEST.textureKey,row).setOrigin(FOOT.x,FOOT.y).setScale(height/(row===16?204:205));
  }
  private visibleLocker():boolean{
    if(!this.model.operation?.departed||this.model.operation.medkits)return false;
    const d=Phaser.Math.Distance.Between(this.model.position.x,this.model.position.y,EPISODE_CACHE.x,EPISODE_CACHE.y);
    if(d>=3)return false;
    return episodeSightDistance(this.model.position,{x:(EPISODE_CACHE.x-this.model.position.x)/(d||1),y:(EPISODE_CACHE.y-this.model.position.y)/(d||1)},d)>=d-.05;
  }
  private approachKnownPlace(id:string):void{
    if(this.runtime.isMovementPaused())return;
    const run=this.runtime.getRun(),ep=run?.hidzuEpisode;
    if(!run||!ep?.operation||ep.phase==='captured'||ep.phase==='complete')return;
    if(id==='safehouse'){this.approachContact('safehouse');return;}
    const marker=operationKnownMarkers(run,false).find(place=>place.id===id);
    if(marker?.exact&&(id==='lira'||id==='naila'||id==='brant')){this.approachContact(id);return;}
    if(!marker?.exact||!(id.startsWith('hide.')||(id==='hidzu'&&ep.operation.publicAuthorized)))return;
    // A known entrance is not a safe route. A click steers physically to its
    // ground point; collision, patrols and the player's next input still apply.
    this.destination={...marker.position};this.destinationStopRadius=.2;this.startAudio();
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
    // Game pixels are device pixels; the dock is measured in CSS pixels.
    const hud=(document.querySelector('.level0-runtime__dock')?.getBoundingClientRect().height ?? h/this.dpr*.20)*this.dpr;
    const available=Math.max(200*this.dpr,h-hud);
    const previousCenter={...this.cameras.main.midPoint};
    const previousZoom=this.cameras.main.zoom;
    this.cameras.main.setViewport(0,0,w,available);
    this.fitZoom=Math.max(w/this.manifest.width,available/this.manifest.height);this.cameras.main.setZoom(this.fitZoom);
    if(this.viewportInitialized){
      this.cameras.main.setZoom(Math.max(this.fitZoom,previousZoom));
      this.cameras.main.centerOn(previousCenter.x,previousCenter.y);
    }else this.cameras.main.centerOn(this.manifest.width*.5,this.manifest.height*.5);
    this.viewportInitialized=true;
    this.applyUiScale();
    if(this.endingCameraTarget)this.moveEndingCamera(this.endingCameraTarget,true);
  }
  /** Keep the accepted plate and zoom; a scene pan must never expose its edges. */
  private moveEndingCamera(point:WorldPoint,instant:boolean):void{
    const camera=this.cameras.main;
    const clamp=(value:number,half:number,extent:number):number=>half*2>=extent?extent/2:Phaser.Math.Clamp(value,half,extent-half);
    const x=clamp(point.x,camera.width/(2*camera.zoom),this.manifest.width);
    const y=clamp(point.y,camera.height/(2*camera.zoom),this.manifest.height);
    if(instant){camera.panEffect.reset();camera.centerOn(x,y);}
    else camera.pan(x,y,800,'Sine.easeInOut',true);
  }
  private presentEndingCamera(ending:Level0Ending|null):void{
    if(this.endingId===(ending?.id??null))return;
    const camera=this.cameras.main;
    if(!ending){
      this.endingId=null;this.endingCameraTarget=null;
      if(this.endingCameraReturn)this.moveEndingCamera(this.endingCameraReturn,true);
      this.endingCameraReturn=null;
      return;
    }
    if(!this.endingId)this.endingCameraReturn={...camera.midPoint};
    this.endingId=ending.id;this.destination=null;this.drag=null;
    Object.values(this.controls).forEach(key=>key.reset());
    let target:WorldPoint;
    if(ending.id==='midnight'||ending.id==='success')target=this.civicDisplayBottoms[0];
    else if(ending.id==='capture'){
      const episode=this.runtime.getRun()?.hidzuEpisode??this.model;
      target=this.project(episodeGuardPose(episode).position);
      target={x:target.x,y:target.y-37};
    }else if(ending.id==='bittersweet'){
      target=this.project(OPERATION_ANCHORS.lira);target={x:target.x,y:target.y-36};
    }else{
      // Accepted compose.py: bench (-4.7,-3.65,.5), turned 90° around (-4.7,-3.5).
      target=this.project({x:-4.55,y:-3.5});target={x:target.x,y:target.y-.5*80/1.8};
    }
    this.endingCameraTarget=target;
    this.moveEndingCamera(target,Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  }
  /** Labels, prompt, displays, cue and orb keep their CSS size; called on resize and on each wheel step. */
  private applyUiScale():void{
    const camera=this.cameras.main,s=this.dpr/camera.zoom,w=this.scale.width,available=camera.height;
    // The cue sits under the evening timeline: 150 CSS px from the top, 100 on narrow screens.
    const top=(w/this.dpr<800?100:150)*this.dpr;
    this.cue.setScale(s).setPosition(w/2,available/2+(top-available/2)/camera.zoom).setWrapWidth(Math.min(580,w/this.dpr-64));
    this.prompt.setScale(s);
    this.knownLabels.forEach(label=>label.setScale(s));
    this.civicDisplays.forEach((display,index)=>display.setScale(s).placeAt(this.civicDisplayBottoms[index].x,this.civicDisplayBottoms[index].y));
    this.orb.setScale(georgeOrbScale(this.dpr,camera.zoom));
    this.ring.setStrokeStyle(s,WORLD_LABEL_COLOR.heroRing,WORLD_LABEL_COLOR.heroRingAlpha);
  }
  update(time:number,delta:number):void{
    if(!this.hero)return;
    const latest=this.runtime.getRun()?.hidzuEpisode;
    if(latest?.operation && latest.operation.revision!==this.model.operation?.revision){
      const interrupt=(Boolean(latest.operation.node)&&latest.operation.node!==this.model.operation?.node)||latest.phase==='captured'||latest.phase==='complete';
      this.model=latest;
      if(interrupt){this.destination=null;Object.values(this.controls).forEach(key=>key.reset());}
    }
    if(!this.model.progress?.conversation&&Phaser.Input.Keyboard.JustDown(this.controls.O))this.runtime.onObservationToggle();
    const run=this.runtime.getRun();
    if(run)this.ambience.updateFrame({playerX:this.model.position.x,playerY:this.model.position.y,stage:streetStageAt(run.worldClock.currentMinute),paused:this.runtime.isMovementPaused(),emitters:[{id:'ambience.restaurant',x:-8,y:2,radius:4},{id:'ambience.workshop',x:4,y:6,radius:4},{id:'ambience.apartment',x:-1,y:-1,radius:3}]});
    this.updateNeedleAudio();
    if(this.runtime.isMovementPaused()){this.present(false);return;}

    const x=Number(this.controls.D.isDown||this.controls.RIGHT.isDown)-Number(this.controls.A.isDown||this.controls.LEFT.isDown);
    const y=Number(this.controls.S.isDown||this.controls.DOWN.isDown)-Number(this.controls.W.isDown||this.controls.UP.isDown);
    let input={x:(x+y)*Math.SQRT1_2,y:(x-y)*Math.SQRT1_2};
    if(x||y){this.destination=null;this.startAudio();}
    else if(this.destination){
      input={x:this.destination.x-this.model.position.x,y:this.destination.y-this.model.position.y};
      if(Math.hypot(input.x,input.y)<this.destinationStopRadius){input={x:0,y:0};this.destination=null;}
    }
    const previous=this.model.position;
    const previousGuard=episodeGuardPose(this.model).position;
    this.model=stepHidzuEpisode(this.model,input,delta/1000,this.eveningConditions());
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
    const frame=row+col+(walking&&Math.floor(this.model.elapsed*5)%2===1?4:0);if(sprite.texture.key!==HIDZU_CONTACT_ACTOR_MANIFEST.textureKey)sprite.setFrame(frame);
    if(sprite.texture.key===HIDZU_CONTACT_ACTOR_MANIFEST.textureKey){
      const frameIndex=(sprite===this.lira?0:8)+col;
      const bounds=this.contactFrames[frameIndex];
      sprite.setFrame(frameIndex).setOrigin(bounds.originX,1).setScale(HIDZU_CONTACT_ACTOR_MANIFEST.humanHeight/bounds.height);
    }
    this.shadows[index]?.setPosition(ground.x,feetY-1).setDepth(depth-.1);
  }
  private present(moving:boolean):void{
    const currentRun=this.runtime.getRun();
    const ending=currentRun?level0EndingOf(currentRun):null;
    this.presentEndingCamera(ending);
    this.pose(this.hero,this.model.position,this.model.facing,0,moving,0);
    const guard=episodeGuardPose(this.model);
    this.pose(this.patrol,guard.position,guard.facing,8,this.patrolMoving,1);
    this.pose(this.fixedGuard,EPISODE_SECURITY,{x:0,y:-1},8,false,2);
    this.pose(this.civilian,EPISODE_CONTACT,{x:-1,y:-1},16,false,3);
    this.transit.forEach((actor,i)=>this.pose(actor,EPISODE_TRANSIT[i],i?{x:-1,y:-1}:{x:1,y:0},16,false,4+i));
    this.lira.setVisible(Boolean(this.model.operation));
    if(this.model.operation)this.pose(this.lira,OPERATION_ANCHORS.lira,{x:1,y:-1},16,false,6);
    const p=this.project(this.model.position);this.ring.setPosition(p.x,this.hero.y).setDepth(this.hero.depth-.05);
    this.orb.setPosition(p.x+15,p.y-this.manifest.humanHeightPx*.75-GEORGE_ORB_FLOAT_PX*this.orbFloat.v*this.dpr/this.cameras.main.zoom).setVisible(this.runtime.isGeorgePresentationVisible());
    const near=(point:WorldPoint,range:number)=>Math.hypot(point.x-this.model.position.x,point.y-this.model.position.y)<range;
    const uk=this.runtime.getLocale()==='uk';let label='';
    if(!this.model.operation){
    if(near(EPISODE_CONTACT,2.4))label=uk?'E · Запитати про обхід':'E · Ask about the service route';
    else if(near(EPISODE_GATE,2.4))label=uk?'E · Поговорити з охороною':'E · Speak to security';
    else if(near(EPISODE_CACHE,1.4)&&this.model.phase!=='return')label=uk?'E · Відкрити шафу':'E · Open service locker';
    else if(this.model.phase==='return'&&near(EPISODE_EXIT,1.8))label=uk?'E · Повернути вантаж':'E · Return the case';
    }
    if(this.model.suspicion>0&&this.model.phase!=='captured')label=(this.model.security?.mode==='investigate' && !this.model.progress?.directlyObserved ? (uk?'Перевіряє останнє місце · ':'Checking last sighting · ') : (uk?'Увага охорони: ':'Guard attention: '))+Math.ceil(this.model.suspicion)+'%';
    if(this.model.phase==='captured')label=uk?'E · Повторити':'E · Retry encounter';
    const progress=episodeProgress(this.model);
    if(progress.extractionSeconds!==null)label=(uk?'Засувка: ':'Latch: ')+Math.ceil(EPISODE_EXTRACTION_SECONDS-progress.extractionSeconds)+(uk?' с · E — скасувати':'s · E — cancel')+(this.model.suspicion>0?` · ${Math.ceil(this.model.suspicion)}%`:'');
    if(this.model.phase==='complete')label=uk?'E · Підсумок':'E · Review outcome';
    if(this.model.operation){
      const anchor=Object.entries(OPERATION_ANCHORS).filter(([id,point])=>operationNear(this.model.position,point,operationInteractionRadius(id))).sort((a,b)=>Phaser.Math.Distance.Between(this.model.position.x,this.model.position.y,a[1].x,a[1].y)-Phaser.Math.Distance.Between(this.model.position.x,this.model.position.y,b[1].x,b[1].y))[0]?.[0];
      // Contacts: "E · Talk" when the name label stands beside the prompt (V3); an unknown contact keeps the name.
      const contact=anchor==='lira'||anchor==='naila'||anchor==='brant';
      const named=contact&&operationKnownMarkers(this.runtime.getRun()!,uk).some(marker=>marker.id===anchor);
      if(anchor)label=`E · ${contact?(named?(uk?'Говорити':'Talk'):anchor==='lira'?(uk?'Ліра':'Lira'):anchor==='naila'?(uk?'Найла':'Naila'):(uk?'Бан':'Ban')):anchor==='safehouse'?(uk?'Сховок / термінал':'Safehouse / terminal'):anchor==='cache'?(uk?'Аптечки / накладна':'Medkits / manifest'):anchor==='camera'?(uk?'Камери логістики':'Logistics cameras'):anchor==='coffee'?(uk?'Кава з автомата':'Vending coffee'):anchor==='shrine'?(uk?'Святилище':'Street shrine'):anchor==='blend'?(uk?'Черга / злиття':'Queue / blend'):(uk?'Перевірка доставки':'Delivery verification')}`;
      else if(this.visibleLocker()&&operationNear(this.model.position,EPISODE_CACHE,1.4))label=uk?'E · Підійти до засувки':'E · Approach locker latch';
    }
    if(progress.extractionSeconds!==null)label=(uk?'Засувка: ':'Latch: ')+Math.ceil(EPISODE_EXTRACTION_SECONDS-progress.extractionSeconds)+(uk?' с · E — скасувати':'s · E — cancel');
    if(this.model.operation?.cameraStartingSeconds!=null)label=(uk?'Доступ: ':'Access: ')+Math.ceil(3-this.model.operation.cameraStartingSeconds)+(uk?' с · E — скасувати':'s · E — cancel');
    if(progress.conversation)label='';
    this.prompt.setLabel(label).placeAt(p.x,p.y-this.manifest.humanHeightPx-8).setVisible(!ending&&Boolean(label));
    const blockedCue=this.model.feedback==='episode.movement_blocked'&&this.model.elapsed<this.blockedCueUntil;
    const showCue=blockedCue||['episode.intro','episode.contact','episode.gate','episode.cache','episode.captured','episode.complete','episode.seen','episode.searching','episode.recovering','episode.cover_needed','episode.hidden'].includes(this.model.feedback);
    this.cue.setMessage(showCue?(EPISODE_COPY[this.model.feedback]?.[uk?'uk':'en']??''):'');
    this.cue.setVisible(!ending&&!(this.model.operation&&this.model.phase==='captured')&&!progress.conversation&&showCue&&!this.runtime.isObservationActive()&&(blockedCue||this.model.elapsed<8||this.model.phase==='captured'||this.model.phase==='complete'||Boolean(label)));
    this.vision.clear();
    if(this.runtime.isObservationActive()||this.model.suspicion>0){
      for(const watcher of [guard,{position:EPISODE_SECURITY,facing:{x:.4,y:-Math.sqrt(.84)}},...(this.model.operation?logisticsCameraPoses(this.model.elapsed).filter(camera=>(this.model.operation!.network.discoveredCameraIds.includes(camera.id)||Boolean(this.runtime.getRun()?.contacts.naila.consulted))&&this.model.operation!.cameraUntil<=this.model.elapsed):[])]){
        const angle=Math.atan2(watcher.facing.y,watcher.facing.x),points=[this.project(watcher.position)];
        for(let a=-.98;a<=.99;a+=.08){
          const direction={x:Math.cos(angle+a),y:Math.sin(angle+a)};
          const range=6.4;
          const r=episodeSightDistance(watcher.position,direction,range);
          points.push(this.project({x:watcher.position.x+direction.x*r,y:watcher.position.y+direction.y*r}));
        }
        this.vision.fillStyle(this.model.suspicion>0?0xbe5045:0xb1bcbf,.10);this.vision.fillPoints(points,true);
        this.vision.lineStyle(1,this.model.suspicion>0?0xd27b64:0xb1bcbf,.35);this.vision.strokePoints(points,true);
      }
    }
    this.knownLabels.forEach(label=>label.setVisible(false));
    let targets:readonly string[]=[];
    if(!ending&&currentRun?.hidzuEpisode?.operation){
      const op=currentRun.hidzuEpisode.operation;
      // Keep the current known contact or guard-identified entrance legible.
      // The locker is never revealed by a district marker.
      const focusId=!op.accepted?'lira':!op.departed?'safehouse':op.medkits&&!currentRun.completion.medkitsReturned?'lira':currentRun.completion.medkitsReturned&&!currentRun.completion.transitValidated?'safehouse':!op.medkits&&op.publicAuthorized&&!isHidzuRestrictedPoint(this.model.position)?'hidzu':null;
      // The safehouse stays labelled from accepting the job until transit is validated: places have no rings now.
      const markers=operationKnownMarkers(currentRun,uk).filter(marker=>this.runtime.isObservationActive()||marker.id===focusId||(marker.id==='safehouse'&&op.accepted&&!currentRun.completion.transitValidated)||((marker.id==='lira'||marker.id==='naila'||marker.id==='brant')&&near(marker.position,3.5))||(currentRun.surveillance.level!=='clear'&&marker.id==='hide.service_recess'));
      // The current step's targets are amber with a chevron (V2b currentStep).
      targets=currentStep(currentRun,uk).targets as Level0StepTargetId[];
      // A nearby physical locker can be identified from the yard. This does not
      // disclose its contents, a hidden route or an objective through a wall.
      if(this.visibleLocker()){
        markers.push({id:'cache',label:uk?'Сервісна шафа':'Service locker',position:EPISODE_CACHE,exact:true});
      }
      for(const marker of markers){
        let label=this.knownLabels.get(marker.id);
        if(!label){label=new WorldLabel(this,'plain',this.dpr).setDepth(3500).setScale(this.dpr/this.cameras.main.zoom).setLabel(marker.label);this.knownLabels.set(marker.id,label);if(marker.id==='lira'||marker.id==='naila'||marker.id==='brant'||marker.id==='safehouse'||marker.id==='hidzu'||marker.id==='cache'||marker.id.startsWith('hide.'))label.setInteractive({useHandCursor:true}).on('pointerdown',(_pointer:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData)=>{event.stopPropagation();if(marker.id==='cache')this.approachContact('cache');else this.approachKnownPlace(marker.id);});}
        const point=this.project(marker.position);
        // Unlike a contact, the outdoor safehouse is a ground boundary, not a person.
        // Place its label beside the actual interaction point rather than a fictitious head.
        const groundMarker=marker.id==='safehouse'||marker.id==='cache'||marker.id.startsWith('hide.')||(marker.id==='hidzu'&&marker.exact);
        const height=groundMarker?16:82;
        label.setLabel(marker.label,targets.includes(marker.id)).placeAt(point.x,point.y-height).setVisible(true);
        if((marker.id==='lira'||marker.id==='naila'||marker.id==='brant')&&this.prompt.visible){
          const name=label.boxBounds(),prompt=this.prompt.boxBounds();
          if(name.left<prompt.right&&name.right>prompt.left&&name.top<prompt.bottom&&name.bottom>prompt.top)this.prompt.setX(name.right+8*this.dpr/this.cameras.main.zoom+this.prompt.displayWidth/2);
        }
      }
    }
    this.devices.clear();
    const operation=this.model.operation;
    const displayAnchors=[{x:-3.1,y:-4.2},{x:-1.4,y:11.8},OPERATION_ANCHORS.camera];
    this.civicDisplays.forEach((display,index)=>display.setVisible(Boolean(operation)&&(ending
      ?index===0&&(ending.id==='midnight'||ending.id==='success')
      :this.runtime.isObservationActive()||near(displayAnchors[index],3.5))));
    if(operation){
      const run=this.runtime.getRun()!;
      // Bilingual displays: game-language lines with a Japanese status line (GDR-UI-009).
      this.civicDisplays.forEach((display,index)=>{
        const lines=civicDisplayLines(index,run,uk);
        if(index===0){
          const status=run.completion.transitValidated?CIVIC_STATUS_COPY.cargo_route_verified
            :run.worldClock.currentMinute>=1440?CIVIC_STATUS_COPY.reconciliation_complete:null;
          if(status){
            lines[1]=status[uk?'uk':'en']+(run.completion.transitValidated?` · ${operationTime(operation.completedMinute??run.worldClock.currentMinute)}`:'');
            lines[2]=status.ja;
          }
        }
        display.setLabel(lines).placeAt(this.civicDisplayBottoms[index].x,this.civicDisplayBottoms[index].y);
      });
      // Constant-size labels can meet at overview zoom. Priority: prompt, step targets, contacts, displays, other places.
      const rank=(id:string)=>targets.includes(id)?1:id==='lira'||id==='naila'||id==='brant'?2:4;
      const labelOrder=[...this.knownLabels.entries()].filter(([,label])=>label.visible).map(([id,label])=>({label,rank:rank(id)}));
      const stack=[{label:this.prompt,rank:0},...labelOrder,...this.civicDisplays.filter(display=>display.visible).map(label=>({label,rank:3}))].filter(entry=>entry.label.visible).sort((a,b)=>a.rank-b.rank).map(entry=>entry.label);
      const unit=this.dpr/this.cameras.main.zoom;
      resolveLabelOverlaps(stack,2*unit,this.cameras.main.worldView.y+(this.runtime.isObservationActive()?250:130)*unit);
      const terminal=this.project(OPERATION_ANCHORS.camera);
      this.devices.fillStyle(0x26343c,.95).fillRoundedRect(terminal.x-5,terminal.y-35,10,31,2);
      this.devices.lineStyle(1,0x8caaad,.6).strokeRoundedRect(terminal.x-5,terminal.y-35,10,31,2);
      this.devices.fillStyle(operation.cameraUntil>this.model.elapsed?0x71b0bc:0xc2c8bb,.8).fillRect(terminal.x-3,terminal.y-30,6,9);
      const color=this.model.suspicion>65?0xc95852:this.model.suspicion>0?0xd4aa65:0xb6c7c7;
      for(const camera of LOGISTICS_CAMERAS){
        const p=this.project(camera.position),active=operation.cameraUntil<=this.model.elapsed;
        this.devices.fillStyle(0x27373e,1).fillRoundedRect(p.x-7,p.y-65,14,7,2);
        this.devices.fillStyle(active?color:0x5594a1,.9).fillCircle(p.x+5,p.y-61,2);
        this.devices.fillStyle(active?color:0x5594a1,.06).fillEllipse(p.x,p.y,22,5);
      }
      if(this.eveningConditions().needleActive){
        const needle=this.project(operation.network.needlePosition);
        const active=operation.network.needleMode==='verify'||this.model.suspicion>65;
        this.devices.fillStyle(0x03080a,.25).fillEllipse(needle.x,needle.y,23,6);
        this.devices.fillStyle(0x202831,1).fillEllipse(needle.x,needle.y-43,28,12);
        this.devices.lineStyle(2,0x748087,.9).strokeEllipse(needle.x,needle.y-43,30,14);
        this.devices.fillStyle(active?0xc95852:0xd5b477,.95).fillCircle(needle.x,needle.y-43,3);
      }
    }
    // Alpha comes from the actual registered source silhouette, not a broad facade rectangle.
    const sources=episodeOccludingSources(this.model.position);
    for(const layer of this.architecture){
      if(layer.getData('id')==='barrier'){layer.setVisible(!this.model.operation?.publicAuthorized&&!episodeGateOccupied(this.model.position));}
      const covered=this.occludes(layer,this.model.position,80,sources);
      layer.setAlpha(covered?.28:1);
    }
  }

  private publish():void{this.lastFeedback=this.model.feedback;this.runtime.onEpisodeCheckpoint(this.model);}
  private startAudio():void{
    primeLevel0AudioCues();
    if(!this.audio){this.audio=new AudioContext();}
    if(this.audio.state==='suspended')void this.audio.resume();
  }
  private eveningConditions(){
    const run=this.runtime.getRun();
    return {
      needleActive:Boolean(run&&level0Available('needle.active',run.worldClock.currentMinute)),
      serviceGapOpen:Boolean(run&&level0Available('route.service_gap',run.worldClock.currentMinute)&&level0ContactPassed(run,'naila')),
    };
  }
  private updateNeedleAudio():void{
    const network=this.model.operation?.network;
    if(!this.audio||!network)return;
    if(!this.needleHum){
      const tone=this.audio.createOscillator(),gain=this.audio.createGain(),pan=this.audio.createStereoPanner();
      tone.type='triangle';gain.gain.value=0;tone.connect(gain);gain.connect(pan);pan.connect(this.audio.destination);tone.start();this.needleHum={tone,gain,pan};
    }
    const now=this.audio.currentTime,d=Math.hypot(network.needlePosition.x-this.model.position.x,network.needlePosition.y-this.model.position.y);
    const level=this.runtime.isMovementPaused()||!this.eveningConditions().needleActive?0:.006*Math.max(0,1-d/9);
    this.needleHum.gain.gain.setTargetAtTime(level,now,.15);
    this.needleHum.tone.frequency.setTargetAtTime(network.needleMode==='verify'?220:network.needleMode==='dispatch'?165:110,now,.12);
    this.needleHum.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,(network.needlePosition.x-this.model.position.x)/8)),now,.15);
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
