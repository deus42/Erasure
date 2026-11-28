import { AUGUST_DISPLAYS, AUGUST_PLATE, AUGUST_POST, fromPlate, toPlate } from '../episode/augustGeometry';
import { contactShadow, createAugustDevices, createAugustOccluders, preloadAugustProps } from './augustScenery';
import { actorLightTint, createAugustAtmosphere } from './augustAtmosphere';
import { level0Available, level0ContactPassed } from '../episode/eveningTimetable';
import { operationKnownMarkers, operationTime } from '../episode/hidzuKnowledge';
import { level0EndingOf, type Level0Ending } from '../episode/endings';
import { currentStep, type Level0StepTargetId } from '../episode/currentStep';
import { resolveLabelOverlaps, WorldCue, WorldLabel, WORLD_LABEL_COLOR } from './worldLabels';
import { civicDisplayLines, CIVIC_STATUS_COPY } from './civicDisplayCopy';
import { ObservationWiring } from './observationWiring';
import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import { ensureGeorgeOrbTexture, georgeOrbScale, GEORGE_ORB_FLOAT_MS, GEORGE_ORB_FLOAT_PX } from './georgeOrbTexture';
import { LOGISTICS_CAMERAS, logisticsCameraPoses, isHidzuRestrictedPoint } from '../episode/hidzuNetwork';
import { Level0ThresholdAmbience } from '../audio/thresholdAmbience';
import { streetStageAt } from '../city/streetMoments';
import { playLevel0Sample, primeLevel0AudioCues } from '../../feedback/audioCues';
import { createHidzuOperation, OPERATION_CHOICE, OPERATION_ANCHORS, operationNear, operationInteractionRadius, type OperationAnchor } from '../episode/hidzuOperation';
import Phaser from 'phaser';
import type { WorldPoint } from '../layout/types';
import { reachedStreetDeparture } from '../runtime/safehouse';
import type { Level0RunState } from '../runtime/types';
import {
  stepHidzuEpisode, episodeGuardPose, episodeSightDistance, episodeWalkable, guardSeesPlayer,
  EPISODE_CONTACT, EPISODE_CACHE, EPISODE_SECURITY, EPISODE_TRANSIT, EPISODE_COPY,
  type HidzuEpisodeState, LATCH_SECONDS, terminalAccessSeconds,
} from '../episode/hidzuEpisode';
import { HIDZU_CONTACT_ACTOR_MANIFEST, HIDZU_EPISODE_ACTOR_MANIFEST } from '../../../content/characters/spriteManifest';

interface ContactFrame {x:number;y:number;width:number;height:number;originX:number}
const FOOT={x:.5,y:237/256};
const MAX_ZOOM_OVER_FIT = 1.25;
const DEFAULT_ZOOM_OVER_FIT = 1.12;
// Share of the view height between the hero's feet and the screen centre (feet sit about 59% down).
const HERO_FRAMING_BIAS = 0.09;
// World units within which a place, person or civic display is named without Observation.
const LABEL_NEAR_RADIUS = 2.6;
const DISPLAY_NEAR_RADIUS = 2.2;
const FIRST_TAG_CUE_MS = 7000;
const REGISTRY_COPY = {
  hero: 'registry.hero', brant: 'registry.brant', lira: 'registry.lira', naila: 'registry.naila',
  patrol: 'registry.security', gate: 'registry.security', commuter: 'registry.commuter',
} as const satisfies Record<string, Level0DialogueLineId>;
type RegistryActor = keyof typeof REGISTRY_COPY;
export interface HidzuSceneRuntime {
  getRun(): Level0RunState | null;
  getLocale(): 'en' | 'uk';
  onSceneReady(ready: boolean): void;
  onSceneFailure(message: string): void;
  isMovementPaused(): boolean;
  isObservationActive(): boolean;
  isGeorgePresentationVisible(): boolean;
  onObservationToggle(): void;
  onEpisodeCheckpoint(episode:HidzuEpisodeState):void;
  onOperationInteraction(anchor?:OperationAnchor):void;
}

/** August street plate with registered live actors and simulation. */
export class HidzuEpisodeScene extends Phaser.Scene {
  private runtime:HidzuSceneRuntime;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private model=createHidzuOperation();
  private readonly manifest = AUGUST_PLATE;
  private contactFrames:ContactFrame[]=[];
  private hero!:Phaser.GameObjects.Sprite;
  private heroRim!: Phaser.GameObjects.Sprite;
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
  private cones: SightCone[] = [];
  // Block 1, V3: labels, prompt, cue and displays keep their CSS size at any zoom (dpr / camera.zoom).
  private dpr=1;
  private knownLabels=new Map<string,WorldLabel>();
  private civicDisplays:WorldLabel[]=[];
  private registryTags = new Map<RegistryActor, WorldLabel>();
  private wiring!: ObservationWiring;
  private firstTagCueUntil = 0;
  private devices!: ReturnType<typeof createAugustDevices>;
  private atmosphere!: ReturnType<typeof createAugustAtmosphere>;
  private ambience!: Level0ThresholdAmbience;
  private shadows: Phaser.GameObjects.Image[] = [];
  private architecture: ReturnType<typeof createAugustOccluders> = [];
  private controls!:Record<string,Phaser.Input.Keyboard.Key>;
  private destination:WorldPoint|null=null;
  private destinationStopRadius=.2;
  private checkpointMs=0;
  private departureRequested = false;
  private fitZoom=1;
  private viewportInitialized=false;
  private endingId:Level0Ending['id']|null=null;
  private endingCameraReturn:WorldPoint|null=null;
  private endingCameraTarget:WorldPoint|null=null;
  private lastFeedback='';
  private lastFootstep=0;
  private blockedCueUntil=0;
  private stepIndex = 0;
  private drag:WorldPoint|null=null;
  private interaction=()=>{
    if(this.runtime.isMovementPaused())return;
    this.syncOperationModel();
    if(this.model.operation){
      if(this.visibleLocker()&&operationNear(this.model.position,EPISODE_CACHE,1.4)&&!operationNear(this.model.position,EPISODE_CACHE,operationInteractionRadius('cache'))&&this.model.progress.extractionSeconds===null){this.approachContact('cache');return;}
      this.publish();this.runtime.onOperationInteraction();this.model=this.runtime.getRun()!.hidzuEpisode!;this.destination=null;return;
    }
  };
  constructor(runtime:HidzuSceneRuntime){super('HidzuEpisodeScene');this.runtime=runtime;}
  preload():void{
    const density = window.devicePixelRatio >= 1.5 ? '2x' : '1x';
    this.load.image('episode:world', '/environment/august/' + density + '/world.png');
    preloadAugustProps(this);
    const actors=HIDZU_EPISODE_ACTOR_MANIFEST;
    this.load.spritesheet(actors.textureKey,actors.path,{frameWidth:actors.frameWidth,frameHeight:actors.frameHeight});
    this.load.image(HIDZU_CONTACT_ACTOR_MANIFEST.textureKey,HIDZU_CONTACT_ACTOR_MANIFEST.path);
    this.load.json('episode:contact-frames',HIDZU_CONTACT_ACTOR_MANIFEST.metadata);
    this.load.on('loaderror',()=>this.runtime.onSceneFailure('The HIDZU episode assets could not load. Reload to retry.'));
  }
  create():void{
    if (!this.textures.exists('episode:world')) return;
    this.model = this.runtime.getRun()?.hidzuEpisode ?? createHidzuOperation();
    const source = this.textures.get('episode:world').getSourceImage() as HTMLImageElement;
    const density = source.width / this.manifest.width;
    this.add.image(0, 0, 'episode:world').setOrigin(0).setScale(1 / density).setDepth(-10000);
    this.architecture = createAugustOccluders(this, source, density);
    this.devices = createAugustDevices(this);
    this.atmosphere = createAugustAtmosphere(this, this.reducedMotion);
    this.dpr=1/this.scale.zoom;
    this.cones = [false, false, ...LOGISTICS_CAMERAS.map(() => true)].map(camera => new SightCone(this, camera));
    primeLevel0AudioCues();
    this.ambience = new Level0ThresholdAmbience();
    this.wiring = new ObservationWiring(this, this.dpr);
    for (const id of Object.keys(REGISTRY_COPY) as RegistryActor[]) {
      const tone = id === 'hero' ? 'empty' : id === 'lira' ? 'revoked' : 'valid';
      const tag = new WorldLabel(this, 'registry', this.dpr, tone).setDepth(3500).setVisible(false);
      if (id === 'commuter') tag.setAlpha(0.60);
      if (id === 'lira' || id === 'brant' || id === 'naila') {
        // The tag starts empty. Its first layout resizes this hit area to the actual text.
        tag.setInteractive({ hitArea: new Phaser.Geom.Rectangle(), hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          useHandCursor: true }).on('pointerdown',
          (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
            event.stopPropagation();
            this.approachContact(id);
          });
      }
      this.registryTags.set(id, tag);
    }
    this.civicDisplays = AUGUST_DISPLAYS.map(() =>
      new WorldLabel(this, 'display', this.dpr).setDepth(2801).setVisible(false));
    this.contactFrames=this.cache.json.get('episode:contact-frames').frames as ContactFrame[];
    this.contactFrames.forEach((frame,index)=>this.textures.get(HIDZU_CONTACT_ACTOR_MANIFEST.textureKey).add(index,0,frame.x,frame.y,frame.width,frame.height));
    this.hero=this.actor(2,1);this.patrol=this.actor(8,.96);this.fixedGuard=this.actor(8,.96);this.civilian=this.actor(16,.94);
    this.heroRim = this.actor(2, 1).setTintFill(0xdce7f2).setAlpha(.29);
    this.transit=[this.actor(17,.92),this.actor(16,.92)];
    this.lira=this.actor(16,.94).setTexture(HIDZU_CONTACT_ACTOR_MANIFEST.textureKey,0);
    this.transit[1].setTexture(HIDZU_CONTACT_ACTOR_MANIFEST.textureKey,8);
    for(const [actor,id] of [[this.lira,'lira'],[this.transit[1],'naila'],[this.civilian,'brant'],[this.fixedGuard,'gate']] as const){
      actor.setInteractive({pixelPerfect:true,alphaTolerance:1,useHandCursor:true}).on('pointerdown',
        (_pointer:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData) => {
          // Once admitted, the officer's silhouette overlaps walkable apron.
          // A ground click there must not lead an authorized delivery back out.
          if (id === 'gate' && this.runtime.getRun()?.hidzuEpisode?.operation.publicAuthorized &&
            !operationNear(this.model.position, OPERATION_ANCHORS.gate, operationInteractionRadius('gate'))) return;
          event.stopPropagation();
          this.approachContact(id);
        });
    }
    for(let i=0;i<7;i++)this.shadows.push(contactShadow(this));
    this.shadows[0].setDisplaySize(32, 11);
    // The hero keeps a quiet 1-pixel ring; places have no rings (GDR-UI-009).
    this.ring=this.add.ellipse(0,0,17,7).setStrokeStyle(1,WORLD_LABEL_COLOR.heroRing,WORLD_LABEL_COLOR.heroRingAlpha);
    this.orb=this.add.image(0,0,ensureGeorgeOrbTexture(this)).setDepth(3000);
    if(!this.reducedMotion)this.tweens.add({targets:this.orbFloat,v:1,duration:GEORGE_ORB_FLOAT_MS/2,ease:'Sine.easeInOut',yoyo:true,repeat:-1});
    this.prompt=new WorldLabel(this,'prompt',this.dpr).setDepth(4000).setVisible(false);
    this.cue=new WorldCue(this,this.dpr).setScrollFactor(0,0,true).setDepth(5000).setVisible(false);
    this.controls=this.input.keyboard!.addKeys('W,A,S,D,E,O,UP,LEFT,DOWN,RIGHT') as Record<string,Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.on('keydown-E',(event:KeyboardEvent)=>{if(!event.repeat)this.interaction();});
    this.input.keyboard!.on('keydown-O',(event:KeyboardEvent)=>{if(!event.repeat){this.syncOperationModel();if(!this.model.progress?.conversation)this.runtime.onObservationToggle();}});
    this.input.keyboard!.addCapture(['W','A','S','D','E','O','UP','LEFT','DOWN','RIGHT']);
    this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
      if(this.endingId)return;
      if(this.runtime.isObservationActive()){this.drag={x:pointer.x,y:pointer.y};return;}
      if(this.runtime.isMovementPaused())return;
      this.syncOperationModel();
      if(this.model.phase==='captured'||this.model.phase==='complete')return;
      const hit=pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      const p=this.unproject(hit);
      if(episodeWalkable(p,.22,this.model.operation?.publicAuthorized,this.eveningConditions().serviceGapOpen)){this.destination=p;this.destinationStopRadius=.2;}
      else this.blockedMovement();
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
      this.cameras.main.setZoom(Phaser.Math.Clamp(this.cameras.main.zoom*(dy>0?.92:1.08),this.fitZoom,this.fitZoom*MAX_ZOOM_OVER_FIT));
      this.applyUiScale();
    });
    this.scale.on('resize',this.resize,this);this.resize();
    const release = () => {
      this.events.off('shutdown', release);
      this.events.off('destroy', release);
      this.scale.off('resize', this.resize, this);
      this.ambience.dispose();
    };
    // Returning to the React menu destroys the game directly, without a Phaser shutdown.
    this.events.once('shutdown', () => this.architecture.forEach(layer => layer.dispose()));
    this.events.once('shutdown', release);
    this.events.once('destroy', release);
    this.runtime.onSceneReady(true);this.publish();this.present(false);
  }
  private approachContact(id:OperationAnchor):void{
    if(this.runtime.isMovementPaused())return;
    const latest=this.runtime.getRun()?.hidzuEpisode;
    if(!latest?.operation||latest.phase==='captured'||latest.phase==='complete')return;
    this.syncOperationModel(latest);
    const target=OPERATION_ANCHORS[id];
    if(!operationNear(this.model.position,target,operationInteractionRadius(id))){
      this.destination={...target};this.destinationStopRadius=id==='cache'?.2:.9;return;
    }
    this.destination=null;this.publish();this.runtime.onOperationInteraction(id);
    this.model=this.runtime.getRun()!.hidzuEpisode!;
  }
  private actor(row:number,relativeHeight:number):Phaser.GameObjects.Sprite{
    return this.add.sprite(0,0,HIDZU_EPISODE_ACTOR_MANIFEST.textureKey,row).setOrigin(FOOT.x,FOOT.y).setScale(this.manifest.humanHeightPx * relativeHeight / (row === 16 ? 204 : 205));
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
    this.destination={...marker.position};this.destinationStopRadius=.2;
  }
  private blockedMovement():void{
    this.destination=null;
    this.model={...this.model,feedback:'episode.movement_blocked'};
    this.blockedCueUntil=this.model.elapsed+3;
    this.publish();
  }
  private project(p:WorldPoint):WorldPoint{
    return toPlate(p);
  }
  private unproject(p:WorldPoint):WorldPoint{
    return fromPlate(p.x, p.y);
  }
  private resize(): void {
    const camera = this.cameras.main;
    const { width, height } = this.scale;
    // The light HUD floats in the corners, so the street fills the whole screen.
    const relativeZoom = this.viewportInitialized ? camera.zoom / this.fitZoom : DEFAULT_ZOOM_OVER_FIT;
    camera.setViewport(0, 0, width, height);
    camera.setBounds(0, 0, this.manifest.width, this.manifest.height);
    this.fitZoom = Math.max(width / this.manifest.width, height / this.manifest.height);
    camera.setZoom(this.fitZoom * Phaser.Math.Clamp(relativeZoom, 1, MAX_ZOOM_OVER_FIT));
    this.followHero();
    this.viewportInitialized = true;
    this.applyUiScale();
    if (this.endingCameraTarget) this.moveEndingCamera(this.endingCameraTarget, true);
  }
  private followHero(): void {
    const camera = this.cameras.main;
    const foot = this.project(this.model.position);
    // Hold the hero a little below centre: headroom for the high HIDZU sign, clear of the bottom capsules.
    camera.centerOn(foot.x, foot.y - camera.height / camera.zoom * HERO_FRAMING_BIAS);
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
    if(ending.id==='midnight'||ending.id==='success')target=AUGUST_DISPLAYS[0].bottom;
    else if(ending.id==='capture'){
      const episode=this.runtime.getRun()?.hidzuEpisode??this.model;
      target=this.project(episodeGuardPose(episode).position);
      target={x:target.x,y:target.y-37};
    }else if(ending.id==='bittersweet'){
      target=this.project(OPERATION_ANCHORS.lira);target={x:target.x,y:target.y-36};
    }else{
      target = this.project(OPERATION_ANCHORS.blend);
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
    this.civicDisplays.forEach((display,index)=>display.setScale(s).placeAt(AUGUST_DISPLAYS[index].bottom.x,AUGUST_DISPLAYS[index].bottom.y));
    this.orb.setScale(georgeOrbScale(this.dpr,camera.zoom));
    this.ring.setStrokeStyle(s,WORLD_LABEL_COLOR.heroRing,WORLD_LABEL_COLOR.heroRingAlpha);
  }
  // A dialogue choice can commit between Phaser frames, before the next input.
  private syncOperationModel(latest = this.runtime.getRun()?.hidzuEpisode): void {
    if (!latest?.operation || latest.operation.revision === this.model.operation?.revision) return;
    const newDialogue = Boolean(latest.operation.node) && latest.operation.node !== this.model.operation?.node;
    this.playOperationSounds(this.model, latest);
    this.model = latest;
    if (newDialogue || latest.phase === 'captured' || latest.phase === 'complete') {
      this.destination = null;
      Object.values(this.controls).forEach(key => key.reset());
    }
  }
  update(time:number,delta:number):void{
    if(!this.hero)return;
    this.syncOperationModel();
    const run=this.runtime.getRun();
    // Use the same save transaction and menu notification as a manual departure.
    const streetDeparture = Boolean(run && reachedStreetDeparture(run));
    if (streetDeparture && !this.departureRequested) {
      this.departureRequested = true;
      window.dispatchEvent(new CustomEvent(OPERATION_CHOICE, { detail: 'confirm_departure' }));
      this.syncOperationModel();
    } else if (!streetDeparture) {
      this.departureRequested = false;
    }
    const conditions = this.eveningConditions();
    if (run) this.ambience.updateFrame({
      playerX: this.model.position.x, playerY: this.model.position.y,
      stage: streetStageAt(run.worldClock.currentMinute), paused: this.runtime.isMovementPaused(),
      needle: conditions.needleActive ? this.model.operation.network.needlePosition : null,
      emitters: [
        { id: 'ambience.restaurant', ...OPERATION_ANCHORS.coffee, radius: 4 },
        { id: 'ambience.workshop', ...OPERATION_ANCHORS.camera, radius: 4 },
        { id: 'ambience.apartment', ...OPERATION_ANCHORS.safehouse, radius: 3 },
      ],
    });
    if(this.runtime.isMovementPaused()){this.present(false);return;}

    const x=Number(this.controls.D.isDown||this.controls.RIGHT.isDown)-Number(this.controls.A.isDown||this.controls.LEFT.isDown);
    const y=Number(this.controls.S.isDown||this.controls.DOWN.isDown)-Number(this.controls.W.isDown||this.controls.UP.isDown);
    let input={x:(x+y)*Math.SQRT1_2,y:(x-y)*Math.SQRT1_2};
    if(x||y){this.destination=null;}
    else if(this.destination){
      input={x:this.destination.x-this.model.position.x,y:this.destination.y-this.model.position.y};
      if(Math.hypot(input.x,input.y)<this.destinationStopRadius){input={x:0,y:0};this.destination=null;}
    }
    const previous=this.model.position;
    const previousGuard=episodeGuardPose(this.model).position;
    const next = stepHidzuEpisode(this.model, input, Math.min(delta, 50) / 1000, conditions);
    this.playOperationSounds(this.model, next);
    this.model = next;
    this.patrolMoving=Math.hypot(previousGuard.x-this.model.guardPosition.x,previousGuard.y-this.model.guardPosition.y)>.001;
    const moved=Math.hypot(previous.x-this.model.position.x,previous.y-this.model.position.y)>.001;
    if(this.destination&&!moved&&Math.hypot(input.x,input.y)>.2){
      if(this.model.phase==='captured'||this.model.phase==='complete')this.destination=null;
      else this.blockedMovement();
    }
    this.followHero();
    this.present(moved);
    if (moved && time - this.lastFootstep > 410) {
      this.lastFootstep = time;
      const steps = ['footstep-wet-1', 'footstep-wet-2', 'footstep-wet-3'] as const;
      playLevel0Sample(steps[this.stepIndex++ % steps.length], .22);
    }
    this.checkpointMs+=delta;
    if(this.checkpointMs>150||this.lastFeedback!==this.model.feedback){this.publish();this.checkpointMs=0;}
  }
  private pose(sprite:Phaser.GameObjects.Sprite,p:WorldPoint,f:WorldPoint,row:number,walking:boolean,index:number):void{
    const ground = this.project(p);
    if (sprite.x !== ground.x || sprite.y !== ground.y) sprite.setTint(actorLightTint(ground));
    sprite.setPosition(ground.x, ground.y).setDepth(ground.y);
    const d={x:this.project(f).x-this.manifest.origin.x,y:this.project(f).y-this.manifest.origin.y};
    const col=d.y>=0?(d.x<0?0:1):(d.x<0?2:3);
    const frame=row+col+(walking&&Math.floor(this.model.elapsed*5)%2===1?4:0);if(sprite.texture.key!==HIDZU_CONTACT_ACTOR_MANIFEST.textureKey)sprite.setFrame(frame);
    if(sprite.texture.key===HIDZU_CONTACT_ACTOR_MANIFEST.textureKey){
      const frameIndex=(sprite===this.lira?0:8)+col;
      const bounds=this.contactFrames[frameIndex];
      sprite.setFrame(frameIndex).setOrigin(bounds.originX,1).setScale(this.manifest.humanHeightPx * .94 / bounds.height);
    }
    this.shadows[index]?.setPosition(ground.x,ground.y-1).setDepth(ground.y-.1);
  }

  private presentRegistry(observing: boolean, uk: boolean, ended: boolean): void {
    const { elapsed, position, operation, progress } = this.model;
    const cameras = operation.cameraUntil > elapsed ? [] : logisticsCameraPoses(elapsed);
    const positions: Record<RegistryActor, WorldPoint> = {
      hero: position, brant: EPISODE_CONTACT, lira: OPERATION_ANCHORS.lira,
      naila: EPISODE_TRANSIT[1], commuter: EPISODE_TRANSIT[0],
      patrol: this.model.guardPosition, gate: EPISODE_SECURITY,
    };
    const unit = this.dpr / this.cameras.main.zoom;
    for (const [id, tag] of this.registryTags) {
      const ground = positions[id];
      const visible = !ended && (observing || (id !== 'commuter' &&
        (id === 'hero' || operationNear(position, ground, 4.0)) &&
        cameras.some(camera => guardSeesPlayer(ground, camera.position, camera.facing))));
      tag.setVisible(visible);
      if (!visible) continue;
      const foot = this.project(ground);
      const borrowed = id === 'hero' && observing && operation.borrowedNameState === 'signed_in';
      tag.setScale(unit).setLabel(dialogueLine(REGISTRY_COPY[id], uk))
        .setSuffix(borrowed ? dialogueLine('registry.borrowed', uk) : '')
        .placeAt(foot.x, foot.y - this.manifest.humanHeightPx - 3 * unit);
    }
    if (!operation.untaggedCueShown && !progress.conversation && this.registryTags.get('hero')!.visible &&
      (observing || !this.runtime.isMovementPaused())) {
      this.model = { ...this.model, operation: { ...operation, untaggedCueShown: true } };
      this.firstTagCueUntil = this.time.now + FIRST_TAG_CUE_MS;
      this.publish();
    }
  }
  private present(moving:boolean):void{
    const currentRun=this.runtime.getRun();
    const ending=currentRun?level0EndingOf(currentRun):null;
    this.presentEndingCamera(ending);
    this.pose(this.hero,this.model.position,this.model.facing,0,moving,0);
    const rimOffset = this.dpr / this.cameras.main.zoom;
    this.heroRim.setFrame(this.hero.frame.name).setPosition(this.hero.x - .75 * rimOffset, this.hero.y - .65 * rimOffset)
      .setDepth(this.hero.depth - .025);
    const guard=episodeGuardPose(this.model);
    this.pose(this.patrol,guard.position,guard.facing,8,this.patrolMoving,1);
    this.pose(this.fixedGuard,EPISODE_SECURITY,AUGUST_POST.publicFacing,8,false,2);
    this.pose(this.civilian,EPISODE_CONTACT,{x:-1,y:-1},16,false,3);
    this.transit.forEach((actor,i)=>this.pose(actor,EPISODE_TRANSIT[i],i?{x:-1,y:-1}:{x:1,y:0},16,false,4+i));
    this.lira.setVisible(Boolean(this.model.operation));
    if(this.model.operation)this.pose(this.lira,OPERATION_ANCHORS.lira,{x:1,y:-1},16,false,6);
    const p=this.project(this.model.position);this.ring.setPosition(p.x,this.hero.y).setDepth(this.hero.depth-.05);
    this.orb.setPosition(p.x+15,p.y-this.manifest.humanHeightPx*.75-GEORGE_ORB_FLOAT_PX*this.orbFloat.v*this.dpr/this.cameras.main.zoom).setVisible(this.runtime.isGeorgePresentationVisible());
    const uk=this.runtime.getLocale()==='uk';let label='';
    const observing = this.runtime.isObservationActive() && !ending;
    this.presentRegistry(observing, uk, Boolean(ending));
    if(this.model.suspicion>0&&this.model.phase!=='captured')label=(this.model.security?.mode==='investigate' && !this.model.progress?.directlyObserved ? (uk?'Перевіряє останнє місце · ':'Checking last sighting · ') : (uk?'Увага охорони: ':'Guard attention: '))+Math.ceil(this.model.suspicion)+'%';
    if(this.model.phase==='captured')label=uk?'E · Повторити':'E · Retry encounter';
    const progress=this.model.progress;
    if(this.model.phase==='complete')label=uk?'E · Підсумок':'E · Review outcome';
    let promptSide = 0;
    if(this.model.operation){
      const anchor=Object.entries(OPERATION_ANCHORS).filter(([id,point])=>operationNear(this.model.position,point,operationInteractionRadius(id))).sort((a,b)=>Phaser.Math.Distance.Between(this.model.position.x,this.model.position.y,a[1].x,a[1].y)-Phaser.Math.Distance.Between(this.model.position.x,this.model.position.y,b[1].x,b[1].y))[0]?.[0];
      if (anchor === 'gate') promptSide = 1;
      if (anchor === 'camera' || anchor === 'cache') promptSide = -1;
      // Contacts: "E · Talk" when the name label stands beside the prompt (V3); an unknown contact keeps the name.
      const contact=anchor==='lira'||anchor==='naila'||anchor==='brant';
      const named=contact&&(this.registryTags.get(anchor)?.visible || operationKnownMarkers(this.runtime.getRun()!,uk).some(marker=>marker.id===anchor));
      if(anchor)label=`E · ${contact?(named?(uk?'Говорити':'Talk'):anchor==='lira'?(uk?'Ліра':'Lira'):anchor==='naila'?(uk?'Найла':'Naila'):(uk?'Бан':'Ban')):anchor==='safehouse'?(uk?'Сховок / термінал':'Safehouse / terminal'):anchor==='cache'?(uk?'Аптечки / накладна':'Medkits / manifest'):anchor==='camera'?(uk?'Камери логістики':'Logistics cameras'):anchor==='coffee'?(uk?'Кава з автомата':'Vending coffee'):anchor==='shrine'?(uk?'Святилище':'Street shrine'):anchor==='blend'?(uk?'Черга / злиття':'Queue / blend'):(uk?'Перевірка доставки':'Delivery verification')}`;
      else if(this.visibleLocker()&&operationNear(this.model.position,EPISODE_CACHE,1.4))label=uk?'E · Підійти до засувки':'E · Approach locker latch';
    }
    if(progress.extractionSeconds!==null)label=(uk?'Засувка: ':'Latch: ')+Math.ceil(progress.latchDuration-progress.extractionSeconds)+(uk?' с · E — скасувати':'s · E — cancel');
    const access = this.model.operation.terminalAccess;
    if (access) {
      const remaining = Math.ceil(terminalAccessSeconds(access.action, access.withClue) - access.seconds);
      const action = access.action === 'wipe' ? (uk ? 'Стирання' : 'Wiping') : (uk ? 'Доступ' : 'Access');
      label = action + ': ' + remaining + (uk ? ' с · E — скасувати' : 's · E — cancel');
    }
    if(progress.conversation)label='';
    this.prompt.setLabel(label).placeAt(p.x,p.y-this.manifest.humanHeightPx-8).setVisible(!ending&&Boolean(label));
    if (promptSide && this.prompt.visible) {
      this.prompt.x += promptSide * (this.prompt.boxBounds().width / 2 + 12);
    }
    if (progress.extractionSeconds !== null && progress.latchDuration === LATCH_SECONDS.on_edge && !this.reducedMotion) {
      this.prompt.x += Math.sin(progress.extractionSeconds * 24) * this.dpr / this.cameras.main.zoom;
    }
    const blockedCue=this.model.feedback==='episode.movement_blocked'&&this.model.elapsed<this.blockedCueUntil;
    const showCue=blockedCue||['episode.cache','episode.seen','episode.searching','episode.recovering','episode.cover_needed','episode.hidden'].includes(this.model.feedback);
    // The trace line reaches the player through George's HUD toast and the identity badge;
    // the street cue does not repeat it.
    const traceLine = this.model.feedback === 'operation.trace';
    if (this.time.now < this.firstTagCueUntil && !observing && !ending && !progress.conversation) {
      const speaker = uk ? 'Джордж' : 'George';
      this.cue.setMessage(speaker + ': ' + dialogueLine('registry.firstTag', uk)).setVisible(true);
    } else {
      this.cue.setMessage(showCue && !traceLine ? (EPISODE_COPY[this.model.feedback]?.[uk?'uk':'en']??'') : '');
      this.cue.setVisible(!ending && !progress.conversation && showCue && !traceLine && !observing &&
        (blockedCue || this.model.elapsed < 8 || this.model.phase === 'complete' || Boolean(label)) &&
        this.model.phase !== 'captured');
    }
    const operation = this.model.operation;
    const showVision = observing || this.model.suspicion > 0;
    const alert = this.model.suspicion > 0;
    this.cones[0].draw(guard.position, guard.facing, showVision, alert);
    this.cones[1].draw(EPISODE_SECURITY, AUGUST_POST.publicFacing, showVision, alert);
    logisticsCameraPoses(this.model.elapsed).forEach((camera, i) => {
      const known = operation.network.discoveredCameraIds.includes(camera.id) || currentRun?.contacts.naila.consulted;
      this.cones[2 + i].draw(camera.position, camera.facing,
        Boolean(showVision && known && operation.cameraUntil <= this.model.elapsed), alert);
    });
    this.knownLabels.forEach(label=>label.setVisible(false));
    let targets:readonly string[]=[];
    if(!ending&&currentRun?.hidzuEpisode?.operation){
      const op=currentRun.hidzuEpisode.operation;
      // Keep the current known contact or guard-identified entrance legible.
      // The locker is never revealed by a district marker.
      const focusId=!op.accepted?'lira':!op.departed?'safehouse':op.medkits&&!currentRun.completion.medkitsReturned?'lira':currentRun.completion.medkitsReturned&&!currentRun.completion.transitValidated?'safehouse':!op.medkits&&op.publicAuthorized&&!isHidzuRestrictedPoint(this.model.position)?'hidzu':null;
      // Light HUD: places and people are named up close or in Observation; a distant step target is its chevron alone.
      const nearLabel=(marker:{id:string;position:WorldPoint})=>(marker.id==='lira'||marker.id==='naila'||marker.id==='brant'||marker.id==='safehouse'||marker.id==='hidzu')&&operationNear(this.model.position,marker.position,LABEL_NEAR_RADIUS);
      // At the safehouse door the [E] prompt already names it, so its label steps aside.
      const namedByPrompt=(id:string)=>id==='safehouse'&&this.prompt.visible&&operationNear(this.model.position,OPERATION_ANCHORS.safehouse,operationInteractionRadius('safehouse'));
      const markers=operationKnownMarkers(currentRun,uk).filter(marker=>!namedByPrompt(marker.id)&&(observing||marker.id===focusId||nearLabel(marker)||(currentRun.surveillance.level!=='clear'&&marker.id==='hide.service_recess')));
      // The current step's targets are amber with a chevron (V2b currentStep).
      targets=currentStep(currentRun,uk).targets as Level0StepTargetId[];
      // A nearby physical locker can be identified from the yard. This does not
      // disclose its contents, a hidden route or an objective through a wall.
      if(this.visibleLocker()){
        markers.push({id:'cache',label:uk?'Сервісна шафа':'Service locker',position:EPISODE_CACHE,exact:true});
      }
      for(const marker of markers){
        if (this.registryTags.get(marker.id as RegistryActor)?.visible) continue;
        if (observing && (marker.id.startsWith('camera.') || marker.id === 'camera-terminal' || marker.id === 'cache')) continue;
        let label=this.knownLabels.get(marker.id);
        if(!label){label=new WorldLabel(this,'plain',this.dpr).setDepth(3500).setScale(this.dpr/this.cameras.main.zoom).setLabel(marker.label);this.knownLabels.set(marker.id,label);if(marker.id==='lira'||marker.id==='naila'||marker.id==='brant'||marker.id==='safehouse'||marker.id==='hidzu'||marker.id==='cache'||marker.id.startsWith('hide.'))label.setInteractive({useHandCursor:true}).on('pointerdown',(_pointer:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData)=>{event.stopPropagation();if(marker.id==='cache')this.approachContact('cache');else this.approachKnownPlace(marker.id);});}
        const point=this.project(marker.position);
        // Unlike a contact, the outdoor safehouse is a ground boundary, not a person.
        // Place its label beside the actual interaction point rather than a fictitious head.
        const groundMarker=marker.id==='safehouse'||marker.id==='cache'||marker.id.startsWith('hide.')||(marker.id==='hidzu'&&marker.exact);
        const height=groundMarker?16:this.manifest.humanHeightPx;
        const distantTarget=!observing&&marker.id===focusId&&!nearLabel(marker);
        label.setLabel(marker.label,targets.includes(marker.id),distantTarget).placeAt(point.x,point.y-height).setVisible(true);
        if((marker.id==='lira'||marker.id==='naila'||marker.id==='brant')&&this.prompt.visible){
          const name=label.boxBounds(),prompt=this.prompt.boxBounds();
          if(name.left<prompt.right&&name.right>prompt.left&&name.top<prompt.bottom&&name.bottom>prompt.top)this.prompt.setX(name.right+8*this.dpr/this.cameras.main.zoom+this.prompt.displayWidth/2);
        }
      }
    }
    const curfew = this.eveningConditions().needleActive;
    this.devices.update(this.model, curfew, this.time.now, this.reducedMotion);
    this.atmosphere.update(this.time.now, curfew);
    const unit = this.dpr / this.cameras.main.zoom;
    if (observing && currentRun) {
      this.wiring.draw({
        borrowedName: operation.borrowedNameState, looped: operation.cameraUntil > this.model.elapsed,
        knowsLocker: currentRun.contacts.naila.consulted || operation.medkits || this.visibleLocker(),
        pulse: this.reducedMotion ? 1 : 0.78 + 0.22 * Math.cos(this.time.now / 220),
        ukrainian: uk, unit, elapsed: this.model.elapsed,
      });
    } else {
      this.wiring.hide();
    }

    this.civicDisplays.forEach((display,index)=>display.setVisible(Boolean(operation)&&(ending
      ?index===0&&(ending.id==='midnight'||ending.id==='success')
      :this.runtime.isObservationActive()||operationNear(this.model.position,AUGUST_DISPLAYS[index].near,DISPLAY_NEAR_RADIUS))));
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
        const pin = AUGUST_DISPLAYS[index].bottom;
        display.setLabel(lines).setLensDisplay(observing);
        const offset = observing ? display.displayWidth / 2 + 14 * unit : 0;
        display.placeAt(pin.x + (index === 1 ? -offset : offset), pin.y - (observing ? 14 * unit : 0));
      });
      // Constant-size labels can meet at overview zoom. Priority: prompt, step targets, contacts, displays, other places.
      const rank=(id:string)=>targets.includes(id)?1:id==='lira'||id==='naila'||id==='brant'?2:4;
      const labelOrder=[...this.knownLabels.entries()].filter(([,label])=>label.visible).map(([id,label])=>({label,rank:rank(id)}));
      const stack = [
        { label: this.prompt, rank: 0 }, ...labelOrder,
        ...Array.from(this.registryTags.values(), label => ({ label, rank: 1 })),
        ...this.wiring.labels.map(label => ({ label, rank: 2 })),
        ...this.civicDisplays.map(label => ({ label, rank: 3 })),
      ].filter(entry => entry.label.visible).sort((a, b) => a.rank - b.rank).map(entry => entry.label);
      const view = this.cameras.main.worldView;
      const active = stack.filter(label => {
        const box = label.occupiedBox();
        if (box.right < view.left || box.left > view.right || box.bottom < view.top || box.top > view.bottom) {
          label.setVisible(false);
          return false;
        }
        label.x = Phaser.Math.Clamp(label.x, view.left + label.displayWidth / 2 + 4 * unit,
          view.right - label.displayWidth / 2 - 4 * unit);
        label.y = Phaser.Math.Clamp(label.y, view.top + label.displayHeight / 2 + 4 * unit,
          view.bottom - label.displayHeight / 2 - 4 * unit);
        return !observing || !this.cullBehindHud(label, view, unit);
      });
      resolveLabelOverlaps(active, 3 * unit, view.top + (observing ? 60 : 12) * unit);
      if (observing) {
        for (const label of active) this.cullBehindHud(label, view, unit);
        this.wiring.finishLeaders(this.civicDisplays, AUGUST_DISPLAYS, unit);
      }
    }
    for (const layer of this.architecture) layer.update(p, this.manifest.humanHeightPx);
  }

  private publish():void{this.lastFeedback=this.model.feedback;this.runtime.onEpisodeCheckpoint(this.model);}
  private cullBehindHud(label: WorldLabel, view: Phaser.Geom.Rectangle, worldPerCssPx: number): boolean {
    const box = label.occupiedBox();
    const hidden = box.left < view.left + 310 * worldPerCssPx && box.bottom > view.bottom - 210 * worldPerCssPx;
    if (hidden) label.setVisible(false);
    return hidden;
  }
  private eveningConditions(){
    const run=this.runtime.getRun();
    return {
      medkitsReturned: Boolean(run?.completion.medkitsReturned),
      needleActive:Boolean(run&&level0Available('needle.active',run.worldClock.currentMinute)),
      serviceGapOpen:Boolean(run&&level0Available('route.service_gap',run.worldClock.currentMinute)&&level0ContactPassed(run,'naila')),
    };
  }
  private playOperationSounds(before: HidzuEpisodeState, after: HidzuEpisodeState): void {
    const latch = after.progress.extractionSeconds;
    if (!before.operation.medkits && after.operation.medkits) {
      playLevel0Sample('latch-open', .43);
    } else if (latch !== null && Math.floor(latch) !== Math.floor(before.progress.extractionSeconds ?? -1)) {
      playLevel0Sample('latch-tick', .35);
    }
    const traced = after.operation.borrowedNameState === 'traced_to_ban' &&
      before.operation.borrowedNameState !== 'traced_to_ban';
    const cameraAlert = before.suspicion === 0 && after.suspicion > 0 &&
      after.operation.network.witnessedSource?.startsWith('camera.');
    if (traced || cameraAlert) playLevel0Sample('alert-camera', .32);
  }
}

/** Clip each ray once, then shade distance bands inside the same collision silhouette. */
class SightCone {
  private readonly ink: Phaser.GameObjects.Graphics;
  private previous = { x: NaN, y: NaN, dx: NaN, dy: NaN, alert: false };

  constructor(scene: Phaser.Scene, private readonly camera: boolean) {
    this.ink = scene.add.graphics().setDepth(-1);
  }

  draw(position: WorldPoint, facing: WorldPoint, visible: boolean, alert: boolean): void {
    this.ink.setVisible(visible);
    const prev = this.previous;
    if (!visible || (prev.x === position.x && prev.y === position.y && prev.dx === facing.x &&
        prev.dy === facing.y && prev.alert === alert)) return;
    this.previous = { x: position.x, y: position.y, dx: facing.x, dy: facing.y, alert };
    const origin = toPlate(position);
    const angle = Math.atan2(facing.y, facing.x);
    const halfAngle = Math.acos(.55);
    const range = 6.4;
    const rays = Array.from({ length: 27 }, (_, i) => {
      const a = angle + halfAngle * (i / 13 - 1);
      const direction = { x: Math.cos(a), y: Math.sin(a) };
      return { direction, hit: episodeSightDistance(position, direction, range) };
    });
    const ink = this.ink.clear();
    const fill = alert ? 0xeb6e53 : this.camera ? 0x81b9cb : 0xcfb393;
    const edge = alert ? 0xffad68 : this.camera ? 0x99c8d6 : 0xc6b6a5;
    const bands = 9;
    for (let band = bands; band > 0; band--) {
      const points = [origin, ...rays.map(({ direction, hit }) => {
        const r = Math.min(hit, range * band / bands);
        return toPlate({ x: position.x + direction.x * r, y: position.y + direction.y * r });
      })];
      ink.fillStyle(fill, alert ? .047 : .031).fillPoints(points, true);
      if (band === bands) ink.lineStyle(.65, edge, alert ? .48 : .28).strokePoints(points, true);
    }
  }
}
