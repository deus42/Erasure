#!/usr/bin/env node

import { createHash } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const sourceManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2-source-hero.json'
);
const liveManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2-live-blue-hour.json'
);
const stateManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2-states.json'
);
const baseLiveManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1-live-blue-hour.json'
);
const baseStateManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1-states.json'
);

const load = (path) => JSON.parse(readFileSync(path, 'utf8'));
const hash = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const relativePath = (path) => path.replace(`${repositoryRoot}/`, '');

function requiredFile(path, label) {
  try {
    if (!statSync(path).isFile()) throw new Error('not a file');
  } catch {
    throw new Error(`missing ${label}: ${relativePath(path)}`);
  }
  return path;
}

function outputPath(root, name) {
  return resolve(repositoryRoot, root, name);
}

function sourcePins() {
  const source = load(sourceManifestPath);
  const root = source.outputs.root;
  const scene = requiredFile(outputPath(root, source.outputs.scene), 'dense-r2 source scene');
  const hero = requiredFile(outputPath(root, source.outputs.rawHero), 'accepted dense-r2 hero');
  return {
    source,
    root,
    scene,
    hero,
  };
}

function buildLive() {
  const base = load(baseLiveManifestPath);
  const { root, scene, hero } = sourcePins();
  const rayPath = requiredFile(outputPath(root, 'live-occluders.json'), 'dense-r2 ray report');
  const ray = load(rayPath);
  const cameraPath = requiredFile(
    resolve(repositoryRoot, base.plateCamera.path),
    'registered v6 plate camera'
  );
  const sceneSha256 = hash(scene);
  if (
    ray.sourceScene.path !== relativePath(scene) ||
    ray.sourceScene.sha256 !== sceneSha256
  ) {
    throw new Error('dense-r2 ray report is not pinned to the accepted source scene');
  }
  if (ray.rayTestDomain.fixedLayerCap !== null || ray.occluderCount < 12) {
    throw new Error('dense-r2 ray report must be uncapped and contain at least 12 occluders');
  }
  const ids = ray.occluders.map((entry) => entry.id);
  if (new Set(ids).size !== ids.length || ids.length !== ray.occluderCount) {
    throw new Error('dense-r2 ray report contains duplicate or inconsistent occluders');
  }

  const live = {
    ...base,
    id: 'get205-reference-native-v6-dense-r2-live-blue-hour',
    source: {
      blendPath: relativePath(scene),
      blendSha256: sceneSha256,
      approvedHeroPath: relativePath(hero),
      approvedHeroSha256: hash(hero),
      peopleBakedIntoPlate: false,
    },
    plateCamera: {
      path: relativePath(cameraPath),
      sha256: hash(cameraPath),
    },
    rayTest: {
      path: relativePath(rayPath),
      sha256: hash(rayPath),
      bodyRayCount: ray.bodyRayCount,
      occluderCount: ray.occluderCount,
      fixedLayerCap: null,
    },
    outputs: {
      ...base.outputs,
      root,
      plate: 'dense-r2-blue-hour-live-plate-8516x5266.png',
    },
    cutoutClusters: ray.occluders.map(({ id, source }) => ({ id, source })),
  };
  writeFileSync(liveManifestPath, `${JSON.stringify(live, null, 2)}\n`);
  process.stdout.write(
    `GET-205 dense-r2 live contract: ${live.cutoutClusters.length} uncapped occluders -> ${relativePath(liveManifestPath)}\n`
  );
}

function buildStates() {
  const base = load(baseStateManifestPath);
  const live = load(liveManifestPath);
  const { root, scene, hero } = sourcePins();
  const platePath = requiredFile(
    outputPath(live.outputs.root, live.outputs.plate),
    'dense-r2 blue-hour live plate'
  );
  const maskPath = requiredFile(
    outputPath(live.outputs.root, live.outputs.maskReport),
    'dense-r2 cutout-mask report'
  );
  const geometryPath = requiredFile(
    outputPath(root, 'state-geometry.json'),
    'dense-r2 state geometry report'
  );
  const masks = load(maskPath);
  const geometry = load(geometryPath);
  if (masks.clusters.length !== live.cutoutClusters.length) {
    throw new Error('dense-r2 cutout masks drifted from the live contract');
  }
  if (
    geometry.sourceScene.path !== relativePath(scene) ||
    geometry.sourceScene.sha256 !== hash(scene)
  ) {
    throw new Error('dense-r2 geometry report is not pinned to the accepted source scene');
  }

  const contract = {
    ...base,
    id: 'get205-reference-native-v6-dense-r2-states',
    source: {
      scene: relativePath(scene),
      sha256: hash(scene),
      geometryFingerprint: geometry.geometry.sha256,
      approvedHero: {
        path: relativePath(hero),
        sha256: hash(hero),
      },
      blueHourPlate: {
        path: relativePath(platePath),
        sha256: hash(platePath),
      },
      camera: live.plateCamera,
      cutoutMasks: {
        path: relativePath(maskPath),
        sha256: hash(maskPath),
        count: masks.clusters.length,
      },
      geometryReport: {
        path: relativePath(geometryPath),
        sha256: hash(geometryPath),
      },
      peopleBakedIntoPlate: false,
    },
    plate: live.fullPlate,
    outputRoot: 'art/references/get205/.generated/reference-native-v6-dense-r2-states',
  };
  writeFileSync(stateManifestPath, `${JSON.stringify(contract, null, 2)}\n`);
  process.stdout.write(
    `GET-205 dense-r2 state contract: ${masks.clusters.length} aligned cutouts -> ${relativePath(stateManifestPath)}\n`
  );
}

const stageIndex = process.argv.indexOf('--stage');
const stage = stageIndex >= 0 ? process.argv[stageIndex + 1] : 'live';
if (stage === 'live') {
  buildLive();
} else if (stage === 'states') {
  buildStates();
} else {
  throw new Error(`unsupported stage: ${stage}`);
}
