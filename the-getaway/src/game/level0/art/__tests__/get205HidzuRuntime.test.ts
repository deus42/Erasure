import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LEVEL0_ACTOR_WORLD_SCALE } from '../../../../content/characters/spriteManifest';
import {
  GET204_CITY_RUNTIME,
  resolveGet204CityOverviewBounds,
  resolveGet204CityOverviewFitZoom,
  resolveGet204CityWorldViewBlend,
} from '../get204City';
import { GET205_V6_REGISTRATION } from '../get205ReferenceNativeCity';
import {
  GET205_DENSE_R1_DIAGNOSTIC_VISUAL,
  GET205_HIDZU_RUNTIME_PROFILES,
  GET205_HIDZU_RUNTIME_TREATMENT,
  GET205_HIDZU_RUNTIME_VISUAL,
  GET205_PRODUCTION_MANIFEST,
  GET205_TRANSITION_CONTRACT,
  resolveGet205AssetState,
  resolveGet205FinishDiagnosticStart,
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
  it('inherits the accepted GET-204 geometry, camera, and runtime population', () => {
    expect(GET205_HIDZU_RUNTIME_VISUAL).toMatchObject({
      id: 'get205-hidzu-production-v1-desktop',
      runtimeEnabled: true,
      projection: GET204_CITY_RUNTIME.projection,
      canvas: GET204_CITY_RUNTIME.canvas,
      overviewCanvas: { width: 8516, height: 5266 },
      defaultZoom: GET204_CITY_RUNTIME.defaultZoom,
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
      expect(layers).toHaveLength(23);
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
          new RegExp(`^environment/level0/get205-hidzu-production-v1/desktop/${state}/.+\\.webp$`)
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

    expect(canonicalClusterIds).toHaveLength(17);
    expect(new Set(canonicalClusterIds).size).toBe(17);
    canonicalClusterIds.forEach((clusterId) => {
      expect(clusterId).toMatch(/^(parcel\.|fixture\.|gate\.|ring\.)/);
    });

    lightingStates.forEach((state) => {
      const foregroundLayers = resolveGet205LightingLayers(
        GET205_HIDZU_RUNTIME_VISUAL,
        state
      ).filter(({ kind }) => kind === 'architecture-front');
      expect(foregroundLayers).toHaveLength(17);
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
    expect(resolveGet204CityOverviewFitZoom(1280, 540, GET205_HIDZU_RUNTIME_VISUAL)).toBe(0.6);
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

  it('selects the corrected v6 blue-hour plate only through its temporary live-proof route', () => {
    const diagnostic = resolveLevel0RuntimeVisual(
      '?visualTreatment=get205-v6-finish',
      1440
    );
    const mobileDiagnostic = resolveLevel0RuntimeVisual(
      '?visualTreatment=get205-v6-finish',
      390
    );

    expect(diagnostic).toMatchObject({
      id: 'get205-reference-native-v6-finish-diagnostic',
      overviewCanvas: { width: 8516, height: 5266 },
      defaultZoom: 2,
      population: GET205_HIDZU_RUNTIME_PROFILES.desktop.population,
    });
    expect(mobileDiagnostic).toMatchObject({
      id: 'get205-reference-native-v6-finish-diagnostic',
      defaultZoom: GET205_HIDZU_RUNTIME_PROFILES.mobile.defaultZoom,
      population: diagnostic.population,
      layers: diagnostic.layers,
    });
    expect(diagnostic.layers).toHaveLength(17);
    expect(diagnostic.layers[0]).toMatchObject({
      kind: 'architecture-back',
      path: 'environment/level0/get205-reference-native-v6-finish-r9j3-diagnostic/blue-hour-full.webp',
      width: 8516,
      height: 5266,
      renderZoom: 2,
      targetLayout: GET205_V6_REGISTRATION.targetLayout,
      focusPixel: {
        x: 4278.510824203491,
        y: 2974.4798681735992,
      },
      peopleBakedIntoPlate: false,
    });
    const plate = readAsset(diagnostic.layers[0]!.path);
    expect(createHash('sha256').update(plate).digest('hex')).toBe(
      diagnostic.layers[0]!.sha256
    );
    const foregrounds = diagnostic.layers.filter(
      ({ kind }) => kind === 'architecture-front'
    );
    expect(foregrounds).toHaveLength(16);
    expect(new Set(foregrounds.map((layer) => layer.occlusion?.clusterId)).size)
      .toBe(16);
    foregrounds.forEach((layer) => {
      expect(layer).toMatchObject({
        view: 'overview',
        renderZoom: 2,
        targetLayout: GET205_V6_REGISTRATION.targetLayout,
        peopleBakedIntoPlate: false,
        colorSource: 'registered-stable-runtime-plate',
        occlusion: { mode: 'hard' },
      });
      const asset = readAsset(layer.path);
      expect(createHash('sha256').update(asset).digest('hex')).toBe(layer.sha256);
    });
    lightingStates.forEach((state) => {
      expect(resolveGet205LightingLayers(diagnostic, state)).toEqual(
        diagnostic.layers
      );
    });
  });

  it('selects the dense-r1 blue-hour source hero through its own page-stable route', () => {
    const diagnostic = resolveLevel0RuntimeVisual(
      '?visualTreatment=get205-dense-r1',
      1440
    );
    const mobileDiagnostic = resolveLevel0RuntimeVisual(
      '?visualTreatment=get205-dense-r1',
      390
    );

    expect(diagnostic).toBe(GET205_DENSE_R1_DIAGNOSTIC_VISUAL);
    expect(diagnostic).toMatchObject({
      id: 'get205-reference-native-v6-dense-r1-diagnostic',
      overviewCanvas: { width: 8516, height: 5266 },
      defaultZoom: 2.6,
      population: GET205_HIDZU_RUNTIME_PROFILES.desktop.population,
    });
    expect(mobileDiagnostic).toMatchObject({
      id: 'get205-reference-native-v6-dense-r1-diagnostic',
      defaultZoom: 1.05,
      population: diagnostic.population,
      layers: diagnostic.layers,
    });
    expect(diagnostic.layers).toHaveLength(20);
    expect(diagnostic.layers[0]).toMatchObject({
      kind: 'architecture-back',
      path: 'environment/level0/get205-reference-native-v6-dense-r1-diagnostic/blue-hour-full.webp',
      width: 8516,
      height: 5266,
      renderZoom: 2,
      targetLayout: { x: 23, y: 22 },
      focusPixel: { x: 4139.71, y: 3254.95 },
      peopleBakedIntoPlate: false,
    });
    expect(readAsset(diagnostic.layers[0]!.path)).not.toHaveLength(0);
    const foregrounds = diagnostic.layers.filter(
      ({ kind }) => kind === 'architecture-front'
    );
    expect(foregrounds).toHaveLength(19);
    expect(new Set(foregrounds.map((layer) => layer.occlusion?.clusterId)).size)
      .toBe(19);
    foregrounds.forEach((layer) => {
      expect(layer).toMatchObject({
        view: 'overview',
        renderZoom: 2,
        targetLayout: { x: 23, y: 22 },
        peopleBakedIntoPlate: false,
        colorSource: 'registered-stable-runtime-plate',
        occlusion: { mode: 'hard' },
      });
      const asset = readAsset(layer.path);
      expect(createHash('sha256').update(asset).digest('hex')).toBe(layer.sha256);
    });
  });

  it('keeps temporary proof starts scoped to the two v6 live-art routes', () => {
    const fallback = { x: 17.8, y: 33 };
    expect(resolveGet205FinishDiagnosticStart(
      fallback,
      '?visualTreatment=get205-v6-finish&get205Proof=junction'
    )).toEqual({ x: 23, y: 22 });
    expect(resolveGet205FinishDiagnosticStart(
      fallback,
      '?visualTreatment=get205-dense-r1&get205Proof=gate'
    )).toEqual({ x: 23, y: 19 });
    expect(resolveGet205FinishDiagnosticStart(
      fallback,
      '?visualTreatment=get204-1&get205Proof=junction'
    )).toEqual(fallback);
    expect(resolveGet205FinishDiagnosticStart(
      fallback,
      '?visualTreatment=get205-v6-finish&get205Proof=unknown'
    )).toEqual(fallback);
  });

  it('uses schema v2 state plates as the only environment color authority', () => {
    expect(GET205_PRODUCTION_MANIFEST).toMatchObject({
      schemaVersion: 2,
      id: 'get205-hidzu-production-v1',
      lightingStates,
      source: {
        pack: 'KitBash3D Neo Tokyo 2',
        scene: 'art/references/get205/.generated/reference-native-v6-source-hero-calm/get205-reference-native-v6-source-hero-calm2.blend',
        sceneSha256: 'd7a1abe92aa9356b34591f2c4bab8902075fec450051b5316c55050ce7fc03cc',
        geometryFingerprint: '5683e3bae7c49d946cf632a47670281b3f8217a5ba47393187ed87e726294fe1',
        postCleanupGeometryFingerprint: '5683e3bae7c49d946cf632a47670281b3f8217a5ba47393187ed87e726294fe1',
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
      geometryOwner: 'GET-204',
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
