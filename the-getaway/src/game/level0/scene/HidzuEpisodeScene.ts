import { WAREHOUSE_OCCLUDERS } from '../episode/warehouseGeometry';
import type { EpisodeZoneId } from '../episode/zoneRegistry';
import { WAREHOUSE_FIXTURES, createWarehouseDevices, warehouseLightTint } from './warehouseScenery';
import { AUGUST_DISPLAYS, AUGUST_PLATE, AUGUST_POST, fromPlate, toPlate } from '../episode/augustGeometry';
import { contactShadow, createAugustDevices, createAugustOccluders, PROP_SCALE, preloadAugustProps, terminalScreen } from './augustScenery';
import { actorLightTint, createAugustAtmosphere } from './augustAtmosphere';
import { level0Available, level0ContactPassed } from '../episode/eveningTimetable';
import { DEVICE_NAMES, isDeviceId, operationKnownMarkers, operationTime } from '../episode/hidzuKnowledge';
import { level0EndingOf, type Level0Ending } from '../episode/endings';
import { currentStep } from '../episode/currentStep';
import { resolveLabelOverlaps, WorldCue, WorldLabel, WORLD_LABEL_COLOR } from './worldLabels';
import { civicDisplayLines, CIVIC_STATUS_COPY } from './civicDisplayCopy';
import { SightCone } from './visionCones';
import { StreetPointer } from './streetPointer';
import { STREET_CURSOR_DEFAULT, type StreetCursorMode } from './streetCursors';
import { ObservationWiring } from './observationWiring';
import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import { ensureGeorgeOrbTexture, georgeOrbScale, GEORGE_ORB_FLOAT_MS, GEORGE_ORB_FLOAT_PX } from './georgeOrbTexture';
import { LOGISTICS_CAMERAS, zoneCameraPoses } from '../episode/hidzuNetwork';
import { Level0ThresholdAmbience } from '../audio/thresholdAmbience';
import { streetStageAt } from '../city/streetMoments';
import { playLevel0Sample, primeLevel0AudioCues } from '../../feedback/audioCues';
import { createHidzuOperation, isWarehouseDoor, nearestOperationAnchor, operationAnchorPresent, operationTier,
  OPERATION_CHOICE, OPERATION_ANCHORS, operationNear, operationInteractionRadius, type OperationAnchor } from '../episode/hidzuOperation';
import Phaser from 'phaser';
import type { WorldPoint } from '../layout/types';
import { reachedStreetDeparture } from '../runtime/safehouse';
import type { Level0RunState } from '../runtime/types';
import {
  canThrowTokenAt, toggleStreetEquipment, triggerTokenDistraction, umbrellaShieldsFromCameras,
  activeSecurity, stepHidzuEpisode, episodeActiveGuardPose, zoneWalkable, zoneCameraDisabled, guardSightRange, guardSeesPlayer,
  EPISODE_CONTACT, EPISODE_SECURITY, EPISODE_TRANSIT, EPISODE_COPY,
  type HidzuEpisodeState, LATCH_SECONDS, terminalAccessSeconds,
} from '../episode/hidzuEpisode';
import { TACTICAL_AIM_EVENT, TACTICAL_COMMAND_EVENT, type TacticalCommand } from '../episode/steering';
import { UNTAGGED_CAST_MANIFEST as CAST } from '../../../content/characters/spriteManifest';

type CastSheet = keyof typeof CAST.sheets;
enum Facing { SW, SE, NW, NE }
const WALK_ROWS = [1, 0, 2, 0] as const;
const LOOK_ANGLE = [3 * Math.PI / 4, Math.PI / 4, -3 * Math.PI / 4, -Math.PI / 4];
// Screen directions match the painted cells. Only the renderer reads these glances.
const IDLE_LOOKS = {
  lira: { anchor: OPERATION_ANCHORS.lira, rest: 5.1, action: 2.6, offset: 0, directions: [Facing.SW, Facing.SE] },
  ban: { anchor: EPISODE_CONTACT, rest: 6.4, action: 3.2, offset: 4.2, directions: [Facing.SE, Facing.NE] },
  naila: { anchor: OPERATION_ANCHORS.naila, rest: 4.7, action: 2.9, offset: 5.5, directions: [Facing.NE, Facing.SE] },
  commuter: { anchor: EPISODE_TRANSIT[0], rest: 7.2, action: 3.5, offset: 2.7, directions: [Facing.NE, Facing.NW] },
  gate: { anchor: EPISODE_SECURITY, rest: 5.8, action: 2.4, offset: 1.1, directions: [Facing.SW, Facing.SE] },
} as const;
type IdleNpc = keyof typeof IDLE_LOOKS;
type TargetMode = 'talk' | 'interact';

function frameDirection(x: number, y: number): Facing {
  if (y < 0) return x < 0 ? Facing.NW : Facing.NE;
  return x < 0 ? Facing.SW : Facing.SE;
}
const MAX_ZOOM_OVER_FIT = 1.25;
const DEFAULT_ZOOM_OVER_FIT = 1.12;
const MENU_CAFE_FOCUS = { x: 740, y: 480 };
const STREET_KEYS = 'W,A,S,D,E,O,UP,LEFT,DOWN,RIGHT';
// Share of the view height between the hero's feet and the screen centre (feet sit about 59% down).
const HERO_FRAMING_BIAS = 0.09;
// World units within which a place, person or civic display is named without Observation.
const LABEL_NEAR_RADIUS = 2.2;
const FIRST_TAG_CUE_MS = 7000;
const REGISTRY_COPY = {
  hero: 'registry.hero', brant: 'registry.brant', lira: 'registry.lira', naila: 'registry.naila',
  patrol: 'registry.security', gate: 'registry.security', commuter: 'registry.commuter',
} as const satisfies Record<string, Level0DialogueLineId>;
type RegistryActor = keyof typeof REGISTRY_COPY;
export interface HidzuSceneRuntime {
  getRun(): Level0RunState | null;
  isMenuPreview(): boolean;
  getLocale(): 'en' | 'uk';
  onSceneReady(ready: boolean): void;
  onActiveRunSynced(active: boolean): void;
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
  private model = createHidzuOperation();
  private menuPreview = true;
  private readonly manifest = AUGUST_PLATE;
  private lookAngles = new Map<IdleNpc, number>();
  private hero!:Phaser.GameObjects.Sprite;
  private umbrella!: Phaser.GameObjects.Image;
  private coverBadge!: WorldLabel;
  private investigationBadge!: WorldLabel;
  private aimingDistraction = false;
  private carriedCase!: Phaser.GameObjects.Image;
  private transitioningZone = false;
  private renderedZone?: EpisodeZoneId;
  private scenery!: Record<EpisodeZoneId, Phaser.GameObjects.Group>;
  private fixtures: { id: OperationAnchor; object: Phaser.GameObjects.Zone }[] = [];
  private warehouseDevices!: ReturnType<typeof createWarehouseDevices>;
  private warehouseArchitecture: ReturnType<typeof createAugustOccluders> = [];
  private patrol!:Phaser.GameObjects.Sprite;
  private patrolMoving=false;
  private fixedGuard!:Phaser.GameObjects.Sprite;
  private civilian!:Phaser.GameObjects.Sprite;
  private lira!:Phaser.GameObjects.Sprite;
  private transit:Phaser.GameObjects.Sprite[]=[];
  private orb!:Phaser.GameObjects.Image;
  private orbFloat={v:0};
  private orbShoulder = -20;
  private orbContacts: Phaser.GameObjects.Sprite[] = [];
  private ring!:Phaser.GameObjects.Ellipse;
  private prompt!:WorldLabel;
  private actionProgressBar!: Phaser.GameObjects.Graphics;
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
  private pendingInteractAnchor: OperationAnchor | null = null;
  private streetPointer!: StreetPointer;
  private readonly hoverTargets = new Map<Phaser.GameObjects.GameObject, { foot: WorldPoint; mode: TargetMode }>();
  private hoveredObject: Phaser.GameObjects.GameObject | null = null;
  private pointerInside = false;
  private readonly groundHover = new Phaser.Math.Vector2();
  private hoverCheckX = NaN;
  private hoverCheckY = NaN;
  private hoverAccess = -1;
  private hoverWalkable = false;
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
  private lastInteractKeyAt = -1;
  private interaction=()=>{
    if(this.transitioningZone || this.menuPreview || !this.runtime.getRun() || this.runtime.isMovementPaused())return;
    this.pendingInteractAnchor = null;
    this.syncOperationModel();
    if(this.model.operation){
      const run = this.runtime.getRun()!;
      const anchor = nearestOperationAnchor(run, this.model.position);
      if (anchor && this.model.progress.extractionSeconds === null && !this.model.operation.terminalAccess) {
        this.interactWithAnchor(anchor);
      } else {
        this.destination = null;
        this.publish();
        this.runtime.onOperationInteraction();
      }
    }
  };
  constructor(runtime:HidzuSceneRuntime){super('HidzuEpisodeScene');this.runtime=runtime;}
  preload():void{
    const density = window.devicePixelRatio >= 1.5 ? '2x' : '1x';
    this.load.image('episode:world', '/environment/august/' + density + '/world.png');
    this.load.image('episode:warehouse', '/environment/august/warehouse/' + density + '/world.png');
    preloadAugustProps(this);
    const { frameWidth: w, frameHeight: h } = CAST;
    for (const [name, sheet] of Object.entries(CAST.sheets)) {
      const frames = Array.from({ length: sheet.rows * 4 }, (_, i) => ({
        filename: String(sheet.firstFrame + i),
        frame: { x: (i % 4) * w, y: Math.floor(i / 4) * h, w, h },
      }));
      this.load.atlas('untagged:' + name, sheet.path, { frames });
    }
    this.load.on('loaderror',()=>this.runtime.onSceneFailure('The HIDZU episode assets could not load. Reload to retry.'));
  }
  create():void{
    if (!this.textures.exists('episode:world')) return;
    const source = this.textures.get('episode:world').getSourceImage() as HTMLImageElement;
    const density = source.width / this.manifest.width;
    const start = this.children.length;
    this.add.image(0, 0, 'episode:world').setOrigin(0).setScale(1 / density).setDepth(-10000);
    this.architecture = createAugustOccluders(this, source, density);
    this.devices = createAugustDevices(this);
    this.atmosphere = createAugustAtmosphere(this, this.reducedMotion);
    const street = this.add.group(this.children.getAll().slice(start));
    const roomStart = this.children.length;
    const warehouse = this.textures.get('episode:warehouse').getSourceImage() as HTMLImageElement;
    const roomDensity = warehouse.width / this.manifest.width;
    this.add.image(0, 0, 'episode:warehouse').setOrigin(0).setScale(1 / roomDensity).setDepth(-10000);
    this.warehouseArchitecture = createAugustOccluders(this, warehouse, roomDensity, WAREHOUSE_OCCLUDERS, 'warehouse');
    this.warehouseDevices = createWarehouseDevices(this);
    this.scenery = { street, warehouse: this.add.group(this.children.getAll().slice(roomStart)) };
    this.dpr=1/this.scale.zoom;
    this.cones = [false, false, ...LOGISTICS_CAMERAS.map(() => true)].map(camera => new SightCone(this, camera));
    primeLevel0AudioCues();
    this.ambience = new Level0ThresholdAmbience();
    this.streetPointer = new StreetPointer(this, this.reducedMotion);
    this.wiring = new ObservationWiring(this, this.dpr);
    for (const id of Object.keys(REGISTRY_COPY) as RegistryActor[]) {
      const tone = id === 'hero' ? 'empty' : id === 'lira' ? 'revoked' : 'valid';
      const tag = new WorldLabel(this, 'registry', this.dpr, tone).setDepth(3500).setVisible(false);
      if (id === 'commuter') tag.setAlpha(0.60);
      if (id === 'lira' || id === 'brant' || id === 'naila' || id === 'gate') {
        // The tag starts empty. Its first layout resizes this hit area to the actual text.
        tag.setInteractive({ hitArea: new Phaser.Geom.Rectangle(), hitAreaCallback: Phaser.Geom.Rectangle.Contains });
        this.bindStreetTarget(tag, this.contactFoot(id), 'talk', () => this.approachContact(id));
      }
      this.registryTags.set(id, tag);
    }
    this.civicDisplays = AUGUST_DISPLAYS.map(() =>
      new WorldLabel(this, 'display', this.dpr).setDepth(2801).setVisible(false));
    this.lookAngles.clear();
    this.hero = this.actor('hero', 1);
    this.umbrella = this.add.image(0, 0, 'august:umbrella').setScale(PROP_SCALE).setAlpha(.76).setVisible(false);
    this.carriedCase = this.add.image(0, 0, 'august:insulin-case').setOrigin(.5, .15).setScale(PROP_SCALE).setVisible(false);
    this.coverBadge = new WorldLabel(this, 'node', this.dpr).setDepth(3501).setVisible(false);
    this.investigationBadge = new WorldLabel(this, 'prompt', this.dpr).setLabel('?', true).setDepth(3501).setVisible(false);
    this.patrol = this.actor('guard', .96);
    this.fixedGuard = this.actor('guardGate', .96);
    this.civilian = this.actor('ban', .94);
    this.lira = this.actor('lira', .94);
    this.transit = [this.actor('commuter', .92), this.actor('naila', .92)];
    this.orbContacts = [this.lira, this.civilian, ...this.transit, this.fixedGuard];
    for(const [actor,id] of [[this.lira,'lira'],[this.transit[1],'naila'],[this.civilian,'brant'],[this.fixedGuard,'gate']] as const){
      this.enableCastHitArea(actor);
      this.bindStreetTarget(actor, this.contactFoot(id), 'talk', () => this.approachContact(id));
    }
    this.enableCastHitArea(this.transit[0]);
    this.bindStreetTarget(this.transit[0], this.project(OPERATION_ANCHORS.blend), 'interact', () => this.approachContact('blend'));
    // Hit the painted faces and device controls. Pavement at their feet remains a ground click.
    const fixtures = [
      { id: 'coffee', pin: { x: 416, y: 425 }, width: 35, height: 68 },
      { id: 'shrine', pin: { x: 909, y: 195 }, width: 34, height: 38 },
      { id: 'camera', pin: terminalScreen, width: 24, height: 28 },
      { id: 'warehouse_public', pin: { x: 1196, y: 247 }, width: 42, height: 42 },
      { id: 'warehouse_service', pin: { x: 1088, y: 233 }, width: 38, height: 40 },
      ...WAREHOUSE_FIXTURES,
    ] as const;
    for (const { id, pin, width, height } of fixtures) {
      const foot = this.project(OPERATION_ANCHORS[id]);
      const face = this.add.zone(pin.x, pin.y, width, height).setDepth(foot.y).setInteractive();
      this.fixtures.push({ id, object: face });
      this.bindStreetTarget(face, foot, 'interact', () => this.approachContact(id));
    }
    this.shadows = Array.from({ length: 7 }, () => contactShadow(this));
    this.shadows[0].setDisplaySize(36, 16);
    // The hero keeps a quiet 1-pixel ring; places have no rings (GDR-UI-009).
    this.ring=this.add.ellipse(0,0,17,7).setStrokeStyle(1,WORLD_LABEL_COLOR.heroRing,WORLD_LABEL_COLOR.heroRingAlpha);
    this.orb=this.add.image(0,0,ensureGeorgeOrbTexture(this)).setDepth(3000);
    if(!this.reducedMotion)this.tweens.add({targets:this.orbFloat,v:1,duration:GEORGE_ORB_FLOAT_MS/2,ease:'Sine.easeInOut',yoyo:true,repeat:-1});
    this.prompt=new WorldLabel(this,'prompt',this.dpr).setDepth(4000).setVisible(false);
    this.prompt.setInteractive({ hitArea: new Phaser.Geom.Rectangle(), hitAreaCallback: Phaser.Geom.Rectangle.Contains });
    // At the safehouse door the prompt takes the place of its clickable ground label.
    this.bindStreetTarget(this.prompt, this.project(OPERATION_ANCHORS.safehouse), 'interact', () => this.approachContact('safehouse'));
    this.actionProgressBar = this.add.graphics().setDepth(4001).setVisible(false);
    this.cue=new WorldCue(this,this.dpr).setScrollFactor(0,0,true).setDepth(5000).setVisible(false);
    this.controls=this.input.keyboard!.addKeys(STREET_KEYS, false) as Record<string,Phaser.Input.Keyboard.Key>;
    // Guard against Phaser 3.90's same-frame KeyboardPlugin queue replay when two keypresses land before POST_UPDATE.
    this.input.keyboard!.on('keydown-E',(event:KeyboardEvent)=>{
      if(!event.repeat && event.timeStamp > this.lastInteractKeyAt){
        this.lastInteractKeyAt = event.timeStamp;
        this.interaction();
      }
    });
    // Poll stationary pointers as actors, labels and the follow camera move under them.
    this.input.setPollRate(80);
    this.input.on('gameobjectover', (_pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.GameObject) => {
      this.hoveredObject = object;
    });
    this.input.on('gameobjectout', (_pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.GameObject) => {
      if (this.hoveredObject === object) this.hoveredObject = null;
    });
    this.input.on('gameover', () => { this.pointerInside = true; });
    this.input.on('gameout', () => {
      this.pointerInside = false;
      this.hoveredObject = null;
      this.drag = null;
    });
    this.input.mouse?.disableContextMenu();
    const onCommand = (event: Event) => this.dispatchTacticalCommand((event as CustomEvent<TacticalCommand>).detail);
    window.addEventListener(TACTICAL_COMMAND_EVENT, onCommand);
    this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
      if (pointer.rightButtonDown()) {
        this.setDistractionAim(false);
        return;
      }
      if (this.transitioningZone || !pointer.leftButtonDown()) return;
      if (this.pendingInteractAnchor) this.destination = null;
      this.pendingInteractAnchor = null;
      if(this.menuPreview || this.endingId)return;
      this.pointerInside = this.input.isOver;
      if(this.runtime.isObservationActive()){this.drag={x:pointer.x,y:pointer.y};return;}
      if(this.runtime.isMovementPaused())return;
      this.syncOperationModel();
      if(this.model.phase==='captured'||this.model.phase==='complete')return;
      const hit=pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      const p=this.unproject(hit);
      if (this.aimingDistraction) {
        const next = triggerTokenDistraction(this.model, p);
        if (!next) {
          this.streetPointer.reject(hit, this.time.now);
          return;
        }
        this.model = next;
        playLevel0Sample('token-clink', .34);
        this.setDistractionAim(false);
        this.publish();
        return;
      }
      if (zoneWalkable(this.model.zone, p, .22, this.model.operation?.publicAuthorized, this.eveningConditions().serviceGapOpen)) {
        this.moveTo(p, .2, false);
      } else {
        this.streetPointer.reject(hit, this.time.now);
        this.blockedMovement();
      }
    });
    this.input.on('pointermove',(pointer:Phaser.Input.Pointer)=>{
      if (this.menuPreview) return;
      this.pointerInside = this.input.isOver;
      if(!this.drag||!pointer.isDown||!this.runtime.isObservationActive())return;
      this.cameras.main.scrollX-=(pointer.x-this.drag.x)/this.cameras.main.zoom;
      this.cameras.main.scrollY-=(pointer.y-this.drag.y)/this.cameras.main.zoom;
      this.drag.x = pointer.x;
      this.drag.y = pointer.y;
    });
    this.input.on('pointerup',()=>{this.drag=null;});
    this.input.on('wheel',(_p:unknown,_o:unknown,_dx:number,dy:number)=>{
      if(this.menuPreview || this.endingId)return;
      this.cameras.main.setZoom(Phaser.Math.Clamp(this.cameras.main.zoom*(dy>0?.92:1.08),this.fitZoom,this.fitZoom*MAX_ZOOM_OVER_FIT));
      this.applyUiScale();
    });
    this.scale.on('resize',this.resize,this);this.resize();
    const release = () => {
      window.removeEventListener(TACTICAL_COMMAND_EVENT, onCommand);
      this.setDistractionAim(false);
      this.events.off('shutdown', release);
      this.events.off('destroy', release);
      this.scale.off('resize', this.resize, this);
      this.hoverTargets.clear();
      this.hoveredObject = null;
      this.pointerInside = false;
      this.streetPointer.destroy();
      this.ambience.dispose();
    };
    // Returning to the React menu destroys the game directly, without a Phaser shutdown.
    this.events.once('shutdown', () => [...this.architecture, ...this.warehouseArchitecture].forEach(layer => layer.dispose()));
    this.events.once('shutdown', release);
    this.events.once('destroy', release);
    this.runtime.onSceneReady(true);
    this.syncRun(this.runtime.getRun(), this.runtime.isMenuPreview());
  }

  private setDistractionAim(active: boolean): void {
    if (this.aimingDistraction === active) return;
    this.aimingDistraction = active;
    if (active) {
      this.pendingInteractAnchor = null;
      this.destination = null;
    }
    window.dispatchEvent(new CustomEvent<boolean>(TACTICAL_AIM_EVENT, { detail: active }));
  }

  public dispatchTacticalCommand(command: TacticalCommand): void {
    if (command === 'cancel-distract-aim') {
      this.setDistractionAim(false);
      return;
    }
    const run = this.runtime.getRun();
    if (this.transitioningZone || this.menuPreview || !run || level0EndingOf(run) || this.runtime.isMovementPaused() ||
        this.runtime.isObservationActive()) return;
    this.syncOperationModel(run.hidzuEpisode);
    if (this.model.progress.conversation || this.model.phase === 'captured' || this.model.phase === 'complete') return;
    const { tactical } = this.model;
    if (command === 'toggle-distract-aim') {
      this.setDistractionAim(!this.aimingDistraction && tactical.distractionsLeft > 0 && tactical.distractionCooldown === 0);
    } else if (command === 'toggle-sneak' || command === 'toggle-umbrella') {
      this.model = toggleStreetEquipment(this.model, command);
      if (tactical.umbrellaOpen !== this.model.tactical.umbrellaOpen) {
        playLevel0Sample('umbrella-open', this.model.tactical.umbrellaOpen ? .36 : .20);
      }
      this.publish();
    }
  }

  syncRun(run: Level0RunState | null, menuPreview: boolean): void {
    // Props may change while fonts and textures are loading. create() replays the latest pair.
    if (!this.controls) return;
    this.setDistractionAim(false);
    const episode = menuPreview ? null : run?.hidzuEpisode;
    this.menuPreview = !episode;
    this.model = episode ?? createHidzuOperation();
    this.transitioningZone = false;
    this.cameras.main.resetFX();
    this.renderedZone = undefined;
    this.endingId = null;
    this.endingCameraReturn = null;
    this.endingCameraTarget = null;
    this.destination = null;
    this.pendingInteractAnchor = null;
    this.actionProgressBar.clear().setVisible(false);
    this.orbShoulder = -20;
    this.drag = null;
    this.hoveredObject = null;
    this.pointerInside = this.input.isOver;
    this.departureRequested = false;
    this.patrolMoving = false;
    this.firstTagCueUntil = 0;
    this.blockedCueUntil = 0;
    this.checkpointMs = 0;
    this.lookAngles.clear();
    this.lastFeedback = this.model.feedback;
    const keyboard = this.input.keyboard!;
    keyboard.resetKeys();
    keyboard.enabled = !this.menuPreview;
    this.input.enabled = !this.menuPreview;
    if (this.menuPreview) keyboard.removeCapture(STREET_KEYS);
    else keyboard.addCapture(STREET_KEYS);
    this.streetPointer.draw(this.time.now, false, 'default', null, false);
    this.input.setDefaultCursor(this.menuPreview ? 'default' : STREET_CURSOR_DEFAULT);
    this.cameras.main.panEffect.reset();
    this.cameras.main.setZoom(this.fitZoom * DEFAULT_ZOOM_OVER_FIT);
    this.applyUiScale();
    if (this.menuPreview) {
      this.moveEndingCamera(MENU_CAFE_FOCUS, true);
      this.prompt.setVisible(false);
      this.cue.setVisible(false);
      this.wiring.hide();
      this.cones.forEach(cone => cone.hide());
      this.knownLabels.forEach(label => label.setVisible(false));
      this.registryTags.forEach(tag => tag.setVisible(false));
      this.civicDisplays.forEach(display => display.setVisible(false));
    } else {
      this.followHero();
    }
    this.present(false);
    this.runtime.onActiveRunSynced(!this.menuPreview);
  }
  private contactFoot(id: 'brant' | 'lira' | 'naila' | 'gate'): WorldPoint {
    return this.project(id === 'gate' ? EPISODE_SECURITY : OPERATION_ANCHORS[id]);
  }

  private enableCastHitArea(actor: Phaser.GameObjects.Sprite): void {
    // Read the two-pose atlas once. Pointer polling then follows the current
    // silhouette, including props and gaps between the boots, with an array lookup.
    const atlas = actor.texture.getSourceImage() as HTMLImageElement;
    const canvas = document.createElement('canvas');
    canvas.width = atlas.width;
    canvas.height = atlas.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(atlas, 0, 0);
    const rgba = ctx.getImageData(0, 0, atlas.width, atlas.height).data;
    const alpha = new Uint8Array(atlas.width * atlas.height);
    for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[4 * i + 3];
    const frameBounds = new Phaser.Geom.Rectangle(0, 0, CAST.frameWidth, CAST.frameHeight);
    actor.setInteractive(frameBounds, (bounds: Phaser.Geom.Rectangle, x: number, y: number) => {
      if (x < 0 || y < 0 || x >= bounds.width || y >= bounds.height) return false;
      const { cutX, cutY } = actor.frame;
      return alpha[(cutY + Math.floor(y)) * atlas.width + cutX + Math.floor(x)] >= 24;
    });
  }

  private bindStreetTarget(object: Phaser.GameObjects.GameObject, foot: WorldPoint, mode: TargetMode, activate: () => void): void {
    this.hoverTargets.set(object, { foot, mode });
    object.on('pointerdown', (pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      if (this.transitioningZone || this.aimingDistraction || !pointer.leftButtonDown() || this.menuPreview || this.runtime.isMovementPaused() ||
          this.endingId || this.gateYieldsToGround(object)) return;
      event.stopPropagation();
      activate();
    });
  }

  private gateYieldsToGround(object: Phaser.GameObjects.GameObject): boolean {
    // Once admitted, the officer's silhouette overlaps the walkable apron.
    return object === this.fixedGuard && Boolean(this.runtime.getRun()?.hidzuEpisode?.operation.publicAuthorized)
      && !operationNear(this.model.position, OPERATION_ANCHORS.gate, operationInteractionRadius('gate'));
  }

  private moveTo(target: WorldPoint, stopRadius: number, interact: boolean): void {
    this.destination = target;
    this.destinationStopRadius = stopRadius;
    this.streetPointer.moveTo(this.project(target), interact, this.time.now);
  }

  private drawStreetPointer(observing: boolean, serviceGapOpen: boolean): void {
    const exploring = !observing && !this.runtime.isMovementPaused() && !this.model.progress.conversation
      && !this.endingId && this.model.phase !== 'captured' && this.model.phase !== 'complete';
    const pointer = this.input.activePointer;
    let mode: StreetCursorMode = 'default';
    let hover: WorldPoint | null = null;
    let aimTarget: WorldPoint | null = null;
    if (exploring && this.pointerInside && this.aimingDistraction) {
      aimTarget = this.cameras.main.getWorldPoint(pointer.x, pointer.y, this.groundHover);
      mode = canThrowTokenAt(this.model.position, this.unproject(aimTarget), this.model.zone) ? 'interact' : 'blocked';
    } else if (this.pointerInside && observing) {
      mode = this.drag && pointer.isDown ? 'panning' : 'pan';
    } else if (this.pointerInside && exploring && !pointer.wasTouch) {
      const object = this.hoveredObject;
      const target = object?.input?.enabled && object.willRender(this.cameras.main) && !this.gateYieldsToGround(object)
        ? this.hoverTargets.get(object) : undefined;
      if (target) {
        mode = target.mode;
        hover = target.foot;
      } else {
        const hit = this.cameras.main.getWorldPoint(pointer.x, pointer.y, this.groundHover);
        const authorized = this.model.operation.publicAuthorized;
        const access = Number(authorized) + 2 * Number(serviceGapOpen);
        if (hit.x !== this.hoverCheckX || hit.y !== this.hoverCheckY || access !== this.hoverAccess) {
          this.hoverWalkable = zoneWalkable(this.model.zone, this.unproject(hit), .22, authorized, serviceGapOpen);
          this.hoverCheckX = hit.x;
          this.hoverCheckY = hit.y;
          this.hoverAccess = access;
        }
        if (this.hoverWalkable) hover = hit;
        else mode = 'blocked';
      }
    }
    this.streetPointer.draw(this.time.now, exploring, mode, hover, this.destination !== null);
    if (!exploring) return;
    if (this.model.tactical.activeDistraction) this.streetPointer.drawDistraction(this.model.tactical.activeDistraction);
    if (aimTarget) {
      const hand = { x: this.hero.x + 5, y: this.hero.y - this.manifest.humanHeightPx * .52 };
      this.streetPointer.drawThrowAim(hand, aimTarget, mode !== 'blocked');
    }
  }

  private approachContact(id:OperationAnchor):void{
    if(this.menuPreview || this.runtime.isMovementPaused())return;
    const run = this.runtime.getRun();
    const latest = run?.hidzuEpisode;
    if(!run || !operationAnchorPresent(id, run) || !latest?.operation||latest.phase==='captured'||latest.phase==='complete')return;
    this.syncOperationModel(latest);
    const target=OPERATION_ANCHORS[id];
    if(!operationNear(this.model.position,target,operationInteractionRadius(id))){
      this.pendingInteractAnchor = id;
      this.moveTo(target, id === 'cache' ? .2 : .85, true);
      return;
    }
    this.interactWithAnchor(id);
  }

  private interactWithAnchor(id: OperationAnchor): void {
    this.pendingInteractAnchor = null;
    this.destination = null;
    if (this.transitioningZone) return;
    this.publish();
    this.checkpointMs = 0;
    if (!isWarehouseDoor(id)) {
      this.runtime.onOperationInteraction(id);
      this.syncOperationModel();
      return;
    }
    const camera = this.cameras.main;
    this.transitioningZone = true;
    this.setDistractionAim(false);
    this.drag = null;
    this.streetPointer.draw(this.time.now, false, 'default', null, false);
    camera.fadeOut(180, 7, 8, 11, (_camera: Phaser.Cameras.Scene2D.Camera, progress: number) => {
      if (progress < 1 || !this.transitioningZone) return;
      if (!this.runtime.isMovementPaused()) this.runtime.onOperationInteraction(id);
      // Redux is synchronous, the React runtime ref updates on the following render.
      this.time.delayedCall(0, () => {
        if (!this.transitioningZone) return;
        this.syncOperationModel();
        this.present(false);
        camera.fadeIn(220, 7, 8, 11, (_camera: Phaser.Cameras.Scene2D.Camera, fraction: number) => {
          if (fraction === 1) this.transitioningZone = false;
        });
      });
    });
  }
  private actor(sheet: CastSheet, relativeHeight: number): Phaser.GameObjects.Sprite {
    const baseScale = this.manifest.humanHeightPx * relativeHeight / CAST.figureHeightPx;
    return this.add.sprite(0, 0, 'untagged:' + sheet)
      .setOrigin(.5, CAST.footY).setScale(baseScale).setData('baseScale', baseScale);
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
    this.pendingInteractAnchor = null;
    this.moveTo(marker.position, .2, true);
  }
  private blockedMovement():void{
    this.pendingInteractAnchor = null;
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
    if (this.menuPreview) this.moveEndingCamera(MENU_CAFE_FOCUS, true);
    else this.followHero();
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
    this.pendingInteractAnchor = null;
    this.endingId=ending.id;this.destination=null;this.drag=null;
    Object.values(this.controls).forEach(key=>key.reset());
    let target:WorldPoint;
    if(ending.id==='midnight'||ending.id==='success')target=AUGUST_DISPLAYS[0].bottom;
    else if(ending.id==='capture'){
      const episode=this.runtime.getRun()?.hidzuEpisode??this.model;
      target=this.project(episodeActiveGuardPose(episode).position);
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
    this.coverBadge.setScale(s);
    this.investigationBadge.setScale(s * .88);
    this.knownLabels.forEach(label=>label.setScale(s));
    this.civicDisplays.forEach((display,index)=>display.setScale(s).placeAt(AUGUST_DISPLAYS[index].bottom.x,AUGUST_DISPLAYS[index].bottom.y));
    this.orb.setScale(georgeOrbScale(this.dpr,camera.zoom));
    this.ring.setStrokeStyle(s,WORLD_LABEL_COLOR.heroRing,WORLD_LABEL_COLOR.heroRingAlpha);
  }
  // A dialogue choice can commit between Phaser frames, before the next input.
  private syncOperationModel(latest = this.runtime.getRun()?.hidzuEpisode): void {
    if (this.menuPreview || !latest?.operation || latest.operation.revision === this.model.operation?.revision) return;
    const newDialogue = Boolean(latest.operation.node) && latest.operation.node !== this.model.operation?.node;
    this.playOperationSounds(this.model, latest);
    this.model = latest;
    if (newDialogue || latest.phase === 'captured' || latest.phase === 'complete') {
      this.setDistractionAim(false);
      this.pendingInteractAnchor = null;
      this.destination = null;
      Object.values(this.controls).forEach(key => key.reset());
    }
  }
  update(time:number,delta:number):void{
    if(!this.controls)return;
    const run = this.menuPreview ? null : this.runtime.getRun();
    if (run) this.syncOperationModel(run.hidzuEpisode);
    // Use the same save transaction and menu notification as a manual departure.
    const streetDeparture = Boolean(run && reachedStreetDeparture(run));
    if (streetDeparture && !this.departureRequested) {
      this.departureRequested = true;
      window.dispatchEvent(new CustomEvent(OPERATION_CHOICE, { detail: 'confirm_departure' }));
      this.syncOperationModel();
    } else if (!streetDeparture) {
      this.departureRequested = false;
    }
    const conditions = this.eveningConditions(run);
    const ending = run && level0EndingOf(run);
    if (ending || !run || this.model.progress.conversation || this.runtime.isMovementPaused() || this.runtime.isObservationActive()) {
      this.setDistractionAim(false);
    }
    this.ambience.updateFrame({
      playerX: this.model.position.x, playerY: this.model.position.y,
      stage: run ? streetStageAt(run.worldClock.currentMinute) : 'evening',
      paused: !run || this.runtime.isMovementPaused(),
      inWarehouse: this.model.zone === 'warehouse',
      warehouseBlackout: this.model.warehouse.breakerBlackoutUntil > this.model.elapsed,
      inSafehouse: Boolean(!this.menuPreview && !ending && this.model.operation.node === 'safehouse'),
      needle: conditions.needleActive ? this.model.operation.network.needlePosition : null,
      emitters: [
        { id: 'ambience.restaurant', ...OPERATION_ANCHORS.coffee, radius: 4 },
        { id: 'ambience.workshop', ...OPERATION_ANCHORS.camera, radius: 4 },
        { id: 'ambience.apartment', ...OPERATION_ANCHORS.safehouse, radius: 3 },
      ],
    });
    const x=Number(this.controls.D.isDown||this.controls.RIGHT.isDown)-Number(this.controls.A.isDown||this.controls.LEFT.isDown);
    const y=Number(this.controls.S.isDown||this.controls.DOWN.isDown)-Number(this.controls.W.isDown||this.controls.UP.isDown);
    if (x || y || ending || this.model.progress.conversation ||
        this.model.phase === 'captured' || this.model.phase === 'complete') {
      this.destination = null;
      this.pendingInteractAnchor = null;
    }
    if(this.transitioningZone || !run || this.runtime.isMovementPaused()){this.patrolMoving=false;this.present(false);return;}
    if (this.pendingInteractAnchor && !operationAnchorPresent(this.pendingInteractAnchor, run)) {
      this.destination = null;
      this.pendingInteractAnchor = null;
    }
    let input={x:(x+y)*Math.SQRT1_2,y:(x-y)*Math.SQRT1_2};
    if(this.destination){
      input={x:this.destination.x-this.model.position.x,y:this.destination.y-this.model.position.y};
      if(Math.hypot(input.x,input.y)<this.destinationStopRadius){input={x:0,y:0};this.destination=null;}
    }
    const previous=this.model.position;
    const previousGuard=episodeActiveGuardPose(this.model).position;
    const next = stepHidzuEpisode(this.model, input, Math.min(delta, 50) / 1000, conditions);
    this.playOperationSounds(this.model, next);
    this.model = next;
    const nextGuard = episodeActiveGuardPose(next).position;
    this.patrolMoving=Math.hypot(previousGuard.x-nextGuard.x,previousGuard.y-nextGuard.y)>.001;
    const moved=Math.hypot(previous.x-this.model.position.x,previous.y-this.model.position.y)>.001;
    const anchor = this.pendingInteractAnchor;
    if (next.phase === 'captured' || next.phase === 'complete') {
      this.pendingInteractAnchor = null;
      this.destination = null;
    } else if (anchor && operationNear(next.position, OPERATION_ANCHORS[anchor], operationInteractionRadius(anchor))) {
      this.interactWithAnchor(anchor);
      // React publishes the new dialogue back to the scene on its next render.
      // A second checkpoint in this frame could overwrite it with the walking state.
      return;
    } else if (this.destination && !moved && Math.hypot(input.x, input.y) > .2) {
      this.blockedMovement();
    }
    this.followHero();
    this.present(moved);
    const sneaking = this.model.tactical.stance === 'sneak';
    if (moved && time - this.lastFootstep > (sneaking ? 580 : 410)) {
      this.lastFootstep = time;
      const steps = this.model.zone === 'warehouse' ? ['footstep-dry-1', 'footstep-dry-2', 'footstep-dry-3'] as const : ['footstep-wet-1', 'footstep-wet-2', 'footstep-wet-3'] as const;
      playLevel0Sample(steps[this.stepIndex++ % steps.length], sneaking ? .11 : .22);
    }
    this.checkpointMs+=delta;
    if(this.checkpointMs>150||this.lastFeedback!==this.model.feedback){this.publish();this.checkpointMs=0;}
  }
  private walkingDirection(facing: WorldPoint): Facing {
    const p = this.project(facing);
    return frameDirection(p.x - this.manifest.origin.x, p.y - this.manifest.origin.y);
  }

  private idleDirection(id: IdleNpc, foot: WorldPoint, facing: Facing, faceHero: boolean): Facing {
    let target = LOOK_ANGLE[facing];
    if (faceHero) {
      const hero = this.project(this.model.position);
      // Keep the last glance when the two foot anchors coincide.
      target = Math.hypot(hero.x - foot.x, hero.y - foot.y) < 1
        ? this.lookAngles.get(id) ?? target : Math.atan2(hero.y - foot.y, hero.x - foot.x);
    }
    const previous = this.lookAngles.get(id) ?? target;
    const dt = Math.min(this.game.loop.delta, 50) / 1000;
    const angle = this.reducedMotion ? target : Phaser.Math.Angle.RotateTo(previous, target, 6 * dt);
    this.lookAngles.set(id, angle);
    return frameDirection(Math.cos(angle), Math.sin(angle));
  }

  private pose(sprite: Phaser.GameObjects.Sprite, ground: WorldPoint, direction: Facing, walking: boolean,
    index: number, idleRow = 0): void {
    const row = walking ? WALK_ROWS[Math.floor(this.model.elapsed * 7.2) % WALK_ROWS.length] : idleRow;
    const frame = Number(sprite.texture.firstFrame) + row * 4 + direction;
    if (Number(sprite.frame.name) !== frame) sprite.setFrame(frame);
    const wave = walking || this.reducedMotion ? 0
      : Math.sin(this.time.now * (.0021 + index * .00011) + index * 2.1);
    const base = sprite.getData('baseScale') as number;
    const lift = walking && row && !this.reducedMotion ? 1.2 : 0;
    const shadow = this.shadows[index];
    const indoor = this.model.zone === 'warehouse';
    const blackout = indoor && this.model.warehouse.breakerBlackoutUntil > this.model.elapsed;
    if (shadow.x !== ground.x || sprite.depth !== ground.y || sprite.getData('blackout') !== blackout || sprite.getData('indoors') !== indoor) {
      sprite.setData('blackout', blackout).setData('indoors', indoor);
      let tint = indoor ? warehouseLightTint(ground, blackout) : actorLightTint(ground);
      // Preserve the local lamp spill while cooling the moving officer's uniform.
      if (sprite === this.patrol) {
        const red = Math.round(((tint >> 16) & 255) * .89);
        const green = Math.round(((tint >> 8) & 255) * .95);
        tint = (red << 16) | (green << 8) | (tint & 255);
      }
      sprite.setTint(tint);
    }
    sprite.setPosition(ground.x, ground.y - lift).setDepth(ground.y)
      .setScale(base * (1 - .0035 * wave), base * (1 + .011 * wave));
    shadow.setPosition(ground.x, ground.y).setDepth(ground.y - .1);
  }

  private presentIdleNpc(id: IdleNpc, sprite: Phaser.GameObjects.Sprite, index: number, present: boolean, onEdge: boolean): void {
    present = present && this.model.zone === 'street';
    sprite.setVisible(present);
    this.shadows[index].setVisible(present);
    if (sprite.input) sprite.input.enabled = present && !this.menuPreview;
    if (!present) {
      if (this.hoveredObject === sprite) this.hoveredObject = null;
      return;
    }
    const look = IDLE_LOOKS[id];
    const foot = this.project(look.anchor);
    const elapsed = this.menuPreview ? this.time.now / 1000 : this.model.elapsed;
    const clock = this.reducedMotion ? 0 : elapsed + look.offset;
    const period = look.rest + look.action;
    const facing = look.directions[Math.floor(clock / period) % look.directions.length];
    const greeting = !this.menuPreview && id !== 'commuter' && id !== 'gate' && operationNear(this.model.position, look.anchor, 2.6);
    const tracking = onEdge && id !== 'lira' && operationNear(this.model.position, look.anchor, 3.2);
    const attentive = greeting || tracking;
    const row = !attentive && clock % period >= look.rest ? 1 : 0;
    let direction = this.idleDirection(id, foot, facing, attentive && !this.reducedMotion);
    if (id === 'gate') direction = direction === Facing.SW || direction === Facing.NW ? Facing.SW : Facing.SE;
    this.pose(sprite, foot, direction, false, index, row);
  }

  private presentRegistry(run: Level0RunState, observing: boolean, uk: boolean, ended: boolean): void {
    const { elapsed, position, operation, progress } = this.model;
    const cameras = zoneCameraDisabled(this.model) ? [] : zoneCameraPoses(this.model.zone, elapsed);
    const positions: Record<RegistryActor, WorldPoint> = {
      hero: position, brant: EPISODE_CONTACT, lira: OPERATION_ANCHORS.lira,
      naila: EPISODE_TRANSIT[1], commuter: EPISODE_TRANSIT[0],
      patrol: episodeActiveGuardPose(this.model).position, gate: EPISODE_SECURITY,
    };
    const unit = this.dpr / this.cameras.main.zoom;
    for (const [id, tag] of this.registryTags) {
      const ground = positions[id];
      const present = operationAnchorPresent(id === 'commuter' ? 'blend' : id, run);
      const visible = present && !ended && (observing || (id === 'hero' && !umbrellaShieldsFromCameras(this.model) &&
        cameras.some(camera => guardSeesPlayer(ground, camera.position, camera.facing, camera.range, this.model.zone))));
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
    const currentRun = this.menuPreview ? null : this.runtime.getRun();
    const ending=currentRun?level0EndingOf(currentRun):null;
    const indoors = this.model.zone === 'warehouse';
    const blackout = indoors && this.model.warehouse.breakerBlackoutUntil > this.model.elapsed;
    if (this.renderedZone !== this.model.zone) {
      this.renderedZone = this.model.zone;
      this.scenery.street.setVisible(!indoors);
      this.scenery.warehouse.setVisible(indoors);
      this.hoveredObject = null;
      this.hoverAccess = -1;
      this.cameras.main.setZoom(this.fitZoom * (indoors ? 1 : DEFAULT_ZOOM_OVER_FIT));
      this.applyUiScale();
      if (!this.menuPreview) this.followHero();
    }
    for (const { id, object } of this.fixtures) {
      const active = Boolean(currentRun && operationAnchorPresent(id, currentRun));
      object.setVisible(active);
      object.input!.enabled = active;
    }
    this.presentEndingCamera(ending);
    const p = this.project(this.model.position);
    this.pose(this.hero, p, this.walkingDirection(this.model.facing), moving, 0);
    const sneaking = this.model.tactical.stance === 'sneak';
    if (sneaking) this.hero.scaleY *= .90;
    this.umbrella.setVisible(!this.menuPreview && this.model.tactical.umbrellaOpen);
    if (this.umbrella.visible) {
      const sway = moving && !this.reducedMotion ? Math.sin(this.model.elapsed * 11) : 0;
      const headHeight = this.manifest.humanHeightPx * .86 * (sneaking ? .90 : 1);
      this.umbrella.setPosition(p.x + 3, this.hero.y - headHeight - 1.4 * sway)
        .setAngle(2 * sway).setTint(actorLightTint(p)).setDepth(this.hero.depth + .2);
    }
    this.carriedCase.setVisible(Boolean(currentRun && this.model.operation.medkits && !currentRun.completion.medkitsReturned));
    if (this.carriedCase.visible) {
      const bob = moving && !this.reducedMotion ? Math.sin(this.model.elapsed * 11) * 1.4 : 0;
      const direction = this.walkingDirection(this.model.facing);
      const hand = direction === Facing.SW || direction === Facing.NW ? -11 : 11;
      this.carriedCase.setPosition(p.x + hand, this.hero.y - 24 - bob).setTint(this.hero.tintTopLeft).setDepth(this.hero.depth + .15);
    }
    const guard=episodeActiveGuardPose(this.model);
    this.pose(this.patrol, this.project(guard.position), this.walkingDirection(guard.facing), this.patrolMoving, 1);
    const onEdge = !this.reducedMotion && currentRun !== null && operationTier(currentRun) === 'on_edge';
    this.presentIdleNpc('gate', this.fixedGuard, 2, true, onEdge);
    this.presentIdleNpc('ban', this.civilian, 3, !currentRun || operationAnchorPresent('brant', currentRun), onEdge);
    this.presentIdleNpc('commuter', this.transit[0], 4, !currentRun || operationAnchorPresent('blend', currentRun), onEdge);
    this.presentIdleNpc('naila', this.transit[1], 5, !currentRun || operationAnchorPresent('naila', currentRun), onEdge);
    this.presentIdleNpc('lira', this.lira, 6, true, false);
    const { needleActive, serviceGapOpen } = this.eveningConditions(currentRun);
    if (indoors) {
      this.warehouseDevices.update(this.model.elapsed, blackout, this.model.operation.cameraUntil > this.model.elapsed, this.reducedMotion);
    } else {
      this.devices.update(this.model, needleActive, this.time.now, this.reducedMotion);
      this.atmosphere.setCurfewCafeDim(Boolean(currentRun?.worldClock.curfewActive));
      this.atmosphere.update(this.time.now, needleActive);
    }
    const architecture = indoors ? this.warehouseArchitecture : this.architecture;
    for (const layer of architecture) layer.update(p, this.manifest.humanHeightPx);
    this.ring.setPosition(p.x,p.y).setDepth(this.hero.depth-.05).setVisible(Boolean(currentRun));
    let closestDistance = Infinity;
    let shoulder = this.orbShoulder;
    for (const contact of this.orbContacts) {
      if (!contact.visible) continue;
      const dx = contact.x - p.x, dy = contact.y - p.y;
      const distanceSquared = dx * dx + dy * dy;
      if (distanceSquared >= closestDistance) continue;
      closestDistance = distanceSquared;
      if (dx !== 0) shoulder = dx > 0 ? -20 : 20;
    }
    const blend = 1 - Math.exp(-Math.min(this.game.loop.delta, 50) / 100);
    this.orbShoulder = Phaser.Math.Linear(this.orbShoulder, shoulder, blend);
    this.orb.setPosition(p.x + this.orbShoulder,
      p.y - this.manifest.humanHeightPx * .90 - GEORGE_ORB_FLOAT_PX * this.orbFloat.v * this.dpr / this.cameras.main.zoom)
      .setVisible(Boolean(currentRun) && this.runtime.isGeorgePresentationVisible());
    this.coverBadge.setVisible(Boolean(currentRun && !ending && this.model.tactical.inCover &&
      !this.runtime.isObservationActive() && !this.model.progress.conversation));
    if (this.coverBadge.visible) {
      this.coverBadge.setLabel(this.runtime.getLocale() === 'uk' ? 'В УКРИТТІ' : 'IN COVER')
        .placeAt(p.x, p.y + this.coverBadge.displayHeight + 4);
    }
    const security = activeSecurity(this.model);
    this.investigationBadge.setVisible(Boolean(currentRun && !ending && security.mode === 'investigate' &&
      (this.model.suspicion === 0 || security.lastReportBeforeToken !== undefined))).placeAt(this.patrol.x, this.patrol.y - this.manifest.humanHeightPx);
    if (!currentRun) return;
    const uk=this.runtime.getLocale()==='uk';let label='';
    const observing = this.runtime.isObservationActive() && !ending;
    this.presentRegistry(currentRun, observing, uk, Boolean(ending));
    if(this.model.suspicion>0&&this.model.phase!=='captured')label=(activeSecurity(this.model).mode==='investigate' && !this.model.progress?.directlyObserved ? (uk?'Перевіряє останнє місце · ':'Checking last sighting · ') : (uk?'Увага охорони: ':'Guard attention: '))+Math.ceil(this.model.suspicion)+'%';
    if(this.model.phase==='captured')label=uk?'E · Повторити':'E · Retry encounter';
    const progress=this.model.progress;
    if(this.model.phase==='complete')label=uk?'E · Підсумок':'E · Review outcome';
    let promptSide = 0;
    const anchor = nearestOperationAnchor(currentRun, this.model.position);
    if(this.model.operation){
      if (anchor === 'gate') promptSide = 1;
      if (anchor === 'camera' || anchor === 'cache') promptSide = -1;
      // Contacts: "E · Talk" when the name label stands beside the prompt (V3); an unknown contact keeps the name.
      const contact=anchor==='lira'||anchor==='naila'||anchor==='brant';
      const named=contact&&(this.registryTags.get(anchor)?.visible || operationKnownMarkers(currentRun,uk).some(marker=>marker.id===anchor));
      if(anchor)label=`E · ${isDeviceId(anchor) ? DEVICE_NAMES[anchor][uk ? 1 : 0] : contact?(named?(uk?'Говорити':'Talk'):anchor==='lira'?(uk?'Ліра':'Lira'):anchor==='naila'?(uk?'Найла':'Naila'):(uk?'Бан':'Ban')):anchor==='safehouse'?(uk?'Сховок / термінал':'Safehouse / terminal'):anchor==='camera'?(uk?'Камери логістики':'Logistics cameras'):anchor==='coffee'?(uk?'Кава з автомата':'Vending coffee'):anchor==='shrine'?(uk?'Святилище':'Street shrine'):anchor==='blend'?(uk?'Черга / злиття':'Queue / blend'):(uk?'Перевірка доставки':'Delivery verification')}`;
    }
    if(progress.extractionSeconds!==null)label=(uk?'Засувка: ':'Latch: ')+Math.ceil(progress.latchDuration-progress.extractionSeconds)+(uk?' с · E — скасувати':'s · E — cancel');
    const access = this.model.operation.terminalAccess;
    if (access) {
      const remaining = Math.ceil(terminalAccessSeconds(access.action, access.withClue) - access.seconds);
      const action = access.action === 'wipe' ? (uk ? 'Стирання' : 'Wiping') : (uk ? 'Доступ' : 'Access');
      label = action + ': ' + remaining + (uk ? ' с · E — скасувати' : 's · E — cancel');
    }
    if(progress.conversation)label='';
    this.prompt.input!.enabled = anchor === 'safehouse' && !progress.conversation && !ending &&
      progress.extractionSeconds === null && !access;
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
    const showVision = !ending && !this.menuPreview;
    const alert = this.model.suspicion > 0;
    const streetAlarm = !indoors && this.model.warehouse.emergencyExitSpillUntil > this.model.elapsed;
    const mode = alert || streetAlarm ? 'alert' : observing ? 'observing' : 'ambient';
    this.cones[0].draw(guard.position, guard.facing, showVision, alert, mode, this.model.zone, guardSightRange(this.model.tactical));
    this.cones[1].draw(EPISODE_SECURITY, AUGUST_POST.publicFacing, showVision && !indoors, alert, mode);
    if (indoors) this.cones[3].hide();
    zoneCameraPoses(this.model.zone, this.model.elapsed).forEach((camera, i) => {
      const known = operation.network.discoveredCameraIds.includes(camera.id) || currentRun.contacts.naila.consulted;
      const live = !zoneCameraDisabled(this.model);
      this.cones[2 + i].draw(camera.position, camera.facing,
        showVision && live && (indoors || observing || alert || known || this.model.position.x > .2), alert, mode, this.model.zone, camera.range);
    });
    this.knownLabels.forEach(label=>label.setVisible(false));
    const targets: readonly string[] = currentStep(currentRun, uk).targets;
    const nearbyIds = new Set<string>();
    if(!ending && currentRun.hidzuEpisode?.operation){
      const op=currentRun.hidzuEpisode.operation;
      const markers = operationKnownMarkers(currentRun, uk);
      if (!indoors && targets.includes('gate') && !observing) {
        markers.push({ id: 'gate', label: uk ? 'Пост' : 'Gate', position: OPERATION_ANCHORS.gate, exact: true });
      }
      const showPlace = (id: string) => !id.startsWith('camera.') && (!id.startsWith('hide.') || alert);
      const distance = (point: WorldPoint) => Math.hypot(this.model.position.x - point.x, this.model.position.y - point.y);
      const nearbyPlaces = markers.filter(m => !targets.includes(m.id) && m.id !== anchor && showPlace(m.id));
      const displays = indoors ? [] : AUGUST_DISPLAYS.map((pin, index) => ({ id: 'display.' + index, position: pin.near }));
      const nearest = [...nearbyPlaces, ...displays].map(m => ({ id: m.id, distance: distance(m.position) }))
        .filter(m => m.distance <= LABEL_NEAR_RADIUS).sort((a, b) => a.distance - b.distance).slice(0, 2);
      for (const place of nearest) nearbyIds.add(place.id);
      for(const marker of markers){
        const target = targets.includes(marker.id);
        const nearby = nearbyIds.has(marker.id);
        if (!observing && (!showPlace(marker.id) || (!target && !nearby))) continue;
        if (observing && indoors && ['breaker', 'cache', 'manifest'].includes(marker.id)) continue;
        if (observing && marker.id === 'hidzu') continue;
        if ((!target || observing) && this.registryTags.get(marker.id as RegistryActor)?.visible) continue;
        if (!target && marker.id === 'safehouse' && this.prompt.visible &&
            operationNear(this.model.position, marker.position, operationInteractionRadius('safehouse'))) continue;
        if (!observing && this.prompt.visible && anchor === marker.id && isDeviceId(marker.id) &&
            progress.extractionSeconds === null && !access) continue;
        if (observing && (marker.id.startsWith('camera.') || marker.id === 'camera-terminal' || marker.id === 'cache')) continue;
        let label=this.knownLabels.get(marker.id);
        const point = this.project(marker.position);
        if (!label) {
          label = new WorldLabel(this, 'plain', this.dpr).setDepth(3500).setScale(this.dpr / this.cameras.main.zoom).setLabel(marker.label);
          this.knownLabels.set(marker.id, label);
          const { id } = marker;
          if (id === 'lira' || id === 'naila' || id === 'brant' || id === 'safehouse' ||
              id === 'hidzu' || isDeviceId(id) || id === 'gate' || id.startsWith('hide.')) {
            label.setInteractive();
            const mode = id === 'lira' || id === 'naila' || id === 'brant' ? 'talk' : 'interact';
            this.bindStreetTarget(label, point, mode, () => {
              if (isDeviceId(id) || id === 'gate') this.approachContact(id);
              else this.approachKnownPlace(id);
            });
          }
        }
        if (label.input) {
          label.input.enabled = marker.exact && (marker.id !== 'hidzu' || op.publicAuthorized);
          this.hoverTargets.get(label)!.foot = point;
        }
        // Unlike a contact, the outdoor safehouse is a ground boundary, not a person.
        // Place its label beside the actual interaction point rather than a fictitious head.
        const groundMarker=marker.id==='safehouse'||isDeviceId(marker.id)||marker.id.startsWith('hide.')||(marker.id==='hidzu'&&marker.exact);
        const height=groundMarker?16:this.manifest.humanHeightPx;
        const name = target && !nearby && !observing && marker.id === 'hidzu' ? 'HIDZU' : marker.label;
        label.setLabel(name, target).placeAt(point.x,point.y-height).setVisible(true);
        if((marker.id==='lira'||marker.id==='naila'||marker.id==='brant')&&this.prompt.visible){
          const name=label.boxBounds(),prompt=this.prompt.boxBounds();
          if(name.left<prompt.right&&name.right>prompt.left&&name.top<prompt.bottom&&name.bottom>prompt.top)this.prompt.setX(name.right+8*this.dpr/this.cameras.main.zoom+this.prompt.displayWidth/2);
        }
      }
    }
    const unit = this.dpr / this.cameras.main.zoom;
    if (observing && currentRun) {
      this.wiring.draw({
        borrowedName: operation.borrowedNameState, looped: zoneCameraDisabled(this.model), indoors,
        pulse: this.reducedMotion ? 1 : 0.78 + 0.22 * Math.cos(this.time.now / 220),
        ukrainian: uk, unit, elapsed: this.model.elapsed,
      });
    } else {
      this.wiring.hide();
    }

    this.civicDisplays.forEach((display,index)=>display.setVisible(!indoors && Boolean(operation)&&(ending
      ?index===0&&(ending.id==='midnight'||ending.id==='success')
      :observing || nearbyIds.has('display.' + index))));
    if(operation){
      const run = currentRun;
      // The transit board replaces its localized status when the evening closes.
      this.civicDisplays.forEach((display,index)=>{
        if (!display.visible) return;
        const lines=civicDisplayLines(index,run,uk);
        if(index===0){
          const status=run.completion.transitValidated?CIVIC_STATUS_COPY.cargo_route_verified
            :run.worldClock.currentMinute>=1440?CIVIC_STATUS_COPY.reconciliation_complete:null;
          if(status){
            lines[1]=status[uk?'uk':'en']+(run.completion.transitValidated?` · ${operationTime(operation.completedMinute??run.worldClock.currentMinute)}`:'');
          }
        }
        const pin = AUGUST_DISPLAYS[index].bottom;
        display.setLabel(lines).setLensDisplay(observing);
        const offset = observing ? display.displayWidth / 2 + 14 * unit : 0;
        const leftSide = index === 1 || index === 2;
        const displayY = observing
          ? (index === 2 ? pin.y + display.displayHeight + 10 * unit : pin.y - 14 * unit)
          : pin.y;
        const view = this.cameras.main.worldView;
        const padX = display.labelWidth * unit / 2 + 6 * unit;
        const x = pin.x + (leftSide ? -offset : offset);
        display.placeAt(observing ? Phaser.Math.Clamp(x, view.left + padX, view.right - padX) : x,
          observing ? Math.max(displayY, view.top + (72 + display.labelHeight) * unit) : displayY);
      });
      // Constant-size labels can meet at overview zoom. Priority: prompt, step targets, contacts, displays, other places.
      const rank=(id:string)=>targets.includes(id)?1:id==='lira'||id==='naila'||id==='brant'?2:4;
      const labelOrder=[...this.knownLabels.entries()].filter(([,label])=>label.visible).map(([id,label])=>({label,rank:rank(id)}));
      const stack = [
        { label: this.prompt, rank: 0 }, { label: this.coverBadge, rank: 2 },
        { label: this.investigationBadge, rank: 2 }, ...labelOrder,
        ...Array.from(this.registryTags.values(), label => ({ label, rank: 1 })),
        ...this.wiring.labels.map(label => ({ label, rank: 2 })),
        ...this.civicDisplays.map(label => ({ label, rank: 3 })),
      ].filter(entry => entry.label.visible).sort((a, b) => a.rank - b.rank).map(entry => entry.label);
      const view = this.cameras.main.worldView;
      const topEdge = view.top + (observing ? 72 : 12) * unit;
      const active = stack.filter(label => {
        const box = label.occupiedBox();
        if (box.right < view.left || box.left > view.right || box.bottom < view.top || box.top > view.bottom) {
          label.setVisible(false);
          return false;
        }
        label.x = Phaser.Math.Clamp(label.x, view.left + label.displayWidth / 2 + 4 * unit,
          view.right - label.displayWidth / 2 - 4 * unit);
        label.y = Phaser.Math.Clamp(label.y, topEdge + label.displayHeight / 2,
          view.bottom - label.displayHeight / 2 - 4 * unit);
        return !observing || !this.cullBehindHud(label, view, unit);
      });
      resolveLabelOverlaps(active, 3 * unit, topEdge);
      if (observing) {
        for (const label of active) this.cullBehindHud(label, view, unit);
        this.wiring.finishLeaders(this.civicDisplays, AUGUST_DISPLAYS, unit);
      }
    }
    const bar = this.actionProgressBar.clear().setVisible(this.prompt.visible &&
      (progress.extractionSeconds !== null || access !== null));
    if (bar.visible) {
      const fraction = access ? access.seconds / terminalAccessSeconds(access.action, access.withClue)
        : (progress.extractionSeconds ?? 0) / progress.latchDuration;
      const width = this.prompt.labelWidth;
      bar.setScale(unit).setPosition(this.prompt.x, this.prompt.y + this.prompt.labelHeight * unit / 2)
        .fillStyle(WORLD_LABEL_COLOR.background, .92).fillRect(-width / 2, 0, width, 4)
        .fillStyle(access ? 0x67c3d6 : WORLD_LABEL_COLOR.amberLine, 1)
        .fillRect(-width / 2, 0, width * Phaser.Math.Clamp(fraction, 0, 1), 3);
    }
    this.drawStreetPointer(observing, serviceGapOpen);
  }

  private publish(): void {
    if (this.menuPreview || !this.runtime.getRun()?.hidzuEpisode) return;
    this.lastFeedback = this.model.feedback;
    this.runtime.onEpisodeCheckpoint(this.model);
  }
  private cullBehindHud(label: WorldLabel, view: Phaser.Geom.Rectangle, worldPerCssPx: number): boolean {
    const box = label.occupiedBox();
    const hidden = box.left < view.left + 310 * worldPerCssPx && box.bottom > view.bottom - 210 * worldPerCssPx;
    if (hidden) label.setVisible(false);
    return hidden;
  }
  private eveningConditions(run = this.runtime.getRun()){
    return {
      medkitsReturned: Boolean(run?.completion.medkitsReturned),
      needleActive:Boolean(run&&level0Available('needle.active',run.worldClock.currentMinute)),
      serviceGapOpen:Boolean(run&&level0Available('route.service_gap',run.worldClock.currentMinute)&&level0ContactPassed(run,'naila')),
    };
  }
  private playOperationSounds(before: HidzuEpisodeState, after: HidzuEpisodeState): void {
    if (after.zone !== before.zone) playLevel0Sample('door-transition', .34);
    if (after.warehouse.breakerUses > before.warehouse.breakerUses) playLevel0Sample('breaker-clunk', .44);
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
