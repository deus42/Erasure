import productionManifestJson from '../../../../../art/blender/get205/manifests/reference-native-production-v5.json';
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
import { resolveGet205LayoutV8Visual } from '../layout/get205LayoutV8';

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
  readonly minimumZoom: number;
  readonly cameraFollowOffsetXScenePixels: number;
  readonly cameraFollowOffsetScenePixels: number;
  readonly cameraClamp: {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
  };
  readonly assets: readonly Get205ProductionAsset[];
  readonly residency: {
    readonly perStateTransferBytes: Record<Level0LightingState, number>;
    readonly oneSetDecodedBytes: number;
    readonly twoSetTransitionPeakBytes: number;
  };
}

export interface Get205ProductionManifest {
  readonly schemaVersion: 2;
  readonly id: 'get205-reference-native-production-v5';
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
  productionManifest.id !== 'get205-reference-native-production-v5' ||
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
  manualOverviewZoom: profile.minimumZoom,
  cameraClamp: { ...profile.cameraClamp },
  zoomPresentation: {
    geometryMode: 'single-registered-plate',
    actorScaleMode: 'world-locked',
    actorWorldScale: LEVEL0_ACTOR_WORLD_SCALE,
    actorVisibility: 'always',
    cameraFollowMode: 'player-locked',
    cameraFollowOffsetXScenePixels: profile.cameraFollowOffsetXScenePixels,
    cameraFollowOffsetScenePixels: profile.cameraFollowOffsetScenePixels,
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
  return createProfileLayers(resolveProfileForVisual(visual), state);
};

export const GET205_HIDZU_RUNTIME_TREATMENT = {
  id: 'get205-reference-native-production-treatment-v5',
  baseVisualId: GET204_CITY_RUNTIME.id,
  geometryOwner: 'GET-205 reference-native-v6-dense-r2',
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
  if (parameters.get('visualTreatment') === 'get205-layout-v8') {
    return resolveGet205LayoutV8Visual(width);
  }
  const forcedProfile = parameters.get('visualProfile');
  if (forcedProfile === 'desktop' || forcedProfile === 'mobile') {
    return GET205_HIDZU_RUNTIME_PROFILES[forcedProfile];
  }

  return width <= 820
    ? GET205_HIDZU_RUNTIME_PROFILES.mobile
    : GET205_HIDZU_RUNTIME_PROFILES.desktop;
};

/** One stable visual/profile selection for the lifetime of the current page. */
export const LEVEL0_RUNTIME_VISUAL = resolveLevel0RuntimeVisual();
