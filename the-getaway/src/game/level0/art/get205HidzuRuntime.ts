import productionManifestJson from '../../../../../art/blender/get205/manifests/four-block-runtime-production.json';
import finishDiagnosticManifestJson from '../../../../../art/blender/get205/manifests/reference-native-v6-finish-diagnostic.json';
import denseR1DiagnosticManifestJson from '../../../../../art/blender/get205/manifests/reference-native-v6-dense-r1-diagnostic.json';
import { LEVEL0_ACTOR_WORLD_SCALE } from '../../../content/characters/spriteManifest';
import {
  GET204_CITY_RUNTIME,
  type Get204CityRuntimeLayer,
  type Get204CityRuntimeVisual,
} from './get204City';
import {
  GET205_V6_POPULATION,
  GET205_V6_REGISTRATION,
} from './get205ReferenceNativeCity';
import type { Level0LightingState } from './types';
import type { WorldPoint } from '../layout/types';

export interface Get205AssetState {
  readonly path: string;
  readonly sha256: string;
  readonly bytes: number;
}

export interface Get205ProductionAsset {
  readonly id: string;
  readonly role: 'architecture-back' | 'architecture-front';
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly clusterId?: string;
  readonly depthAnchor?: { readonly x: number; readonly y: number };
  readonly states: Record<Level0LightingState, Get205AssetState>;
}

export interface Get205ProductionProfile {
  readonly id: 'desktop' | 'mobile';
  readonly fullPlate: { readonly width: number; readonly height: number };
  readonly renderZoom: number;
  readonly initialZoom: number;
  readonly assets: readonly Get205ProductionAsset[];
  readonly residency: {
    readonly perStateTransferBytes: Record<Level0LightingState, number>;
    readonly oneSetDecodedBytes: number;
    readonly twoSetTransitionPeakBytes: number;
  };
}

export interface Get205ProductionManifest {
  readonly schemaVersion: 2;
  readonly id: 'get205-hidzu-production-v1';
  readonly lightingStates: readonly Level0LightingState[];
  readonly source: {
    readonly pack: string;
    readonly scene: string;
    readonly sceneSha256: string;
    readonly geometryFingerprint: string;
    readonly postCleanupGeometryFingerprint: string;
    readonly peopleBakedIntoPlate: false;
    readonly authoring: 'blender-baked-kitbash-master';
    readonly stablePlates: Record<Level0LightingState, {
      readonly path: string;
      readonly sha256: string;
      readonly bytes: number;
      readonly width: number;
      readonly height: number;
    }>;
  };
  readonly transition: {
    readonly crossfadeMilliseconds: 750;
    readonly phaseBoundaryMinutes: {
      readonly 'blue-hour': 1200;
      readonly curfew: 1320;
    };
    readonly prefetchMinutes: {
      readonly 'blue-hour': 1190;
      readonly curfew: 1310;
    };
  };
  readonly profiles: readonly Get205ProductionProfile[];
}

const productionManifest = productionManifestJson as unknown as Get205ProductionManifest;
if (
  productionManifest.schemaVersion !== 2 ||
  productionManifest.id !== 'get205-hidzu-production-v1' ||
  productionManifest.lightingStates.join('|') !== 'dusk|blue-hour|curfew'
) {
  throw new Error('GET-205 requires the schema-v2 three-state production manifest');
}

export const GET205_PRODUCTION_MANIFEST = productionManifest;
export const GET205_TRANSITION_CONTRACT = productionManifest.transition;

const profileById = (profileId: Get205ProductionProfile['id']): Get205ProductionProfile => {
  const profile = productionManifest.profiles.find(({ id }) => id === profileId);
  if (!profile) throw new Error(`GET-205 production profile is missing: ${profileId}`);
  return profile;
};

export const resolveGet205AssetState = (
  profileId: Get205ProductionProfile['id'],
  assetId: string,
  state: Level0LightingState
): Get205AssetState => {
  const asset = profileById(profileId).assets.find(({ id }) => id === assetId);
  if (!asset) throw new Error(`GET-205 production asset is missing: ${profileId}/${assetId}`);
  return asset.states[state];
};

const createProfileLayers = (
  profile: Get205ProductionProfile,
  state: Level0LightingState
): readonly Get204CityRuntimeLayer[] => {
  const fullFocus = GET205_V6_REGISTRATION.focusPixel[profile.id];

  return profile.assets.map((asset) => {
    const clusterId = asset.clusterId;
    const depthAnchor = asset.depthAnchor;
    if (asset.role === 'architecture-front' && (!clusterId || !depthAnchor)) {
      throw new Error(`GET-205 foreground metadata is incomplete for ${asset.id}`);
    }
    const file = asset.states[state];
    return {
      id: `layer.get205-hidzu.${profile.id}.${asset.id}`,
      kind: asset.role,
      view: 'overview',
      textureKey: `level0:get205-hidzu-production:${profile.id}:${state}:${asset.id}`,
      path: file.path,
      depth: asset.role === 'architecture-back'
        ? 39
        : 280 + (depthAnchor!.x + depthAnchor!.y) * 16,
      width: asset.width,
      height: asset.height,
      renderZoom: profile.renderZoom,
      targetLayout: { ...GET205_V6_REGISTRATION.targetLayout },
      focusPixel: {
        x: fullFocus.x - asset.left,
        y: fullFocus.y - asset.top,
      },
      peopleBakedIntoPlate: false,
      colorSource: asset.role === 'architecture-front'
        ? 'registered-stable-runtime-plate'
        : undefined,
      sha256: file.sha256,
      sourceCrop: { left: asset.left, top: asset.top },
      occlusion: clusterId
        ? { clusterId, mode: 'hard' }
        : undefined,
    } satisfies Get204CityRuntimeLayer;
  });
};

const createRuntimeProfile = (
  profile: Get205ProductionProfile
): Get204CityRuntimeVisual => ({
  ...GET204_CITY_RUNTIME,
  id: `${productionManifest.id}-${profile.id}`,
  population: GET205_V6_POPULATION,
  overviewCanvas: { ...profile.fullPlate },
  defaultZoom: profile.initialZoom,
  zoomPresentation: {
    geometryMode: 'single-registered-plate',
    actorScaleMode: 'world-locked',
    actorWorldScale: LEVEL0_ACTOR_WORLD_SCALE,
    actorVisibility: 'always',
    cameraFollowMode: 'player-locked',
  },
  // Geometry consumers need one stable layer graph. Texture loading resolves the
  // run's actual state through resolveGet205LightingLayers instead.
  layers: createProfileLayers(profile, 'blue-hour'),
});

const desktopProfile = profileById('desktop');
const mobileProfile = profileById('mobile');

export const GET205_HIDZU_RUNTIME_PROFILES = {
  desktop: createRuntimeProfile(desktopProfile),
  mobile: createRuntimeProfile(mobileProfile),
} as const;

/** Desktop remains the canonical quality profile for imports and diagnostics. */
export const GET205_HIDZU_RUNTIME_VISUAL = GET205_HIDZU_RUNTIME_PROFILES.desktop;

const GET205_FINISH_DIAGNOSTIC_ID = 'get205-reference-native-v6-finish-diagnostic';
const GET205_DENSE_R1_DIAGNOSTIC_ID = 'get205-reference-native-v6-dense-r1-diagnostic';
const GET205_FINISH_DIAGNOSTIC_PROOF_STARTS = {
  safehouse: { x: 17.8, y: 33 },
  'life-street': { x: 15.5, y: 22.8 },
  junction: { x: 23, y: 22 },
  gate: { x: 23, y: 19 },
  service: { x: 29, y: 14 },
} as const satisfies Record<string, WorldPoint>;
interface Get205FinishDiagnosticManifest {
  readonly schemaVersion: 1;
  readonly id: typeof GET205_FINISH_DIAGNOSTIC_ID | typeof GET205_DENSE_R1_DIAGNOSTIC_ID;
  readonly temporary: true;
  readonly fullPlate: { readonly width: number; readonly height: number };
  readonly renderZoom: number;
  readonly defaultZoom: number;
  readonly mobileDefaultZoom?: number;
  readonly targetLayout: { readonly x: number; readonly y: number };
  readonly focusPixel: { readonly x: number; readonly y: number };
  readonly background: {
    readonly id: string;
    readonly path: string;
    readonly sha256: string;
    readonly bytes: number;
    readonly width: number;
    readonly height: number;
  };
  readonly foregrounds: ReadonlyArray<{
    readonly id: string;
    readonly clusterId: string;
    readonly path: string;
    readonly sha256: string;
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
    readonly depthAnchor: { readonly x: number; readonly y: number };
  }>;
}

const finishDiagnosticManifest =
  finishDiagnosticManifestJson as unknown as Get205FinishDiagnosticManifest;
if (
  finishDiagnosticManifest.schemaVersion !== 1 ||
  finishDiagnosticManifest.id !== GET205_FINISH_DIAGNOSTIC_ID ||
  !finishDiagnosticManifest.temporary
) {
  throw new Error('GET-205 finish diagnostic manifest is invalid');
}
const denseR1DiagnosticManifest =
  denseR1DiagnosticManifestJson as unknown as Get205FinishDiagnosticManifest;
if (
  denseR1DiagnosticManifest.schemaVersion !== 1 ||
  denseR1DiagnosticManifest.id !== GET205_DENSE_R1_DIAGNOSTIC_ID ||
  !denseR1DiagnosticManifest.temporary
) {
  throw new Error('GET-205 dense-r1 diagnostic manifest is invalid');
}

const GET205_FINISH_DIAGNOSTIC_BACKGROUND: Get204CityRuntimeLayer = {
  id: `layer.get205-finish.${finishDiagnosticManifest.background.id}`,
  kind: 'architecture-back',
  view: 'overview',
  textureKey: 'level0:get205-finish:blue-hour:full',
  path: finishDiagnosticManifest.background.path,
  depth: 39,
  width: finishDiagnosticManifest.background.width,
  height: finishDiagnosticManifest.background.height,
  renderZoom: finishDiagnosticManifest.renderZoom,
  targetLayout: { ...finishDiagnosticManifest.targetLayout },
  focusPixel: { ...finishDiagnosticManifest.focusPixel },
  peopleBakedIntoPlate: false,
  sha256: finishDiagnosticManifest.background.sha256,
  sourceCrop: { left: 0, top: 0 },
};

const GET205_FINISH_DIAGNOSTIC_FOREGROUNDS: readonly Get204CityRuntimeLayer[] =
  finishDiagnosticManifest.foregrounds.map((foreground) => ({
    id: `layer.get205-finish.${foreground.id}`,
    kind: 'architecture-front',
    view: 'overview',
    textureKey: `level0:get205-finish:blue-hour:${foreground.id}`,
    path: foreground.path,
    depth: 280 + (foreground.depthAnchor.x + foreground.depthAnchor.y) * 16,
    width: foreground.width,
    height: foreground.height,
    renderZoom: finishDiagnosticManifest.renderZoom,
    targetLayout: { ...finishDiagnosticManifest.targetLayout },
    focusPixel: {
      x: finishDiagnosticManifest.focusPixel.x - foreground.left,
      y: finishDiagnosticManifest.focusPixel.y - foreground.top,
    },
    peopleBakedIntoPlate: false,
    colorSource: 'registered-stable-runtime-plate',
    sha256: foreground.sha256,
    sourceCrop: { left: foreground.left, top: foreground.top },
    occlusion: { clusterId: foreground.clusterId, mode: 'hard' },
  }));

export const GET205_FINISH_DIAGNOSTIC_VISUAL: Get204CityRuntimeVisual = {
  ...GET204_CITY_RUNTIME,
  id: GET205_FINISH_DIAGNOSTIC_ID,
  population: GET205_V6_POPULATION,
  overviewCanvas: { ...finishDiagnosticManifest.fullPlate },
  defaultZoom: finishDiagnosticManifest.defaultZoom,
  zoomPresentation: {
    geometryMode: 'single-registered-plate',
    actorScaleMode: 'world-locked',
    actorWorldScale: LEVEL0_ACTOR_WORLD_SCALE,
    actorVisibility: 'always',
    cameraFollowMode: 'player-locked',
  },
  layers: [
    GET205_FINISH_DIAGNOSTIC_BACKGROUND,
    ...GET205_FINISH_DIAGNOSTIC_FOREGROUNDS,
  ],
};

const GET205_FINISH_DIAGNOSTIC_MOBILE_VISUAL: Get204CityRuntimeVisual = {
  ...GET205_FINISH_DIAGNOSTIC_VISUAL,
  defaultZoom: GET205_HIDZU_RUNTIME_PROFILES.mobile.defaultZoom,
};

const GET205_DENSE_R1_DIAGNOSTIC_BACKGROUND: Get204CityRuntimeLayer = {
  id: `layer.get205-dense-r1.${denseR1DiagnosticManifest.background.id}`,
  kind: 'architecture-back',
  view: 'overview',
  textureKey: 'level0:get205-dense-r1:blue-hour:full',
  path: denseR1DiagnosticManifest.background.path,
  depth: 39,
  width: denseR1DiagnosticManifest.background.width,
  height: denseR1DiagnosticManifest.background.height,
  renderZoom: denseR1DiagnosticManifest.renderZoom,
  targetLayout: { ...denseR1DiagnosticManifest.targetLayout },
  focusPixel: { ...denseR1DiagnosticManifest.focusPixel },
  peopleBakedIntoPlate: false,
  sha256: denseR1DiagnosticManifest.background.sha256,
  sourceCrop: { left: 0, top: 0 },
};

const GET205_DENSE_R1_DIAGNOSTIC_FOREGROUNDS: readonly Get204CityRuntimeLayer[] =
  denseR1DiagnosticManifest.foregrounds.map((foreground) => ({
    id: `layer.get205-dense-r1.${foreground.id}`,
    kind: 'architecture-front',
    view: 'overview',
    textureKey: `level0:get205-dense-r1:blue-hour:${foreground.id}`,
    path: foreground.path,
    depth: 280 + (foreground.depthAnchor.x + foreground.depthAnchor.y) * 16,
    width: foreground.width,
    height: foreground.height,
    renderZoom: denseR1DiagnosticManifest.renderZoom,
    targetLayout: { ...denseR1DiagnosticManifest.targetLayout },
    focusPixel: {
      x: denseR1DiagnosticManifest.focusPixel.x - foreground.left,
      y: denseR1DiagnosticManifest.focusPixel.y - foreground.top,
    },
    peopleBakedIntoPlate: false,
    colorSource: 'registered-stable-runtime-plate',
    sha256: foreground.sha256,
    sourceCrop: { left: foreground.left, top: foreground.top },
    occlusion: { clusterId: foreground.clusterId, mode: 'hard' },
  }));

export const GET205_DENSE_R1_DIAGNOSTIC_VISUAL: Get204CityRuntimeVisual = {
  ...GET204_CITY_RUNTIME,
  id: GET205_DENSE_R1_DIAGNOSTIC_ID,
  population: GET205_V6_POPULATION,
  overviewCanvas: { ...denseR1DiagnosticManifest.fullPlate },
  defaultZoom: denseR1DiagnosticManifest.defaultZoom,
  zoomPresentation: {
    geometryMode: 'single-registered-plate',
    actorScaleMode: 'world-locked',
    actorWorldScale: LEVEL0_ACTOR_WORLD_SCALE,
    actorVisibility: 'always',
    cameraFollowMode: 'player-locked',
  },
  layers: [
    GET205_DENSE_R1_DIAGNOSTIC_BACKGROUND,
    ...GET205_DENSE_R1_DIAGNOSTIC_FOREGROUNDS,
  ],
};

const GET205_DENSE_R1_DIAGNOSTIC_MOBILE_VISUAL: Get204CityRuntimeVisual = {
  ...GET205_DENSE_R1_DIAGNOSTIC_VISUAL,
  defaultZoom: denseR1DiagnosticManifest.mobileDefaultZoom ?? 0.9,
};

const resolveProfileForVisual = (
  visual: Get204CityRuntimeVisual
): Get205ProductionProfile => {
  const profile = productionManifest.profiles.find(
    ({ id }) => visual.id === `${productionManifest.id}-${id}`
  );
  if (!profile) throw new Error(`Visual is not a GET-205 production profile: ${visual.id}`);
  return profile;
};

export const resolveGet205LightingLayers = (
  visual: Get204CityRuntimeVisual,
  state: Level0LightingState
): readonly Get204CityRuntimeLayer[] => {
  if (visual.id === GET205_FINISH_DIAGNOSTIC_ID) {
    return GET205_FINISH_DIAGNOSTIC_VISUAL.layers;
  }
  if (visual.id === GET205_DENSE_R1_DIAGNOSTIC_ID) {
    return GET205_DENSE_R1_DIAGNOSTIC_VISUAL.layers;
  }
  return createProfileLayers(resolveProfileForVisual(visual), state);
};

export const GET205_HIDZU_RUNTIME_TREATMENT = {
  id: 'get205-hidzu-production-treatment-v2',
  baseVisualId: GET204_CITY_RUNTIME.id,
  geometryOwner: 'GET-204',
  populationOwner: GET204_CITY_RUNTIME.populationOwnership,
  lightingAuthority: 'state-specific-blender-plates',
  sourcePack: productionManifest.source.pack,
  sourceScene: productionManifest.source.scene,
  semanticColor: {
    technology: 'restrained-cyan',
    civicTime: 'amber',
    confirmedDanger: 'crimson',
    neutral: 'blue-black',
  },
  profiles: productionManifest.profiles.map((profile) => ({
    id: profile.id,
    assets: profile.assets.map((asset) => ({
      id: asset.id,
      width: asset.width,
      height: asset.height,
      states: asset.states,
      peopleBakedIntoPlate: false as const,
      geometryEffect: 'facade-treatment-only' as const,
      authoring: productionManifest.source.authoring,
    })),
  })),
  prohibited: [
    'baked-people',
    'topology-change',
    'freestanding-obstacle',
    'environment-tint-color-authority',
    'atmosphere-overlay-color-authority',
    'cyan-wayfinding',
    'generic-neon-cyberpunk',
    'floating-post-render-panel',
  ],
} as const;

export const isGet205RuntimeVisual = (visual: Get204CityRuntimeVisual): boolean =>
  visual.id === GET205_FINISH_DIAGNOSTIC_ID ||
  visual.id === GET205_DENSE_R1_DIAGNOSTIC_ID ||
  visual.id.startsWith(`${productionManifest.id}-`);

export const resolveLevel0RuntimeVisual = (
  search?: string,
  viewportWidth?: number
): Get204CityRuntimeVisual => {
  const source = search ?? (typeof window === 'undefined' ? '' : window.location.search);
  const parameters = new URLSearchParams(source);
  const width = viewportWidth ?? (
    typeof window === 'undefined' ? 1440 : window.innerWidth
  );
  if (parameters.get('visualTreatment') === 'get204-1') return GET204_CITY_RUNTIME;
  if (parameters.get('visualTreatment') === 'get205-v6-finish') {
    return width <= 820
      ? GET205_FINISH_DIAGNOSTIC_MOBILE_VISUAL
      : GET205_FINISH_DIAGNOSTIC_VISUAL;
  }
  if (parameters.get('visualTreatment') === 'get205-dense-r1') {
    return width <= 820
      ? GET205_DENSE_R1_DIAGNOSTIC_MOBILE_VISUAL
      : GET205_DENSE_R1_DIAGNOSTIC_VISUAL;
  }

  const forcedProfile = parameters.get('visualProfile');
  if (forcedProfile === 'desktop' || forcedProfile === 'mobile') {
    return GET205_HIDZU_RUNTIME_PROFILES[forcedProfile];
  }

  return width <= 820
    ? GET205_HIDZU_RUNTIME_PROFILES.mobile
    : GET205_HIDZU_RUNTIME_PROFILES.desktop;
};

/** Temporary v6 live-art evidence starts; ignored outside the finish route. */
export const resolveGet205FinishDiagnosticStart = (
  fallback: WorldPoint,
  search?: string
): WorldPoint => {
  const source = search ?? (typeof window === 'undefined' ? '' : window.location.search);
  const parameters = new URLSearchParams(source);
  if (!['get205-v6-finish', 'get205-dense-r1'].includes(
    parameters.get('visualTreatment') ?? ''
  )) {
    return { ...fallback };
  }
  const proof = parameters.get('get205Proof');
  const start = proof && proof in GET205_FINISH_DIAGNOSTIC_PROOF_STARTS
    ? GET205_FINISH_DIAGNOSTIC_PROOF_STARTS[
        proof as keyof typeof GET205_FINISH_DIAGNOSTIC_PROOF_STARTS
      ]
    : null;
  return start ? { ...start } : { ...fallback };
};

/** One stable visual/profile selection for the lifetime of the current page. */
export const LEVEL0_RUNTIME_VISUAL = resolveLevel0RuntimeVisual();
