import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LEVEL0_ACTOR_WORLD_SCALE } from '../../../../content/characters/spriteManifest';
import {
  GET204_CITY_RUNTIME,
  resolveGet204CityPlayerCameraCenter,
  resolveGet204CityOverviewBounds,
  resolveGet204CityOverviewFitZoom,
  resolveGet204CityWorldViewBlend,
} from '../get204City';
import { createLevel0Projection } from '../../layout/projection';
import { GET205_V6_REGISTRATION } from '../get205ReferenceNativeCity';
import {
  GET205_HIDZU_RUNTIME_PROFILES,
  GET205_HIDZU_RUNTIME_TREATMENT,
  GET205_HIDZU_RUNTIME_VISUAL,
  GET205_PRODUCTION_MANIFEST,
  GET205_TRANSITION_CONTRACT,
  resolveGet205AssetState,
  resolveGet205LightingLayers,
  resolveLevel0RuntimeVisual,
} from '../get205HidzuRuntime';
import type { Level0LightingState } from '../types';

const lightingStates: readonly Level0LightingState[] = [
  'dusk',
  'blue-hour',
  'curfew',
];

const readAsset = (assetPath: string): Buffer =>
  readFileSync(resolve(process.cwd(), 'public', assetPath));

describe('GET-205 wet blue-black production treatment', () => {
  it.each([1440, 390])('ignores retired layout switches at width %i', (width) => {
    for (const treatment of ['get205-layout-v8', 'get205-user-plan-compact', 'get205-composed-r4']) {
      expect(resolveLevel0RuntimeVisual(`?visualTreatment=${treatment}`, width)).toBe(
        resolveLevel0RuntimeVisual('', width)
      );
    }
  });

  it('inherits the accepted GET-204 geometry, camera, and runtime population', () => {
    expect(GET205_HIDZU_RUNTIME_VISUAL).toMatchObject({
      id: 'get205-reference-native-production-v5-desktop',
      runtimeEnabled: true,
      projection: GET204_CITY_RUNTIME.projection,
      canvas: GET204_CITY_RUNTIME.canvas,
      overviewCanvas: { width: 8516, height: 5266 },
      defaultZoom: 2.6,
      maxZoom: GET204_CITY_RUNTIME.maxZoom,
      populationOwnership: GET204_CITY_RUNTIME.populationOwnership,
    });
    expect(GET205_HIDZU_RUNTIME_VISUAL.population).not.toBe(GET204_CITY_RUNTIME.population);
    expect(GET205_HIDZU_RUNTIME_VISUAL.population.map(({ id }) => id)).toEqual([
      'presence.transit.seated-west',
      'presence.transit.seated-east',
      'presence.transit.standing',
      'presence.cafe.seated-west',
      'presence.cafe.seated-east',
      'presence.guard.public',
      'presence.needle.launch',
    ]);
    const blockingIds = GET205_HIDZU_RUNTIME_VISUAL.population
      .filter(({ blocksMovement }) => blocksMovement)
      .map(({ id }) => id);
    expect(blockingIds).toEqual(['presence.transit.standing', 'presence.guard.public']);
  });

  it('resolves all three phase-specific plates without changing registration', () => {
    const blueLayers = resolveGet205LightingLayers(
      GET205_HIDZU_RUNTIME_VISUAL,
      'blue-hour'
    );
    expect(blueLayers).toEqual(GET205_HIDZU_RUNTIME_VISUAL.layers);
    expect(blueLayers.filter(({ kind }) => kind === 'architecture-back')).toHaveLength(6);
    expect(resolveGet204CityOverviewBounds(GET205_HIDZU_RUNTIME_VISUAL)).toMatchObject({
      width: 4258,
      height: 2633,
    });

    lightingStates.forEach((state) => {
      const layers = resolveGet205LightingLayers(GET205_HIDZU_RUNTIME_VISUAL, state);
      expect(layers).toHaveLength(25);
      layers.forEach((layer, index) => {
        const blue = blueLayers[index]!;
        expect(layer).toMatchObject({
          id: blue.id,
          kind: blue.kind,
          view: blue.view,
          depth: blue.depth,
          width: blue.width,
          height: blue.height,
          renderZoom: 2,
          targetLayout: GET205_V6_REGISTRATION.targetLayout,
          focusPixel: blue.focusPixel,
          sourceCrop: blue.sourceCrop,
          peopleBakedIntoPlate: false,
        });
        expect(layer.textureKey).toContain(`:${state}:`);
        expect(layer.path).toMatch(
          new RegExp(`^environment/level0/get205-reference-native-production-v5/desktop/${state}/.+\\.webp$`)
        );
        const asset = readAsset(layer.path);
        expect(createHash('sha256').update(asset).digest('hex')).toBe(layer.sha256);
      });
    });
  });

  it('registers one aligned foreground cutout per authored occluder cluster in every state', () => {
    const stableFocus = GET205_V6_REGISTRATION.focusPixel.desktop;
    const canonicalClusterIds = resolveGet205LightingLayers(
      GET205_HIDZU_RUNTIME_VISUAL,
      'blue-hour'
    )
      .filter(({ kind }) => kind === 'architecture-front')
      .map((layer) => layer.occlusion?.clusterId)
      .sort();

    expect(canonicalClusterIds).toHaveLength(19);
    expect(new Set(canonicalClusterIds).size).toBe(19);
    canonicalClusterIds.forEach((clusterId) => {
      expect(clusterId).toMatch(/^(life\.|hidzu\.|logistics\.|safehouse\.|service\.)/);
    });

    lightingStates.forEach((state) => {
      const foregroundLayers = resolveGet205LightingLayers(
        GET205_HIDZU_RUNTIME_VISUAL,
        state
      ).filter(({ kind }) => kind === 'architecture-front');
      expect(foregroundLayers).toHaveLength(19);
      expect(
        foregroundLayers.map((layer) => layer.occlusion?.clusterId).sort()
      ).toEqual(canonicalClusterIds);

      foregroundLayers.forEach((layer) => {
        expect(layer).toMatchObject({
          view: 'overview',
          renderZoom: 2,
          targetLayout: GET205_V6_REGISTRATION.targetLayout,
          peopleBakedIntoPlate: false,
          colorSource: 'registered-stable-runtime-plate',
          occlusion: { mode: 'hard' },
        });
        expect(layer.width).toBeGreaterThan(0);
        expect(layer.height).toBeGreaterThan(0);
        expect(layer.width).toBeLessThan(3200);
        expect(layer.height).toBeLessThan(2400);
        expect(layer.depth).toBeGreaterThan(100);
        expect(layer.sourceCrop).toBeDefined();
        expect(layer.focusPixel).toEqual({
          x: stableFocus.x - layer.sourceCrop!.left,
          y: stableFocus.y - layer.sourceCrop!.top,
        });
      });
    });
  });

  it('locks architecture, actor scale, and camera follow across zoom levels', () => {
    expect(GET205_HIDZU_RUNTIME_VISUAL.zoomPresentation).toEqual({
      geometryMode: 'single-registered-plate',
      actorScaleMode: 'world-locked',
      actorWorldScale: LEVEL0_ACTOR_WORLD_SCALE,
      actorVisibility: 'always',
      cameraFollowMode: 'player-locked',
      cameraFollowOffsetXScenePixels: -10.25293,
      cameraFollowOffsetScenePixels: 107.134277,
    });

    const resolveBlend = resolveGet204CityWorldViewBlend as unknown as (
      zoom: number,
      visual: typeof GET205_HIDZU_RUNTIME_VISUAL
    ) => {
      overviewAlpha: number;
      closeAlpha: number;
      actorAlpha: number;
      playerWorldScale: number;
    };
    const expected = {
      overviewAlpha: 1,
      closeAlpha: 0,
      actorAlpha: 1,
      playerWorldScale: LEVEL0_ACTOR_WORLD_SCALE,
    };
    expect(resolveBlend(2, GET205_HIDZU_RUNTIME_VISUAL)).toEqual(expected);
    expect(resolveBlend(1.6, GET205_HIDZU_RUNTIME_VISUAL)).toEqual(expected);
    expect(resolveBlend(1.44, GET205_HIDZU_RUNTIME_VISUAL)).toEqual(expected);
    expect(GET205_HIDZU_RUNTIME_PROFILES.desktop.manualOverviewZoom).toBe(1.4);
    expect(GET205_HIDZU_RUNTIME_PROFILES.mobile.manualOverviewZoom).toBe(1.4);
    expect(GET205_HIDZU_RUNTIME_PROFILES.desktop.cameraClamp).toEqual({
      left: -1325.714285,
      top: 6.285714,
      right: 1469.714286,
      bottom: 1345.714286,
    });
    expect(GET205_HIDZU_RUNTIME_PROFILES.mobile.cameraClamp).toEqual(
      GET205_HIDZU_RUNTIME_PROFILES.desktop.cameraClamp
    );
    for (const visual of Object.values(GET205_HIDZU_RUNTIME_PROFILES)) {
      for (const { width, height } of [
        { width: 1280, height: 720 },
        { width: 1440, height: 900 },
        { width: 1920, height: 1080 },
        { width: 390, height: 844 },
      ]) {
        expect(resolveGet204CityOverviewFitZoom(width, height, visual)).toBe(1.4);
      }
    }
  });

  it('centres the live junction on the accepted recovered-R2 camera target', () => {
    const projection = createLevel0Projection(
      GET205_HIDZU_RUNTIME_VISUAL.projection,
      { x: 0, y: 0 }
    );
    const junctionScene = projection.layoutToScene(GET205_V6_REGISTRATION.targetLayout);
    const cameraCenter = resolveGet204CityPlayerCameraCenter(
      junctionScene,
      GET205_HIDZU_RUNTIME_VISUAL.zoomPresentation
    );
    const acceptedTarget = projection.layoutToScene({
      x: 19.491851806641,
      y: 18.812255859375,
    });

    expect(cameraCenter.x).toBeCloseTo(acceptedTarget.x, 5);
    expect(cameraCenter.y).toBeCloseTo(acceptedTarget.y, 5);
  });

  it('keeps page-stable desktop/mobile selection and the explicit GET-204 diagnostic route', () => {
    expect(resolveLevel0RuntimeVisual('', 1440)).toBe(
      GET205_HIDZU_RUNTIME_PROFILES.desktop
    );
    expect(resolveLevel0RuntimeVisual('', 390)).toBe(
      GET205_HIDZU_RUNTIME_PROFILES.mobile
    );
    expect(resolveLevel0RuntimeVisual('?visualTreatment=get204-1', 1440)).toBe(
      GET204_CITY_RUNTIME
    );
  });

  it('retires temporary GET-205 proof routes after production promotion', () => {
    expect(resolveLevel0RuntimeVisual(
      '?visualTreatment=get205-v6-finish&get205Proof=junction',
      1440
    )).toBe(GET205_HIDZU_RUNTIME_PROFILES.desktop);
    expect(resolveLevel0RuntimeVisual(
      '?visualTreatment=get205-dense-r1&get205Proof=gate',
      390
    )).toBe(GET205_HIDZU_RUNTIME_PROFILES.mobile);
  });

  it('uses schema v2 state plates as the only environment color authority', () => {
    expect(GET205_PRODUCTION_MANIFEST).toMatchObject({
      schemaVersion: 2,
      id: 'get205-reference-native-production-v5',
      lightingStates,
      source: {
        pack: 'KitBash3D Neo Tokyo 2',
        scene: 'art/references/get205/.generated/reference-native-v6-dense-r2-source-hero/get205-reference-native-v6-dense-r2-source-hero.blend',
        sceneSha256: '4ba49b363042dcdd98f3650ff58e9c9f521861080538fd62e90afad64c7b1d43',
        geometryFingerprint: '99df6b8c58c0899b49ed07229d5d992db5262e1cc524258afc5c2e14c3e032c5',
        postCleanupGeometryFingerprint: '99df6b8c58c0899b49ed07229d5d992db5262e1cc524258afc5c2e14c3e032c5',
        peopleBakedIntoPlate: false,
        authoring: 'blender-baked-kitbash-master',
      },
    });
    expect(GET205_TRANSITION_CONTRACT).toEqual({
      crossfadeMilliseconds: 750,
      phaseBoundaryMinutes: { 'blue-hour': 1200, curfew: 1320 },
      prefetchMinutes: { 'blue-hour': 1190, curfew: 1310 },
    });
    expect(GET205_HIDZU_RUNTIME_TREATMENT).toMatchObject({
      baseVisualId: GET204_CITY_RUNTIME.id,
      geometryOwner: 'GET-205 reference-native-v6-dense-r2',
      populationOwner: 'separate-runtime-actors',
      lightingAuthority: 'state-specific-blender-plates',
      semanticColor: {
        technology: 'restrained-cyan',
        civicTime: 'amber',
        confirmedDanger: 'crimson',
        neutral: 'blue-black',
      },
    });
    expect(GET205_HIDZU_RUNTIME_TREATMENT.prohibited).toEqual(
      expect.arrayContaining([
        'baked-people',
        'topology-change',
        'freestanding-obstacle',
        'environment-tint-color-authority',
        'atmosphere-overlay-color-authority',
        'cyan-wayfinding',
        'generic-neon-cyberpunk',
        'floating-post-render-panel',
      ])
    );
  });

  it('exposes immutable per-state asset records with verified bytes and hashes', () => {
    GET205_PRODUCTION_MANIFEST.profiles.forEach((profile) => {
      profile.assets.forEach((asset) => {
        lightingStates.forEach((state) => {
          const file = resolveGet205AssetState(profile.id, asset.id, state);
          expect(file).toBe(asset.states[state]);
          const contents = readAsset(file.path);
          expect(contents.byteLength).toBe(file.bytes);
          expect(createHash('sha256').update(contents).digest('hex')).toBe(file.sha256);
        });
      });
    });
  });
});
