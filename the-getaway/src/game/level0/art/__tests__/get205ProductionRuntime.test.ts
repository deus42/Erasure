import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { GET204_CITY_RUNTIME } from '../get204City';
import * as get205Runtime from '../get205HidzuRuntime';

const repositoryRoot = resolve(__dirname, '../../../../../..');
const productionManifestPath = resolve(
  repositoryRoot,
  'the-getaway/public/environment/level0/get205-reference-native-production-v4/manifest.json'
);
const stateContractPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1-states.json'
);
const runtimeShellPath = resolve(
  repositoryRoot,
  'the-getaway/src/components/level0/Level0RuntimeShell.tsx'
);
const level0ScenePath = resolve(
  repositoryRoot,
  'the-getaway/src/game/level0/scene/Level0Scene.ts'
);
const gitignorePath = resolve(repositoryRoot, '.gitignore');
const packageJsonPath = resolve(repositoryRoot, 'the-getaway/package.json');
const strayListingArtifactPath = resolve(repositoryRoot, '-l');
const retiredPipelinePaths = [
  'art/blender/get205/manifests/hidzu-treatment.json',
  'art/blender/get205/scripts/build_level0_hidzu_scene.py',
  'the-getaway/scripts/run-get205-blender.mjs',
  'the-getaway/scripts/test-level0-hidzu-mutations.mjs',
  'the-getaway/scripts/validate-level0-hidzu-plan.ts',
].map((path) => resolve(repositoryRoot, path));

type LightingState = 'dusk' | 'blue-hour' | 'curfew';

interface ProductionAssetState {
  path: string;
  sha256: string;
  bytes: number;
}

interface ProductionAsset {
  id: string;
  role: 'architecture-back' | 'architecture-front';
  left: number;
  top: number;
  width: number;
  height: number;
  states: Record<LightingState, ProductionAssetState>;
}

interface ProductionProfile {
  id: 'desktop' | 'mobile';
  fullPlate: { width: number; height: number };
  renderZoom: number;
  initialZoom: number;
  assets: ProductionAsset[];
  residency: {
    perStateTransferBytes: Record<LightingState, number>;
    oneSetDecodedBytes: number;
    twoSetTransitionPeakBytes: number;
  };
}

interface ProductionManifest {
  schemaVersion: 2;
  id: string;
  lightingStates: LightingState[];
  source: {
    pack: string;
    scene: string;
    sceneSha256: string;
    geometryFingerprint: string;
    postCleanupGeometryFingerprint: string;
    peopleBakedIntoPlate: false;
    stablePlates: Record<LightingState, {
      path: string;
      sha256: string;
      bytes: number;
      width: number;
      height: number;
    }>;
  };
  transition: {
    crossfadeMilliseconds: number;
    phaseBoundaryMinutes: { 'blue-hour': number; curfew: number };
    prefetchMinutes: { 'blue-hour': number; curfew: number };
  };
  profiles: ProductionProfile[];
}

interface RuntimeProfile {
  id: string;
  defaultZoom: number;
  layers: ReadonlyArray<{
    kind: string;
    path: string;
    width: number;
    height: number;
  }>;
}

const sha256 = (path: string): string =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

describe('GET-205 production runtime', () => {
  it('promotes the accepted Hidzu city to the normal Level 0 path with an explicit GET-204 fallback', () => {
    const resolveRuntime = get205Runtime.resolveLevel0RuntimeVisual as unknown as (
      search?: string,
      viewportWidth?: number
    ) => unknown;
    expect(resolveRuntime('', 1440)).toBe(
      Reflect.get(get205Runtime, 'GET205_HIDZU_RUNTIME_PROFILES')?.desktop
    );
    expect(resolveRuntime('?fresh=1', 390)).toBe(
      Reflect.get(get205Runtime, 'GET205_HIDZU_RUNTIME_PROFILES')?.mobile
    );
    expect(
      resolveRuntime('?visualTreatment=get204-1', 1440)
    ).toBe(GET204_CITY_RUNTIME);
  });

  it('owns one page-level visual selection shared by the shell and Phaser scene', () => {
    const pageVisual = Reflect.get(get205Runtime, 'LEVEL0_RUNTIME_VISUAL');
    const shellSource = readFileSync(runtimeShellPath, 'utf8');
    const sceneSource = readFileSync(level0ScenePath, 'utf8');

    expect(pageVisual).toBeDefined();
    expect(shellSource).toContain('LEVEL0_RUNTIME_VISUAL');
    expect(sceneSource).toContain('LEVEL0_RUNTIME_VISUAL');
    expect(shellSource).not.toMatch(/resolveLevel0RuntimeVisual\(\)/);
    expect(sceneSource).not.toMatch(/resolveLevel0RuntimeVisual\(\)/);
  });

  it('keeps superseded art trials out of the production staging surface', () => {
    const ignoreRules = readFileSync(gitignorePath, 'utf8');
    const supersededPaths = [
      'the-getaway/public/environment/level0/get205-hidzu-four-block-baked-v1/',
      'the-getaway/public/environment/level0/get205-hidzu-four-block-baked-v2/',
      'the-getaway/public/environment/level0/get205-hidzu-v1/',
      'the-getaway/public/environment/level0/get204-gate1/',
      'the-getaway/public/environment/level0/get204-street-v2/',
      'the-getaway/public/environment/level0/get204-city-v2/close.png',
      'the-getaway/public/environment/level0/get204-city-v2/overview.png',
      'the-getaway/public/environment/level0/get204-city-v2/overview-16x10-v2.png',
      'the-getaway/public/environment/level0/get204-city/overview-people-free-v1.png',
      'the-getaway/artifacts/',
    ];

    supersededPaths.forEach((path) => expect(ignoreRules).toContain(path));
    expect(ignoreRules).not.toContain(
      'the-getaway/public/environment/level0/get205-reference-native-production-v4/'
    );
    expect(existsSync(strayListingArtifactPath)).toBe(false);
  });

  it('retires the pre-four-block T5 pipeline without removing the active publisher', () => {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as {
      scripts?: Record<string, string>;
    };
    const t5Scripts = Object.keys(packageJson.scripts ?? {})
      .filter((name) => name.startsWith('art:level0:t5:'))
      .sort();

    expect(t5Scripts).toEqual(['art:level0:t5:production']);
    expect(packageJson.scripts?.['art:level0:t5:production']).toBe(
      'node scripts/build-get205-runtime-assets.mjs'
    );
    retiredPipelinePaths.forEach((path) => expect(existsSync(path)).toBe(false));
  });

  it('ships desktop and mobile profiles that preserve quality without exceeding a 4096 texture edge', () => {
    const profiles = Reflect.get(
      get205Runtime,
      'GET205_HIDZU_RUNTIME_PROFILES'
    ) as Record<'desktop' | 'mobile', RuntimeProfile> | undefined;

    expect(profiles).toBeDefined();
    if (!profiles) return;

    expect(profiles.desktop.layers.filter(({ kind }) => kind === 'architecture-back')).toHaveLength(6);
    expect(profiles.mobile.layers.filter(({ kind }) => kind === 'architecture-back')).toHaveLength(2);
    expect(profiles.desktop.defaultZoom).toBe(2.6);
    expect(profiles.mobile.defaultZoom).toBe(1.05);

    Object.values(profiles).forEach((profile) => {
      expect(profile.layers.length).toBeGreaterThan(1);
      profile.layers.forEach((layer) => {
        expect(Math.max(layer.width, layer.height)).toBeLessThanOrEqual(4096);
        expect(layer.path).toMatch(
          /^environment\/level0\/get205-reference-native-production-v4\/(?:desktop|mobile)\/blue-hour\/.+\.webp$/
        );
      });
    });

    const decodedMobileBytes = profiles.mobile.layers.reduce(
      (total, layer) => total + layer.width * layer.height * 4,
      0
    );
    expect(decodedMobileBytes).toBeLessThanOrEqual(50 * 1024 * 1024);
  });

  it('publishes a hash-checked, bounded production asset manifest', () => {
    expect(existsSync(productionManifestPath)).toBe(true);
    if (!existsSync(productionManifestPath)) return;

    const manifest = JSON.parse(
      readFileSync(productionManifestPath, 'utf8')
    ) as ProductionManifest;
    expect(manifest).toMatchObject({
      schemaVersion: 2,
      id: 'get205-reference-native-production-v4',
      lightingStates: ['dusk', 'blue-hour', 'curfew'],
      source: {
        pack: 'KitBash3D Neo Tokyo 2',
        scene: 'art/references/get205/.generated/reference-native-v6-dense-r1-source-hero/get205-reference-native-v6-dense-r1-source-hero.blend',
        peopleBakedIntoPlate: false,
      },
      transition: {
        crossfadeMilliseconds: 750,
        phaseBoundaryMinutes: { 'blue-hour': 1200, curfew: 1320 },
        prefetchMinutes: { 'blue-hour': 1190, curfew: 1310 },
      },
    });
    expect(manifest.profiles.map(({ id }) => id)).toEqual(['desktop', 'mobile']);

    const budgetByProfile = {
      desktop: 7 * 1024 * 1024,
      mobile: 5 * 1024 * 1024 / 2,
    } as const;
    manifest.profiles.forEach((profile) => {
      const placement = profile.assets.map((asset) => ({
        id: asset.id,
        role: asset.role,
        left: asset.left,
        top: asset.top,
        width: asset.width,
        height: asset.height,
      }));
      expect(new Set(placement.map(({ id }) => id)).size).toBe(placement.length);
      expect(profile.residency.twoSetTransitionPeakBytes).toBe(
        profile.residency.oneSetDecodedBytes * 2
      );

      manifest.lightingStates.forEach((state) => {
        let transferBytes = 0;
        profile.assets.forEach((asset) => {
          const file = asset.states[state];
          const absolute = resolve(repositoryRoot, 'the-getaway/public', file.path);
          expect(file.path).toMatch(
            new RegExp(`^environment/level0/get205-reference-native-production-v4/${profile.id}/${state}/.+\\.webp$`)
          );
          expect(existsSync(absolute)).toBe(true);
          if (!existsSync(absolute)) return;
          expect(statSync(absolute).size).toBe(file.bytes);
          expect(file.bytes).toBeLessThanOrEqual(2 * 1024 * 1024);
          expect(sha256(absolute)).toBe(file.sha256);
          expect(Math.max(asset.width, asset.height)).toBeLessThanOrEqual(4096);
          transferBytes += file.bytes;
        });
        expect(transferBytes).toBe(profile.residency.perStateTransferBytes[state]);
        expect(transferBytes).toBeLessThanOrEqual(budgetByProfile[profile.id]);
      });
    });

    manifest.lightingStates.forEach((state) => {
      const stablePlate = manifest.source.stablePlates[state];
      expect(stablePlate).toMatchObject({ width: 8516, height: 5266 });
      expect(stablePlate.path).toContain(`/runtime/${state}/stable-plate-8516x5266.png`);
      expect(stablePlate.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(stablePlate.bytes).toBeGreaterThan(20 * 1024 * 1024);
    });
  });

  it('uses the authored state plates instead of runtime tint or atmosphere authorities', () => {
    const stateContract = JSON.parse(
      readFileSync(stateContractPath, 'utf8')
    ) as {
      states?: Record<LightingState, unknown>;
      source?: { approvedHero?: { path: string; sha256: string } };
      prohibited?: string[];
    };
    const sceneSource = readFileSync(level0ScenePath, 'utf8');
    const scheduleTreatments = Reflect.get(
      get205Runtime,
      'GET205_HIDZU_SCHEDULE_TREATMENTS'
    );

    expect(Object.keys(stateContract.states ?? {})).toEqual([
      'dusk',
      'blue-hour',
      'curfew',
    ]);
    expect(stateContract.source?.approvedHero).toEqual({
      path: 'art/references/get205/.generated/reference-native-v6-dense-r1-source-hero/dense-r1-blue-hour-source-hero-1440x900.png',
      sha256: 'a779be5d419464c9be50e1cbf565ae150e8fb9201bb6e9cf9cc20ea09874fef2',
    });
    expect(scheduleTreatments).toBeUndefined();
    expect(sceneSource).not.toContain('GET205_HIDZU_SCHEDULE_TREATMENTS');
    expect(sceneSource).not.toContain('scheduleAtmosphere');
    expect(sceneSource).not.toMatch(/setTint\(treatment\.tint\)/);
    expect(stateContract.prohibited).toEqual(
      expect.arrayContaining([
        'post-render-reflection-composite',
        'tint-only-state',
        'cyan-wayfinding',
        'generic-neon-cyberpunk',
      ])
    );
  });
});
