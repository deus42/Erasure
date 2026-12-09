import { WAREHOUSE_OCCLUDERS } from '../episode/warehouseGeometry';
import type { EpisodeZoneId } from '../episode/zoneRegistry';
import { WAREHOUSE_CONTROLS, WAREHOUSE_FIXTURES, createWarehouseDevices, warehouseLightTint } from './warehouseScenery';
import { AUGUST_DISPLAYS, AUGUST_PLATE, AUGUST_POST, CAFE_AMBIENCE_ANCHOR, CAFE_SHUTTER_ORIGIN, SAFEHOUSE_DOOR_ORIGIN, SAFEHOUSE_DOOR_PIN, SAFEHOUSE_DOOR_LABEL, fromPlate, isUnderStreetShelter, toPlate, toPlateInto } from '../episode/augustGeometry';
import { contactShadow, createAugustDevices, createAugustOccluders, PROP_SCALE, preloadAugustProps, terminalScreen } from './augustScenery';
import { actorLightTint, createAugustAtmosphere, type AtmosphereUpdateOptions, type GateBeaconMode } from './augustAtmosphere';
import { cafeStateAt, resetStreetLife, stepStreetLife, type StreetDeparture, type StreetLifeReactions } from '../city/streetLife';
import { EVENING, level0Available, level0ContactPassed } from '../episode/eveningTimetable';
import { DEVICE_NAMES, isDeviceId, operationKnownMarkers, operationTime, type KnownMarker } from '../episode/hidzuKnowledge';
import { level0EndingOf, type Level0Ending } from '../episode/endings';
import { currentStep } from '../episode/currentStep';
import { resolveLabelOverlaps, WorldLabel, WORLD_LABEL_COLOR } from './worldLabels';
import { civicDisplayLines, CIVIC_STATUS_COPY } from './civicDisplayCopy';
import { SightCone } from './visionCones';
import { StreetPointer } from './streetPointer';
import { STREET_CURSOR_DEFAULT, type StreetCursorMode } from './streetCursors';
import { ObservationWiring } from './observationWiring';
import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import { LOGISTICS_CAMERAS, zoneCameraPoses } from '../episode/hidzuNetwork';
import { Level0ThresholdAmbience, type AmbienceFrameInput } from '../audio/thresholdAmbience';
import { LEVEL0_SILENT_CLOCK_JUMP_EVENT, streetStageAt } from '../city/streetMoments';
import { playLevel0Sample, primeLevel0AudioCues, stopLevel0WorldShots } from '../../feedback/audioCues';
import { createHidzuOperation, isWarehouseDoor, nearestOperationAnchor, operationAnchorPresent, operationClear, operationTier,
  OPERATION_CHOICE, OPERATION_ANCHORS, operationNear, operationInteractionRadius, type OperationAnchor } from '../episode/hidzuOperation';
import Phaser from 'phaser';
import type { WorldPoint } from '../layout/types';
import { reachedStreetDeparture } from '../runtime/safehouse';
import type { Level0RunState } from '../runtime/types';
import {
  toggleStreetEquipment, umbrellaShieldsFromCameras,
  activeSecurity, stepHidzuEpisode, episodeActiveGuardPose, zoneWalkable, zoneCameraDisabled, guardSightRange, guardSeesPlayer,
  EPISODE_CONTACT, EPISODE_SECURITY, EPISODE_TRANSIT,
  type EpisodeSecurity, type HidzuEpisodeState, LATCH_SECONDS, SIGHT_RANGE, terminalAccessSeconds,
} from '../episode/hidzuEpisode';
import { TACTICAL_COMMAND_EVENT, type TacticalCommand } from '../episode/steering';
import { HERO_CROUCH_HEIGHT_RATIO, HERO_SPRITE_ROWS, UNTAGGED_CAST_MANIFEST as CAST } from '../../../content/characters/spriteManifest';

type CastSheet = keyof typeof CAST.sheets;
enum Facing { SW, SE, NW, NE }
const CROWD_SHEETS = ['passerbyA', 'passerbyB', 'passerbyA', 'cafeGuest'] as const;
const FIRST_CROWD_SHADOW = 7;
// A click should carry the hero onto the doorstep, past the vending machine's interaction radius.
const clickArrivalRadius = (id: OperationAnchor): number => id === 'safehouse' ? .22 : operationInteractionRadius(id);
const WALK_ROWS = [1, 0, 2, 0] as const;
const CROUCH_WALK_ROWS = [
  HERO_SPRITE_ROWS.crouchStrideA, HERO_SPRITE_ROWS.crouch, HERO_SPRITE_ROWS.crouchStrideB, HERO_SPRITE_ROWS.crouch,
] as const;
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
const MAX_ZOOM_OVER_FIT = 1.44;
const DEFAULT_ZOOM_OVER_FIT = 1.30;
const WAREHOUSE_ZOOM_OVER_FIT = 1.20;
const MENU_ZOOM_OVER_FIT = 1.22;
const MENU_CAFE_FOCUS = { x: 740, y: 480 };
const STREET_KEYS = 'W,A,S,D,E,O,UP,LEFT,DOWN,RIGHT';
// Share of the view height between the hero's feet and the screen centre (feet sit about 59% down).
const HERO_FRAMING_BIAS = 0.09;
// World units within which a nearby place or person is named without Observation.
const LABEL_NEAR_RADIUS = 2.2;
const REGISTRY_COPY = {
  hero: 'registry.hero', brant: 'registry.brant', lira: 'registry.lira', naila: 'registry.naila',
  patrol: 'registry.security', gate: 'registry.security', commuter: 'registry.commuter',
} as const satisfies Record<string, Level0DialogueLineId>;
type RegistryActor = keyof typeof REGISTRY_COPY;
export interface HidzuSceneRuntime {
  getRun(): Level0RunState | null;
  getSceneRevision?(): number;
  isMenuPreview(): boolean;
  isTitleMenu?(): boolean;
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
  private titleMenu = true;
  private readonly manifest = AUGUST_PLATE;
  private lookAngles = new Map<IdleNpc, number>();
  private hero!:Phaser.GameObjects.Sprite;
  private umbrella!: Phaser.GameObjects.Image;
  private coverBadge!: WorldLabel;
  private investigationBadge!: WorldLabel;
  private suspicionBadge!: WorldLabel;
  private guardRing!: Phaser.GameObjects.Ellipse;
  private prevGuardMode: EpisodeSecurity['mode'] = 'patrol';
  private prevSuspicion = 0;
  private investigateAt = -Infinity;
  private suspicionAt = -Infinity;
  private carriedCase!: Phaser.GameObjects.Image;
  private interactPoseUntil = 0;
  private interactFacing: Facing | null = null;
  private transitioningZone = false;
  private renderedZone?: EpisodeZoneId;
  private scenery!: Record<EpisodeZoneId, Phaser.GameObjects.Group>;
  private fixtures: { id: OperationAnchor; object: Phaser.GameObjects.Zone }[] = [];
  private warehouseDevices!: ReturnType<typeof createWarehouseDevices>;
  private warehouseArchitecture: ReturnType<typeof createAugustOccluders> = [];
  private population = resetStreetLife(EVENING.start);
  private readonly crowdReactions: StreetLifeReactions = {
    alertActive: false, onEdge: false, heroPosition: this.model.position, reducedMotion: this.reducedMotion,
  };
  private readonly atmosphereOptions: AtmosphereUpdateOptions = {};
  private shutters!: Phaser.GameObjects.Image;
  private readonly crowd: Phaser.GameObjects.Sprite[] = [];
  private readonly crowdTags: WorldLabel[] = [];
  private readonly projectedFoot = { x: 0, y: 0 };
  private readonly projectedFacing = { x: 0, y: 0 };
  private readonly rippleAt = new Float64Array(FIRST_CROWD_SHADOW + CROWD_SHEETS.length);
  private wasInsideSafehouse = false;
  private preDepartureSession: string | null = null;
  private lastStreetMinute: number = EVENING.start;

  private get districtAlert(): boolean {
    return this.model.suspicion > 0 || this.model.warehouse.emergencyExitSpillUntil > this.model.elapsed;
  }
  private get gateBeaconMode(): GateBeaconMode {
    if (this.districtAlert) return 'alert';
    return this.model.operation.borrowedNameState === 'traced_to_ban' ? 'audit' : 'normal';
  }
  private get walkerReactionCounts() {
    const walkers = this.population.walkers;
    return {
      hurryingWalkerCount: walkers.filter(w => w.active && w.hurrying).length,
      glancingWalkerCount: walkers.filter(w => w.active && w.glanceFacing !== null).length,
    };
  }
  get systemicReactions() {
    return {
      gateBeaconMode: this.gateBeaconMode,
      civicGlitchActive: this.atmosphere?.isCivicGlitchActive(this.time.now) ?? false,
      exteriorBlackout: this.model.zone === 'street' && this.model.warehouse.breakerBlackoutUntil > this.model.elapsed,
      exteriorBayLevel: this.atmosphere?.getExteriorBayLevel() ?? 1,
      ...this.walkerReactionCounts,
    } as const;
  }
  /** Snapshot for the existing development scene inspector. */
  get streetLife() {
    const run = this.menuPreview ? null : this.runtime.getRun();
    const { departures, walkers } = this.population;
    return {
      activeWalkerCount: walkers.filter(w => w.active).length,
      ...this.walkerReactionCounts,
      cafeShutterAlpha: this.shutters?.alpha ?? 0,
      guestStatus: departures.cafeGuest.status,
      departures: { brant: departures.brant.status, naila: departures.naila.status, commuter: departures.commuter.status },
      terracePauseAvailable: Boolean(run && operationAnchorPresent('terrace', run) && operationClear(run)),
    } as const;
  }
  private patrol!:Phaser.GameObjects.Sprite;
  private patrolMoving=false;
  private fixedGuard!:Phaser.GameObjects.Sprite;
  private civilian!:Phaser.GameObjects.Sprite;
  private lira!:Phaser.GameObjects.Sprite;
  private transit:Phaser.GameObjects.Sprite[]=[];
  private ring!:Phaser.GameObjects.Ellipse;
  private prompt!:WorldLabel;
  private actionProgressBar!: Phaser.GameObjects.Graphics;
  private cones: SightCone[] = [];
  // Labels, prompt and displays keep their CSS size at any zoom (dpr / camera.zoom).
  private dpr=1;
  private knownLabels=new Map<string,WorldLabel>();
  private readonly warehouseLabelView = new Phaser.Geom.Rectangle();
  private civicDisplays:WorldLabel[]=[];
  private registryTags = new Map<RegistryActor, WorldLabel>();
  private wiring!: ObservationWiring;
  private devices!: ReturnType<typeof createAugustDevices>;
  private atmosphere!: ReturnType<typeof createAugustAtmosphere>;
  private ambience!: Level0ThresholdAmbience;
  private silentClockTarget: number | null = null;
  private audioSessionId: string | null = null;
  private audioSceneRevision = -1;
  private readonly audioFrame: AmbienceFrameInput = {
    playerX: 0, playerY: 0, stage: 'evening', paused: true, needle: null,
    emitters: [
      { id: 'ambience.restaurant', ...CAFE_AMBIENCE_ANCHOR, radius: 6.2 },
      { id: 'ambience.workshop', ...OPERATION_ANCHORS.camera, radius: 4 },
      { id: 'ambience.apartment', ...OPERATION_ANCHORS.safehouse, radius: 3 },
    ],
  };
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
  private wasObserving = false;
  private observationZoom: Phaser.Tweens.Tween | null = null;
  private viewportInitialized=false;
  private endingId:Level0Ending['id']|null=null;
  private endingCameraReturn:WorldPoint|null=null;
  private endingCameraTarget:WorldPoint|null=null;
  private lastFeedback='';
  private lastFootstep=0;
  private lastPatrolRipple = 0;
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
    this.load.image('august:cafe-shutters', '/environment/august/props/cafe-shutters-' + density + '.png');
    this.load.image('august:safehouse-door', '/environment/august/props/safehouse-door-' + density + '.png');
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
    this.add.image(SAFEHOUSE_DOOR_ORIGIN.x, SAFEHOUSE_DOOR_ORIGIN.y, 'august:safehouse-door')
      .setOrigin(0).setScale(1 / density).setDepth(-9998);
    const shutterImage = this.textures.get('august:cafe-shutters').getSourceImage() as HTMLImageElement;
    this.shutters = this.add.image(CAFE_SHUTTER_ORIGIN.x, CAFE_SHUTTER_ORIGIN.y, 'august:cafe-shutters')
      .setOrigin(0).setScale(1 / density).setDepth(-9999).setAlpha(0);
    this.architecture = createAugustOccluders(this, source, density, undefined, 'august',
      { image: shutterImage, ...CAFE_SHUTTER_ORIGIN, density });
    this.devices = createAugustDevices(this);
    this.atmosphere = createAugustAtmosphere(this, this.reducedMotion);
    const street = this.add.group(this.children.getAll().slice(start));
    const roomStart = this.children.length;
    const warehouse = this.textures.get('episode:warehouse').getSourceImage() as HTMLImageElement;
    const roomDensity = warehouse.width / this.manifest.width;
    this.add.image(0, 0, 'episode:warehouse').setOrigin(0).setScale(1 / roomDensity).setDepth(-10000);
    this.warehouseArchitecture = createAugustOccluders(this, warehouse, roomDensity, WAREHOUSE_OCCLUDERS, 'warehouse');
    this.warehouseDevices = createWarehouseDevices(this, this.reducedMotion);
    this.scenery = { street, warehouse: this.add.group(this.children.getAll().slice(roomStart)) };
    this.dpr=1/this.scale.zoom;
    this.cones = [false, false, ...LOGISTICS_CAMERAS.map(() => true)].map(camera => new SightCone(this, camera));
    primeLevel0AudioCues();
    const onSilentJump = (event: Event) => {
      const minute = (event as CustomEvent<{ minute: number }>).detail?.minute;
      if (Number.isFinite(minute)) this.silentClockTarget = minute;
    };
    window.addEventListener(LEVEL0_SILENT_CLOCK_JUMP_EVENT, onSilentJump);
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
    this.suspicionBadge = new WorldLabel(this, 'prompt', this.dpr).setLabel('!', true).setDepth(3501).setVisible(false);
    this.guardRing = this.add.ellipse(0, 0, 32, 12).setVisible(false);
    this.patrol = this.actor('guard', .96);
    this.fixedGuard = this.actor('guardGate', .96);
    this.civilian = this.actor('ban', .94);
    this.lira = this.actor('lira', .94);
    this.transit = [this.actor('commuter', .92), this.actor('naila', .92)];
    for(const [actor,id] of [[this.lira,'lira'],[this.transit[1],'naila'],[this.civilian,'brant'],[this.fixedGuard,'gate']] as const){
      this.enableCastHitArea(actor);
      this.bindStreetTarget(actor, this.contactFoot(id), 'talk', () => this.approachContact(id));
    }
    this.enableCastHitArea(this.transit[0]);
    this.bindStreetTarget(this.transit[0], this.project(OPERATION_ANCHORS.blend), 'interact', () => this.approachContact('blend'));
    // Hit the painted faces and device controls. Pavement at their feet remains a ground click.
    const fixtures = [
      { id: 'terrace', pin: { x: 704, y: 456 }, width: 54, height: 40 },
      { id: 'safehouse', pin: SAFEHOUSE_DOOR_PIN, width: 42, height: 82 },
      { id: 'coffee', pin: { x: 426, y: 432 }, width: 38, height: 68 },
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
    for (const sheet of CROWD_SHEETS) {
      this.crowd.push(this.actor(sheet, .92));
      this.crowdTags.push(new WorldLabel(this, 'registry', this.dpr, 'valid').setDepth(3500).setAlpha(.60).setVisible(false));
    }
    this.shadows = Array.from({ length: FIRST_CROWD_SHADOW + this.crowd.length }, () => contactShadow(this));
    this.shadows[0].setDisplaySize(36, 16);
    // The hero keeps a quiet 1-pixel ring; places have no rings (GDR-UI-009).
    this.ring=this.add.ellipse(0,0,17,7).setStrokeStyle(1,WORLD_LABEL_COLOR.heroRing,WORLD_LABEL_COLOR.heroRingAlpha);
    this.prompt=new WorldLabel(this,'prompt',this.dpr).setDepth(4000).setVisible(false);
    this.prompt.setInteractive({ hitArea: new Phaser.Geom.Rectangle(), hitAreaCallback: Phaser.Geom.Rectangle.Contains });
    // At the safehouse door the prompt takes the place of its clickable lintel sign.
    this.bindStreetTarget(this.prompt, this.project(OPERATION_ANCHORS.safehouse), 'interact', () => this.approachContact('safehouse'));
    this.actionProgressBar = this.add.graphics().setDepth(4001).setVisible(false);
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
      this.wasObserving = this.runtime.isObservationActive();
      this.stopObservationZoom();
      this.cameras.main.setZoom(Phaser.Math.Clamp(this.cameras.main.zoom*(dy>0?.92:1.08),this.fitZoom,this.fitZoom*MAX_ZOOM_OVER_FIT));
      this.applyUiScale();
    });
    this.scale.on('resize',this.resize,this);this.resize();
    const release = () => {
      this.stopObservationZoom();
      window.removeEventListener(TACTICAL_COMMAND_EVENT, onCommand);
      window.removeEventListener(LEVEL0_SILENT_CLOCK_JUMP_EVENT, onSilentJump);
      this.events.off('shutdown', release);
      this.events.off('destroy', release);
      this.scale.off('resize', this.resize, this);
      this.hoverTargets.clear();
      this.resetDeviceFeedback();
      this.hoveredObject = null;
      this.pointerInside = false;
      for (const layer of [...this.architecture, ...this.warehouseArchitecture]) layer.dispose();
      this.crowd.length = this.crowdTags.length = this.fixtures.length = 0;
      this.streetPointer.destroy();
      this.ambience?.dispose();
    };
    // Returning to the React menu destroys the game directly, without a Phaser shutdown.
    this.events.once('shutdown', release);
    this.events.once('destroy', release);
    this.runtime.onSceneReady(true);
    this.syncRun(
      this.runtime.getRun(),
      this.runtime.isMenuPreview(),
      this.runtime.getSceneRevision?.() ?? 0,
      this.runtime.isTitleMenu?.() ?? !this.runtime.getRun(),
    );
  }

  public dispatchTacticalCommand(command: TacticalCommand): void {
    const run = this.runtime.getRun();
    if (this.transitioningZone || this.menuPreview || !run || level0EndingOf(run) || this.runtime.isMovementPaused() ||
        this.runtime.isObservationActive()) return;
    this.syncOperationModel(run.hidzuEpisode);
    if (this.model.progress.conversation || this.model.phase === 'captured' || this.model.phase === 'complete') return;
    const { tactical } = this.model;
    if (command === 'toggle-sneak' || command === 'toggle-umbrella') {
      this.model = toggleStreetEquipment(this.model, command);
      if (tactical.umbrellaOpen !== this.model.tactical.umbrellaOpen) {
        playLevel0Sample('umbrella-open', this.model.tactical.umbrellaOpen ? .36 : .20);
      }
      this.publish();
    }
  }

  syncRun(run: Level0RunState | null, menuPreview: boolean, sceneRevision = 0, titleMenu = !run): void {
    // Props may change while fonts and textures are loading. create() replays the latest pair.
    if (!this.controls) return;
    const sameAttemptMenuSwitch = Boolean(
      !titleMenu && !this.titleMenu && run && run.sessionId === this.audioSessionId &&
      sceneRevision === this.audioSceneRevision && menuPreview !== this.menuPreview &&
      run.worldClock.currentMinute >= (this.audioFrame.worldMinute ?? -Infinity)
    );
    const episode = menuPreview ? null : run?.hidzuEpisode;
    this.menuPreview = !episode;
    this.titleMenu = titleMenu;
    this.model = episode ?? createHidzuOperation();
    const minute = episode && run ? run.worldClock.currentMinute : EVENING.start;
    // First consultation creates a restart checkpoint mid-conversation and triggers syncRun.
    // The street stays live across that write, including a contact waiting for the reply to close.
    const checkpoint = Boolean(episode && run?.safehouse.operationAttemptBaselineCreated &&
      run.sessionId === this.preDepartureSession);
    this.preDepartureSession = episode && run && !run.safehouse.operationAttemptBaselineCreated ? run.sessionId : null;
    if (!this.ambience || (!checkpoint && !sameAttemptMenuSwitch)) {
      this.ambience?.dispose();
      this.ambience = new Level0ThresholdAmbience();
      this.silentClockTarget = null;
      this.audioSessionId = titleMenu ? null : (run?.sessionId ?? null);
      this.audioSceneRevision = titleMenu ? -1 : sceneRevision;
    }
    if (!checkpoint) {
      this.population = resetStreetLife(minute);
      this.wasInsideSafehouse = false;
      this.lastStreetMinute = minute;
      this.rippleAt.fill(this.time.now);
      this.renderedZone = undefined;
    }
    this.stopObservationZoom();
    this.wasObserving = false;
    this.resetDeviceFeedback();
    this.transitioningZone = false;
    this.cameras.main.resetFX();
    this.endingId = null;
    this.endingCameraReturn = null;
    this.endingCameraTarget = null;
    this.destination = null;
    this.pendingInteractAnchor = null;
    this.actionProgressBar.clear().setVisible(false);
    this.drag = null;
    this.hoveredObject = null;
    this.pointerInside = this.input.isOver;
    this.departureRequested = false;
    this.patrolMoving = false;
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
    if (this.menuPreview) {
      this.prompt.setVisible(false);
      this.wiring.hide();
      this.cones.forEach(cone => cone.hide());
      this.knownLabels.forEach(label => label.setVisible(false));
      this.registryTags.forEach(tag => tag.setVisible(false));
      this.civicDisplays.forEach(display => display.setVisible(false));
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
      if (this.transitioningZone || !pointer.leftButtonDown() || this.menuPreview || this.runtime.isMovementPaused() ||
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
    if (this.pointerInside && observing) {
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
  }

  private fixtureAvailable(id: OperationAnchor, run: Level0RunState): boolean {
    // The closed/used terrace still has a physical table to inspect.
    return id === 'terrace' ? run.hidzuEpisode?.zone === 'street' : operationAnchorPresent(id, run);
  }

  private approachContact(id:OperationAnchor):void{
    if(this.menuPreview || this.runtime.isMovementPaused())return;
    const run = this.runtime.getRun();
    const latest = run?.hidzuEpisode;
    if(!run || !this.fixtureAvailable(id, run) || !latest?.operation||latest.phase==='captured'||latest.phase==='complete')return;
    this.syncOperationModel(latest);
    const target=OPERATION_ANCHORS[id];
    if(!operationNear(this.model.position,target,clickArrivalRadius(id))){
      this.pendingInteractAnchor = id;
      this.moveTo(target, id === 'cache' || id === 'safehouse' ? .2 : .85, true);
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
    const relativeZoom = this.viewportInitialized ? camera.zoom / this.fitZoom : this.playZoom();
    camera.setViewport(0, 0, width, height);
    camera.setBounds(0, 0, this.manifest.width, this.manifest.height);
    this.fitZoom = Math.max(width / this.manifest.width, height / this.manifest.height);
    camera.setZoom(this.fitZoom * Phaser.Math.Clamp(relativeZoom, 1, MAX_ZOOM_OVER_FIT));
    if (this.menuPreview) this.moveEndingCamera(MENU_CAFE_FOCUS, true);
    else this.followHero(true);
    this.viewportInitialized = true;
    this.applyUiScale();
    if (this.endingCameraTarget) this.moveEndingCamera(this.endingCameraTarget, true);
  }
  private playZoom(): number {
    if (this.menuPreview) return MENU_ZOOM_OVER_FIT;
    return this.model.zone === 'warehouse' ? WAREHOUSE_ZOOM_OVER_FIT : DEFAULT_ZOOM_OVER_FIT;
  }

  private followHero(instant = false, dt = 0, foot = this.project(this.model.position)): void {
    const camera = this.cameras.main;
    const halfW = camera.displayWidth / 2, halfH = camera.displayHeight / 2;
    const bias = this.model.zone === 'warehouse' ? .04 : HERO_FRAMING_BIAS;
    const tx = Phaser.Math.Clamp(foot.x, halfW, this.manifest.width - halfW);
    const ty = Phaser.Math.Clamp(foot.y - camera.displayHeight * bias, halfH, this.manifest.height - halfH);
    const weight = instant || this.reducedMotion || dt <= 0 ? 1 : 1 - Math.exp(-9 * dt);
    camera.centerOn(Phaser.Math.Linear(camera.scrollX + camera.width / 2, tx, weight),
      Phaser.Math.Linear(camera.scrollY + camera.height / 2, ty, weight));
  }

  private stopObservationZoom(): void {
    this.observationZoom?.stop();
    this.observationZoom = null;
  }

  private setObserving(observing: boolean): void {
    if (observing === this.wasObserving) return;
    this.wasObserving = observing;
    this.stopObservationZoom();
    this.drag = null;
    const camera = this.cameras.main;
    const target = observing ? (this.model.zone === 'warehouse' ? 1 : 1.06) : this.playZoom();
    if (this.reducedMotion) {
      camera.setZoom(this.fitZoom * target);
      this.applyUiScale();
      if (!observing) this.followHero(true);
      return;
    }
    // Interpolate the ratio so a resize during the transition uses the new fit.
    this.observationZoom = this.tweens.addCounter({
      from: camera.zoom / this.fitZoom, to: target, duration: 280, ease: 'Sine.easeOut',
      onUpdate: tween => {
        camera.setZoom(this.fitZoom * tween.getValue()!);
        this.applyUiScale();
      },
      onComplete: () => { this.observationZoom = null; },
    });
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
    this.stopObservationZoom();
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
  /** Keep world labels at their CSS size on resize and zoom. */
  private applyUiScale():void{
    const s = this.dpr / this.cameras.main.zoom;
    this.prompt.setScale(s);
    this.coverBadge.setScale(s);
    this.investigationBadge.setScale(s * .88);
    this.suspicionBadge.setScale(s * .88);
    this.knownLabels.forEach(label=>label.setScale(s));
    this.civicDisplays.forEach((display,index)=>display.setScale(s).placeAt(AUGUST_DISPLAYS[index].bottom.x,AUGUST_DISPLAYS[index].bottom.y));
    this.ring.setStrokeStyle(s,WORLD_LABEL_COLOR.heroRing,WORLD_LABEL_COLOR.heroRingAlpha);
  }
  // A dialogue choice can commit between Phaser frames, before the next input.
  private syncOperationModel(latest = this.runtime.getRun()?.hidzuEpisode): void {
    if (this.menuPreview || !latest?.operation || latest.operation.revision === this.model.operation?.revision) return;
    const newDialogue = Boolean(latest.operation.node) && latest.operation.node !== this.model.operation?.node;
    this.playOperationSounds(this.model, latest);
    this.model = latest;
    if (newDialogue || latest.phase === 'captured' || latest.phase === 'complete') {
      this.pendingInteractAnchor = null;
      this.destination = null;
      Object.values(this.controls).forEach(key => key.reset());
    }
  }
  private updateAmbience(run: Level0RunState | null, paused: boolean): void {
    // Esc pause keeps the listener in the paused run; returning to the title screen plays clean title preview acoustics.
    const activeRun = this.titleMenu ? null : run;
    const model = this.menuPreview && activeRun?.hidzuEpisode ? activeRun.hidzuEpisode : this.model;
    const frame = this.audioFrame;
    const minute = activeRun?.worldClock.currentMinute ?? EVENING.start;
    const onStreet = model.zone === 'street';
    frame.playerX = model.position.x;
    frame.playerY = model.position.y;
    frame.worldMinute = activeRun?.worldClock.currentMinute;
    frame.stage = streetStageAt(minute);
    frame.paused = paused;
    frame.inWarehouse = model.zone === 'warehouse';
    frame.warehouseBlackout = model.warehouse.breakerBlackoutUntil > model.elapsed;
    frame.inSafehouse = model.operation.node === 'safehouse' || model.operation.node === 'departure';
    frame.needle = level0Available('needle.active', minute) ? model.operation.network.needlePosition : null;
    frame.cafeLevel = this.atmosphere.getCafeLevel();
    frame.paranoia = activeRun?.paranoia ?? 0;
    frame.latchActive = model.progress.extractionSeconds !== null;
    frame.umbrellaOpen = onStreet && model.tactical.umbrellaOpen;
    frame.underShelter = onStreet && isUnderStreetShelter(model.position);
    frame.silentJump = this.silentClockTarget !== null && minute >= this.silentClockTarget - 1e-6;
    if (frame.silentJump) this.silentClockTarget = null;
    this.ambience.updateFrame(frame);
  }

  update(time:number,delta:number):void{
    if(!this.controls)return;
    const currentRun = this.runtime.getRun();
    const run = this.menuPreview ? null : currentRun;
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
    const minute = run?.worldClock.currentMinute ?? EVENING.start;
    const node = this.model.operation.node;
    const safehouse = node === 'safehouse' || node === 'departure';
    const paused = !this.menuPreview && (this.runtime.isMovementPaused() || this.transitioningZone);
    const skippedInside = minute > this.lastStreetMinute + 1 && run?.safehouse.insideBoundary === true;
    const indoors = this.model.zone === 'warehouse' || safehouse || this.wasInsideSafehouse || skippedInside;
    this.crowdReactions.alertActive = !this.menuPreview && !indoors && this.districtAlert;
    this.crowdReactions.onEdge = run !== null && operationTier(run) === 'on_edge';
    this.crowdReactions.heroPosition = this.model.position;
    stepStreetLife(this.population, minute, paused ? 0 : delta / 1000, indoors, node, this.crowdReactions);
    this.lastStreetMinute = minute;
    this.wasInsideSafehouse = safehouse;
    const ending = run && level0EndingOf(run);
    this.updateAmbience(currentRun, !run || paused);
    const x=Number(this.controls.D.isDown||this.controls.RIGHT.isDown)-Number(this.controls.A.isDown||this.controls.LEFT.isDown);
    const y=Number(this.controls.S.isDown||this.controls.DOWN.isDown)-Number(this.controls.W.isDown||this.controls.UP.isDown);
    if (x || y || ending || this.model.progress.conversation ||
        this.model.phase === 'captured' || this.model.phase === 'complete') {
      this.destination = null;
      this.pendingInteractAnchor = null;
    }
    if(this.transitioningZone || !run || this.runtime.isMovementPaused()){this.patrolMoving=false;this.present(false);return;}
    if (this.pendingInteractAnchor && !this.fixtureAvailable(this.pendingInteractAnchor, run)) {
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
    } else if (anchor && operationNear(next.position, OPERATION_ANCHORS[anchor], clickArrivalRadius(anchor))) {
      this.interactWithAnchor(anchor);
      // React publishes the new dialogue back to the scene on its next render.
      // A second checkpoint in this frame could overwrite it with the walking state.
      return;
    } else if (this.destination && !moved && Math.hypot(input.x, input.y) > .2) {
      this.blockedMovement();
    }
    this.present(moved, Math.min(delta, 50) / 1000);
    const sneaking = this.model.tactical.stance === 'sneak';
    if (moved && time - this.lastFootstep > (sneaking ? 580 : 410)) {
      this.lastFootstep = time;
      if (this.model.zone === 'street') this.atmosphere.spawnFootRipple(this.hero.x, this.hero.depth, sneaking);
      const steps = this.model.zone === 'warehouse' ? ['footstep-dry-1', 'footstep-dry-2', 'footstep-dry-3'] as const : ['footstep-wet-1', 'footstep-wet-2', 'footstep-wet-3'] as const;
      playLevel0Sample(steps[this.stepIndex++ % steps.length], sneaking ? .11 : .22);
    }
    if (this.model.zone === 'street' && this.patrolMoving && time - this.lastPatrolRipple >= 480) {
      this.lastPatrolRipple = time;
      this.atmosphere.spawnFootRipple(this.patrol.x, this.patrol.depth, true);
    }
    this.checkpointMs+=delta;
    if(this.checkpointMs>150||this.lastFeedback!==this.model.feedback){this.publish();this.checkpointMs=0;}
  }
  private walkingDirection(facing: WorldPoint): Facing {
    const p = toPlateInto(facing, this.projectedFacing);
    return frameDirection(p.x - this.manifest.origin.x, p.y - this.manifest.origin.y);
  }

  private resetDeviceFeedback(): void {
    this.interactPoseUntil = 0;
    this.interactFacing = null;
    this.warehouseDevices.reset();
  }

  private faceDevice(id: 'cache' | 'camera' | 'breaker', foot: WorldPoint): Facing {
    const face = id === 'camera' ? terminalScreen : WAREHOUSE_CONTROLS[id];
    return frameDirection(face.x - foot.x, face.y - foot.y);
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
    index: number, poseRow?: number): void {
    const standingWalk = walking && poseRow === undefined;
    const row = standingWalk ? WALK_ROWS[Math.floor(this.model.elapsed * 7.2) % WALK_ROWS.length] : (poseRow ?? 0);
    const frame = Number(sprite.texture.firstFrame) + row * 4 + direction;
    if (Number(sprite.frame.name) !== frame) sprite.setFrame(frame);
    const wave = walking || this.reducedMotion ? 0
      : Math.sin(this.time.now * (.0021 + index * .00011) + index * 2.1);
    const base = sprite.getData('baseScale') as number;
    const lift = standingWalk && row && !this.reducedMotion ? 1.2 : 0;
    const shadow = this.shadows[index];
    const indoor = this.model.zone === 'warehouse';
    const blackout = indoor && this.model.warehouse.breakerBlackoutUntil > this.model.elapsed;
    let tint = indoor ? warehouseLightTint(ground, blackout) : actorLightTint(ground, this.atmosphere.getCafeLevel());
    // Preserve the local lamp spill while cooling the moving officer's uniform.
    if (sprite === this.patrol) {
      const red = Math.round(((tint >> 16) & 255) * .89);
      const green = Math.round(((tint >> 8) & 255) * .95);
      tint = (red << 16) | (green << 8) | (tint & 255);
    }
    if (sprite === this.crowd[2]) tint = (Math.round((tint >> 16) * .87) << 16) | (tint & 0x00ffff);
    if (sprite.tintTopLeft !== tint) sprite.setTint(tint);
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
    if (!this.reducedMotion && !attentive && (id === 'lira' || id === 'ban' || id === 'naila')) {
      // A slow shift of weight as the prop comes up; boots keep their ground depth.
      const beat = Math.max(0, clock % period - look.rest) / look.action;
      sprite.x += .7 * Math.sin(Math.PI * beat);
    }
  }

  private movingStreetPose(sprite: Phaser.GameObjects.Sprite, index: number,
    actor: Pick<StreetDeparture, 'position' | 'facing' | 'progress' | 'edgeAlpha'>, gaitSheet: boolean,
    glanceFacing: WorldPoint | null = null, hurrying = false): void {
    const foot = toPlateInto(actor.position, this.projectedFoot);
    const beat = actor.progress * (hurrying && !this.reducedMotion ? 6 : 4.8) + index;
    const row = gaitSheet ? WALK_ROWS[Math.floor(beat) % WALK_ROWS.length] : 0;
    const facing = !this.reducedMotion && glanceFacing ? glanceFacing : actor.facing;
    this.pose(sprite, foot, this.walkingDirection(facing), true, index, row);
    if (!this.reducedMotion) {
      sprite.x += Math.sin(beat * Math.PI / 2) * .8;
      sprite.y -= Math.abs(Math.sin(beat * Math.PI / 2)) * 1.4;
    }
    sprite.setAlpha(actor.edgeAlpha);
    this.shadows[index].setAlpha(actor.edgeAlpha);
    if (!this.reducedMotion && !this.runtime.isMovementPaused() && this.time.now - this.rippleAt[index] >= 480) {
      this.atmosphere.spawnFootRipple(foot.x, foot.y, true);
      this.rippleAt[index] = this.time.now;
    }
  }

  private presentContact(id: 'brant' | 'commuter' | 'naila', sprite: Phaser.GameObjects.Sprite,
    index: number, onEdge: boolean): void {
    const actor = this.population.departures[id];
    this.presentIdleNpc(id === 'brant' ? 'ban' : id, sprite, index, actor.status === 'present', onEdge);
    if (actor.status === 'present') {
      sprite.setAlpha(1);
      this.shadows[index].setAlpha(1);
    } else if (actor.status === 'departing' && this.model.zone === 'street') {
      sprite.setVisible(true);
      this.shadows[index].setVisible(true);
      this.movingStreetPose(sprite, index, actor, false);
    }
  }

  private presentStreetCrowd(observing: boolean, uk: boolean): void {
    const { walkers, departures } = this.population;
    const unit = this.dpr / this.cameras.main.zoom;
    for (let i = 0; i < this.crowd.length; i++) {
      const guest = i === walkers.length;
      const actor = guest ? departures.cafeGuest : walkers[i];
      const seated = guest && departures.cafeGuest.status === 'present';
      const visible = this.model.zone === 'street' && (guest ? departures.cafeGuest.status !== 'departed' : walkers[i].active);
      const sprite = this.crowd[i], shadowIndex = FIRST_CROWD_SHADOW + i, tag = this.crowdTags[i];
      sprite.setVisible(visible);
      this.shadows[shadowIndex].setVisible(visible);
      tag.setVisible(visible && observing && actor.edgeAlpha > 0);
      if (!visible) continue;
      if (guest) {
        const texture = seated ? 'untagged:cafeGuest' : 'untagged:passerbyA';
        if (sprite.texture.key !== texture) sprite.setTexture(texture);
      }
      if (seated) {
        const row = !this.reducedMotion && this.time.now % 8400 > 6640 ? 1 : 0;
        this.pose(sprite, toPlateInto(actor.position, this.projectedFoot), Facing.SE, false, shadowIndex, row);
        sprite.setAlpha(1);
        this.shadows[shadowIndex].setAlpha(1);
      } else {
        const walker = walkers[i];
        this.movingStreetPose(sprite, shadowIndex, actor, true, walker?.glanceFacing, walker?.hurrying);
      }
      if (tag.visible) tag.setScale(unit).setAlpha(.60 * actor.edgeAlpha)
        .setLabel(dialogueLine(guest ? 'registry.patron' : 'registry.passerby', uk))
        .placeAt(sprite.x, sprite.depth - sprite.scaleY * (seated ? 168 : 236) - 3 * unit);
    }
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
      const contactPresent = (id !== 'brant' && id !== 'naila' && id !== 'commuter') ||
        this.population.departures[id].status === 'present';
      const visible = present && contactPresent && !ended && (observing || (id === 'hero' && !umbrellaShieldsFromCameras(this.model) &&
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
      this.model = { ...this.model, feedback: 'operation.first_tag', operation: { ...operation, untaggedCueShown: true } };
      this.publish();
    }
  }
  private presentGuardTelegraph(security: EpisodeSecurity, visible: boolean): void {
    const now = this.time.now;
    const suspicion = this.model.suspicion;
    if (visible && security.mode === 'investigate' && this.prevGuardMode !== 'investigate') this.investigateAt = now;
    if (visible && suspicion > 0 && this.prevSuspicion === 0) this.suspicionAt = now;
    this.prevGuardMode = security.mode;
    this.prevSuspicion = suspicion;
    const investigating = security.mode === 'investigate' && (suspicion === 0 || security.lastReportBeforeSound !== undefined);
    const headY = this.patrol.y - this.manifest.humanHeightPx;
    const pop = this.reducedMotion ? 0 : Math.max(0, 1 - (now - this.investigateAt) / 220);
    this.investigationBadge.setVisible(visible && investigating)
      .setScale(.88 * this.dpr / this.cameras.main.zoom * (1 + .18 * pop * pop)).placeAt(this.patrol.x, headY);
    this.suspicionBadge.setVisible(visible && !investigating && now - this.suspicionAt < 520)
      .placeAt(this.patrol.x, headY);

    const alert = this.suspicionAt >= this.investigateAt;
    const age = now - (alert ? this.suspicionAt : this.investigateAt);
    const t = age / (alert ? 540 : 500);
    this.guardRing.setVisible(visible && !this.reducedMotion && t < 1);
    if (this.guardRing.visible) {
      this.guardRing.setPosition(this.patrol.x, this.patrol.depth).setDepth(this.patrol.depth - .08)
        .setStrokeStyle(1.25, alert ? 0xff7f5c : 0xeaa243).setAlpha(.72 * (1 - t)).setScale(.35 + .9 * t);
    }
  }

  private present(moving:boolean, dt = 0):void{
    const currentRun = this.menuPreview ? null : this.runtime.getRun();
    const ending=currentRun?level0EndingOf(currentRun):null;
    const indoors = this.model.zone === 'warehouse';
    const blackout = indoors && this.model.warehouse.breakerBlackoutUntil > this.model.elapsed;
    const exteriorBlackout = !indoors && this.model.warehouse.breakerBlackoutUntil > this.model.elapsed;
    const observing = Boolean(currentRun && !ending && this.runtime.isObservationActive());
    const p = this.project(this.model.position);
    if (this.renderedZone !== this.model.zone) {
      this.renderedZone = this.model.zone;
      this.scenery.street.setVisible(!indoors);
      this.scenery.warehouse.setVisible(indoors);
      this.hoveredObject = null;
      this.hoverAccess = -1;
      this.stopObservationZoom();
      this.wasObserving = false;
      this.prevGuardMode = activeSecurity(this.model).mode;
      this.prevSuspicion = this.model.suspicion;
      this.investigateAt = this.suspicionAt = -Infinity;
      this.lastFootstep = this.lastPatrolRipple = this.time.now;
      this.atmosphere.reset();
      this.atmosphere.snapExteriorBlackout(exteriorBlackout);
      this.atmosphere.snapCurfewCafeDim(cafeStateAt(currentRun?.worldClock.currentMinute ?? EVENING.start) === 'shuttersClosed');
      this.cameras.main.setZoom(this.fitZoom * this.playZoom());
      this.applyUiScale();
      if (this.menuPreview) this.moveEndingCamera(MENU_CAFE_FOCUS, true);
      else this.followHero(true, 0, p);
    } else if (!observing && !ending && !this.menuPreview && dt > 0) {
      this.followHero(false, dt, p);
    }
    if (!ending) this.setObserving(observing);
    for (const { id, object } of this.fixtures) {
      const active = Boolean(currentRun && this.fixtureAvailable(id, currentRun));
      object.setVisible(active);
      object.input!.enabled = active;
    }
    const { needleActive, serviceGapOpen } = this.eveningConditions(currentRun);
    if (!indoors) {
      this.atmosphere.setCurfewCafeDim(cafeStateAt(currentRun?.worldClock.currentMinute ?? EVENING.start) === 'shuttersClosed');
      this.atmosphereOptions.gateBeaconMode = this.gateBeaconMode;
      this.atmosphereOptions.exteriorBlackout = exteriorBlackout;
      this.atmosphere.update(this.time.now, needleActive, this.atmosphereOptions);
      this.shutters.setAlpha(1 - this.atmosphere.getCafeLevel());
      for (const layer of this.architecture) layer.setCurfewAlpha(this.shutters.alpha);
    }
    this.presentEndingCamera(ending);
    const { progress, operation } = this.model;
    const activeDevice = progress.extractionSeconds !== null ? 'cache' : operation.terminalAccess !== null ? 'camera' : null;
    const interacting = activeDevice !== null || (!this.menuPreview && this.time.now < this.interactPoseUntil);
    const sneaking = !interacting && this.model.tactical.stance === 'sneak';
    let direction = this.walkingDirection(this.model.facing);
    if (activeDevice) direction = this.faceDevice(activeDevice, p);
    else if (interacting && this.interactFacing !== null) direction = this.interactFacing;
    let row: number | undefined;
    if (interacting) row = HERO_SPRITE_ROWS.interact;
    if (sneaking) {
      row = moving ? CROUCH_WALK_ROWS[Math.floor(this.model.elapsed * 5.4) % CROUCH_WALK_ROWS.length] : HERO_SPRITE_ROWS.crouch;
    }
    this.pose(this.hero, p, direction, !interacting && moving, 0, row);
    if (interacting && !this.reducedMotion) {
      const base = this.hero.getData('baseScale') as number;
      this.hero.setScale(base, base * (1 + .008 * Math.sin(this.time.now * .006)));
    } else if (sneaking && row !== HERO_SPRITE_ROWS.crouch && !this.reducedMotion) {
      this.hero.y += .9;
    }
    this.umbrella.setVisible(!this.menuPreview && this.model.tactical.umbrellaOpen);
    if (this.umbrella.visible) {
      const sway = moving && !this.reducedMotion ? Math.sin(this.model.elapsed * 11) : 0;
      const headHeight = this.manifest.humanHeightPx * .86 * (sneaking ? HERO_CROUCH_HEIGHT_RATIO : 1);
      this.umbrella.setPosition(p.x + 3, this.hero.y - headHeight - 1.4 * sway)
        .setAngle(2 * sway).setTint(actorLightTint(p, this.atmosphere.getCafeLevel())).setDepth(this.hero.depth + .2);
    }
    this.carriedCase.setVisible(Boolean(currentRun && this.model.operation.medkits && !currentRun.completion.medkitsReturned));
    if (this.carriedCase.visible) {
      const bob = moving && !this.reducedMotion ? Math.sin(this.model.elapsed * 11) * 1.4 : 0;
      const hand = direction === Facing.SW || direction === Facing.NW ? -11 : 11;
      this.carriedCase.setPosition(p.x + hand, this.hero.y - (sneaking ? 19 : 24) - bob)
        .setTint(this.hero.tintTopLeft).setDepth(this.hero.depth + .15);
    }
    const guard=episodeActiveGuardPose(this.model);
    this.pose(this.patrol, this.project(guard.position), this.walkingDirection(guard.facing), this.patrolMoving, 1);
    const onEdge = !this.reducedMotion && currentRun !== null && operationTier(currentRun) === 'on_edge';
    this.presentIdleNpc('gate', this.fixedGuard, 2, true, onEdge);
    this.presentContact('brant', this.civilian, 3, onEdge);
    this.presentContact('commuter', this.transit[0], 4, onEdge);
    this.presentContact('naila', this.transit[1], 5, onEdge);
    this.presentIdleNpc('lira', this.lira, 6, true, false);
    this.presentStreetCrowd(observing, this.runtime.getLocale() === 'uk');
    if (indoors) {
      this.warehouseDevices.update(this.model.elapsed, blackout, operation.cameraUntil > this.model.elapsed, this.carriedCase);
    } else {
      this.devices.update(this.model, needleActive, this.time.now, this.reducedMotion, this.atmosphere.getExteriorBayLevel());
    }
    const architecture = indoors ? this.warehouseArchitecture : this.architecture;
    for (const layer of architecture) layer.update(p, this.manifest.humanHeightPx);
    this.ring.setPosition(p.x,p.y).setDepth(this.hero.depth-.05).setVisible(Boolean(currentRun));
    this.coverBadge.setVisible(Boolean(currentRun && !ending && this.model.tactical.inCover &&
      !this.runtime.isObservationActive() && !this.model.progress.conversation));
    if (this.coverBadge.visible) {
      this.coverBadge.setLabel(this.runtime.getLocale() === 'uk' ? 'В УКРИТТІ' : 'IN COVER')
        .placeAt(p.x, p.y + this.coverBadge.displayHeight + 4);
    }
    const security = activeSecurity(this.model);
    this.presentGuardTelegraph(security, Boolean(currentRun && !ending && this.patrol.visible));
    if (!currentRun) return;
    const uk=this.runtime.getLocale()==='uk';let label='';
    this.presentRegistry(currentRun, observing, uk, Boolean(ending));
    if(this.model.suspicion>0&&this.model.phase!=='captured')label=(activeSecurity(this.model).mode==='investigate' && !this.model.progress?.directlyObserved ? (uk?'Перевіряє останнє місце · ':'Checking last sighting · ') : (uk?'Увага охорони: ':'Guard attention: '))+Math.ceil(this.model.suspicion)+'%';
    if(this.model.phase==='captured')label=uk?'E · Повторити':'E · Retry encounter';
    if(this.model.phase==='complete')label=uk?'E · Підсумок':'E · Review outcome';
    let promptSide = 0;
    const anchor = nearestOperationAnchor(currentRun, this.model.position);
    if(this.model.operation){
      if (anchor === 'gate') promptSide = 1;
      if (anchor === 'camera' || anchor === 'cache') promptSide = -1;
      // The interaction prompt names the contact unless Observation already shows their registry tag.
      const contact=anchor==='lira'||anchor==='naila'||anchor==='brant';
      const named=contact&&this.registryTags.get(anchor)?.visible;
      if (anchor === 'terrace') label = 'E · ' + dialogueLine('terrace.prompt', uk);
      else if(anchor)label=`E · ${isDeviceId(anchor) ? DEVICE_NAMES[anchor][uk ? 1 : 0] : contact?(named?(uk?'Говорити':'Talk'):anchor==='lira'?(uk?'Ліра':'Lira'):anchor==='naila'?(uk?'Найла':'Naila'):(uk?'Бан':'Ban')):anchor==='safehouse'?(uk?'Увійти у сховок':'Enter safehouse'):anchor==='camera'?(uk?'Камери логістики':'Logistics cameras'):anchor==='coffee'?(uk?'Кава з автомата':'Vending coffee'):anchor==='shrine'?(uk?'Святилище':'Street shrine'):anchor==='blend'?(uk?'Черга / злиття':'Queue / blend'):(uk?'Перевірка доставки':'Delivery verification')}`;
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
    const showVision = !ending && !this.menuPreview;
    const alert = this.model.suspicion > 0;
    const streetAlarm = !indoors && this.model.warehouse.emergencyExitSpillUntil > this.model.elapsed;
    const mode = alert || streetAlarm ? 'alert' : observing ? 'observing' : 'ambient';
    const pulse = mode === 'alert' && !this.reducedMotion ? 1 + .1 * Math.sin(this.model.elapsed * 5) : 1;
    this.cones[0].draw(guard.position, guard.facing, showVision, mode, this.model.zone, guardSightRange(this.model.tactical), pulse);
    this.cones[1].draw(EPISODE_SECURITY, AUGUST_POST.publicFacing, showVision && !indoors, mode, 'street', SIGHT_RANGE, pulse);
    if (indoors) this.cones[3].hide();
    zoneCameraPoses(this.model.zone, this.model.elapsed).forEach((camera, i) => {
      const known = operation.network.discoveredCameraIds.includes(camera.id) || currentRun.contacts.naila.consulted;
      const live = !zoneCameraDisabled(this.model);
      this.cones[2 + i].draw(camera.position, camera.facing,
        showVision && live && (indoors || observing || alert || known || this.model.position.x > .2), mode, this.model.zone, camera.range, pulse);
    });
    this.knownLabels.forEach(label=>label.setVisible(false));
    const camera = this.cameras.main;
    const unit = this.dpr / camera.zoom;
    if (indoors && !observing) {
      // worldView still describes the previous render when followHero snaps to the receiving bay.
      this.warehouseLabelView.setTo(camera.scrollX + (camera.width - camera.displayWidth) / 2,
        camera.scrollY + (camera.height - camera.displayHeight) / 2, camera.displayWidth, camera.displayHeight);
    }
    const targets: readonly string[] = currentStep(currentRun, uk).targets;
    if(!ending && currentRun.hidzuEpisode?.operation){
      const op=currentRun.hidzuEpisode.operation;
      const markers = operationKnownMarkers(currentRun, uk);
      if (!indoors && targets.includes('gate') && !observing) {
        markers.push({ id: 'gate', label: uk ? 'Пост' : 'Gate', position: OPERATION_ANCHORS.gate, exact: true });
      }
      const targetCover = targets.find(id => id.startsWith('hide.'));
      const promptAnchor = activeDevice ?? (this.prompt.visible ? anchor : undefined);
      const showPlace = ({ id, exact }: KnownMarker): boolean => {
        if (id.startsWith('hide.')) {
          return alert && !this.model.tactical.inCover && (!targetCover || id === targetCover);
        }
        const placeAnchor = id === 'camera-terminal' ? 'camera' : id === 'hidzu' && !exact ? 'gate' : id;
        return !id.startsWith('camera.') && placeAnchor !== promptAnchor;
      };
      const places = observing ? markers : markers.filter(showPlace);
      const nearbyPlaces = observing ? [] : places.filter(place => !targets.includes(place.id))
        .map(({ id, position }) => ({ id, distance: Math.hypot(position.x - this.model.position.x, position.y - this.model.position.y) }))
        .filter(place => place.distance <= LABEL_NEAR_RADIUS)
        .sort((a, b) => a.distance - b.distance);
      // One ambient label fits next to the objective. Under alert, give that slot to the nearest cover.
      const nearbyPlace = nearbyPlaces.find(place => place.id.startsWith('hide.')) ?? nearbyPlaces[0];
      for(const marker of places){
        if ((marker.id === 'brant' || marker.id === 'naila') && this.population.departures[marker.id].status !== 'present') continue;
        const target = targets.includes(marker.id);
        const nearby = marker.id === nearbyPlace?.id;
        const safehouseDoor = !indoors && marker.id === 'safehouse';
        if (!observing && !target && !nearby && !safehouseDoor) continue;
        if (observing && indoors && ['breaker', 'cache', 'manifest'].includes(marker.id)) continue;
        if (observing && marker.id === 'hidzu') continue;
        if ((!target || observing) && this.registryTags.get(marker.id as RegistryActor)?.visible) continue;
        if (safehouseDoor && this.prompt.input!.enabled && this.prompt.visible) continue;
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
        const groundMarker=isDeviceId(marker.id)||marker.id.startsWith('hide.')||(marker.id==='hidzu'&&marker.exact);
        const height=groundMarker?16:this.manifest.humanHeightPx;
        const name = target && !nearby && !observing && marker.id === 'hidzu' ? 'HIDZU' : marker.label;
        label.setLabel(name, target).placeAt(safehouseDoor ? SAFEHOUSE_DOOR_LABEL.x : point.x,
          safehouseDoor ? SAFEHOUSE_DOOR_LABEL.y : point.y - height).setVisible(true);
        if (indoors && !observing) {
          const drop = this.goalRibbonDrop(label, target, unit);
          if (drop > 0) {
            if (!target || !this.warehouseLabelView.contains(point.x, point.y) || drop > 44) {
              label.setVisible(false);
              continue;
            }
            label.y += drop * unit;
          }
        }
        if((marker.id==='lira'||marker.id==='naila'||marker.id==='brant')&&this.prompt.visible){
          const name=label.boxBounds(),prompt=this.prompt.boxBounds();
          if(name.left<prompt.right&&name.right>prompt.left&&name.top<prompt.bottom&&name.bottom>prompt.top)this.prompt.setX(name.right+8*this.dpr/this.cameras.main.zoom+this.prompt.displayWidth/2);
        }
      }
    }
    if (observing && currentRun) {
      this.wiring.draw({
        borrowedName: operation.borrowedNameState, looped: zoneCameraDisabled(this.model), indoors,
        pulse: this.reducedMotion ? 1 : 0.78 + 0.22 * Math.cos(this.time.now / 220),
        ukrainian: uk, unit, elapsed: this.model.elapsed,
      });
    } else {
      this.wiring.hide();
    }

    const showCivicDisplays = observing && !indoors && Boolean(operation);
    let displayAlpha = 1;
    if (showCivicDisplays && this.atmosphere.isCivicGlitchActive(this.time.now)) {
      displayAlpha = this.reducedMotion ? .85 : .65 + .35 * (Math.floor(this.time.now / 70) % 2);
    }
    for (let i = 0; i < this.civicDisplays.length; i++) {
      this.civicDisplays[i].setVisible(showCivicDisplays).setAlpha(displayAlpha);
    }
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
        { label: this.investigationBadge.visible ? this.investigationBadge : this.suspicionBadge, rank: 2 }, ...labelOrder,
        ...Array.from(this.registryTags.values(), label => ({ label, rank: 1 })),
        ...this.wiring.labels.map(label => ({ label, rank: 2 })),
        ...this.civicDisplays.map(label => ({ label, rank: 3 })),
      ].filter(entry => entry.label.visible).sort((a, b) => a.rank - b.rank).map(entry => entry.label);
      if (observing) for (const tag of this.crowdTags) if (tag.visible) stack.push(tag);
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
      } else if (indoors) {
        // The overlap solver can lift a previously clear label back into the ribbon.
        for (let i = 0; i < labelOrder.length; i++) {
          const { label, rank } = labelOrder[i];
          if (label.visible && this.goalRibbonDrop(label, rank === 1, unit) > 0) label.setVisible(false);
        }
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
  private goalRibbonDrop(label: WorldLabel, target: boolean, worldPerCssPx: number): number {
    const centerX = (label.x - this.warehouseLabelView.centerX) / worldPerCssPx;
    if (Math.abs(centerX) >= 330 + label.labelWidth / 2) return 0;
    // Plain targets draw a 12 px chevron with a 6 px gap above the text box.
    const top = (label.y - this.warehouseLabelView.top) / worldPerCssPx - label.labelHeight / 2 - (target ? 18 : 0);
    return top < 78 ? 82 - top : 0;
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
    if ((before.operation.cameraHistory === 'unused' && after.operation.cameraHistory !== 'unused') ||
        (before.operation.borrowedNameState !== 'wiped_clean' && after.operation.borrowedNameState === 'wiped_clean')) {
      this.atmosphere.triggerCivicDisplayGlitch(this.time.now);
    }
    if (after.feedback === 'terrace.applied' && before.feedback !== after.feedback) {
      this.interactPoseUntil = this.time.now + 750;
      this.interactFacing = Facing.NW;
    }
    if (after.zone !== before.zone) {
      this.resetDeviceFeedback();
      stopLevel0WorldShots();
      playLevel0Sample('door-transition', .34);
    }
    if (after.warehouse.breakerUses > before.warehouse.breakerUses) {
      this.interactPoseUntil = this.time.now + 420;
      this.interactFacing = this.faceDevice('breaker', this.project(after.position));
      this.warehouseDevices.triggerBreakerTrip(this.time.now);
      playLevel0Sample('breaker-clunk', .44);
    }
    const latch = after.progress.extractionSeconds;
    if (!before.operation.medkits && after.operation.medkits) {
      this.warehouseDevices.triggerCoolerUnlock(this.time.now);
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
