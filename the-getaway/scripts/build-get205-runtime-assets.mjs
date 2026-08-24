import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assertPlacementParity } from './get205-state-foregrounds.mjs';
import { publishValidatedDirectory } from './get205-publication.mjs';

const scriptRoot = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(scriptRoot, '..');
const repositoryRoot = resolve(appRoot, '..');
const sourceRoot = resolve(
  repositoryRoot,
  'art/references/get205/.generated/reference-native-v6-dense-r2-states'
);
const stateContractPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2-states.json'
);
const denseR2LayoutPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2.json'
);
const sharedStateScenePath = resolve(
  repositoryRoot,
  'art/references/get205/.generated/reference-native-v6-dense-r2-source-hero/get205-reference-native-v6-dense-r2-source-hero.blend'
);
const PLATE = { width: 8516, height: 5266 };
const MOBILE_PLATE = { width: 4258, height: 2633 };
const FOREGROUND_CLUSTER_COUNT = JSON.parse(
  readFileSync(stateContractPath, 'utf8')
).source.cutoutMasks.count;
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-production-v5.json'
);
export const GET205_PRODUCTION_ID = 'get205-reference-native-production-v5';
const publicRoot = resolve(
  appRoot,
  `public/environment/level0/${GET205_PRODUCTION_ID}`
);
const stagingParent = resolve(
  appRoot,
  `public/environment/level0/.${GET205_PRODUCTION_ID}-staging`
);
const publicPrefix = `environment/level0/${GET205_PRODUCTION_ID}`;
const cwebp = process.env.CWEBP_BIN ?? 'cwebp';

export const GET205_LIGHTING_STATES = ['dusk', 'blue-hour', 'curfew'];

const roundSix = (value) => Math.round(value * 1_000_000) / 1_000_000;

export const deriveGet205CameraClamp = (edgeSafety) => {
  const playable = edgeSafety?.protectedPlayableProjectedBounds;
  const viewport = edgeSafety?.largestViewportScene;
  const values = [
    playable?.minimum?.x,
    playable?.minimum?.y,
    playable?.maximum?.x,
    playable?.maximum?.y,
    viewport?.width,
    viewport?.height,
  ];
  if (
    values.some((value) => !Number.isFinite(value)) ||
    viewport.width <= 0 ||
    viewport.height <= 0 ||
    playable.minimum.x >= playable.maximum.x ||
    playable.minimum.y >= playable.maximum.y
  ) {
    throw new Error('GET-205 edge-safety camera domain is invalid');
  }

  return {
    left: roundSix(playable.minimum.x - viewport.width / 2),
    top: roundSix(playable.minimum.y - viewport.height / 2),
    right: roundSix(playable.maximum.x + viewport.width / 2),
    bottom: roundSix(playable.maximum.y + viewport.height / 2),
  };
};

const denseR2Layout = JSON.parse(readFileSync(denseR2LayoutPath, 'utf8'));
export const GET205_CAMERA_CLAMP = deriveGet205CameraClamp(denseR2Layout.edgeSafety);

const acceptedLiveCamera = denseR2Layout.cameraDerivation?.accepted;
if (
  acceptedLiveCamera?.role !== 'live-player-follow' ||
  acceptedLiveCamera?.basis !== 'accepted-v6-recovery-r8-camera'
) {
  throw new Error('GET-205 accepted live camera contract is missing or invalid');
}
export const GET205_LIVE_CAMERA_TARGET = acceptedLiveCamera.targetLayout;

export const deriveGet205CameraFollowOffsets = ({ junction, target }) => ({
  x: roundSix((target.x - target.y - (junction.x - junction.y)) * 32),
  y: roundSix((junction.x + junction.y - target.x - target.y) * 16),
});

export const GET205_CAMERA_FOLLOW_OFFSETS = deriveGet205CameraFollowOffsets({
  junction: denseR2Layout.junction.point,
  target: GET205_LIVE_CAMERA_TARGET,
});

export const GET205_MOBILE_CAMERA_FOLLOW_OFFSETS = {
  x: GET205_CAMERA_FOLLOW_OFFSETS.x,
  y: acceptedLiveCamera.mobileFollowOffsetScenePixels,
};

export const GET205_PROFILE_CONTRACTS = {
  desktop: {
    expectedAssets: 6 + FOREGROUND_CLUSTER_COUNT,
    encodingQuality: 92,
    maximumTransferBytes: 7 * 1024 * 1024,
    maximumOneSetDecodedBytes: 200 * 1024 * 1024,
  },
  mobile: {
    expectedAssets: 2 + FOREGROUND_CLUSTER_COUNT,
    encodingQuality: 90,
    maximumTransferBytes: 5 * 1024 * 1024 / 2,
    maximumOneSetDecodedBytes: 50 * 1024 * 1024,
  },
};

const PROFILE_CONTRACTS = {
  desktop: {
    id: 'desktop',
    selection: 'viewport-width-greater-than-820',
    fullPlate: { ...PLATE },
    renderZoom: 2,
    initialZoom: 2.6,
    minimumZoom: 1.4,
    cameraFollowOffsetXScenePixels: GET205_CAMERA_FOLLOW_OFFSETS.x,
    cameraFollowOffsetScenePixels: GET205_CAMERA_FOLLOW_OFFSETS.y,
    cameraClamp: GET205_CAMERA_CLAMP,
    ...GET205_PROFILE_CONTRACTS.desktop,
  },
  mobile: {
    id: 'mobile',
    selection: 'viewport-width-at-most-820',
    fullPlate: { ...MOBILE_PLATE },
    renderZoom: 1,
    initialZoom: 2.36,
    minimumZoom: 1.4,
    cameraFollowOffsetXScenePixels: GET205_MOBILE_CAMERA_FOLLOW_OFFSETS.x,
    cameraFollowOffsetScenePixels: GET205_MOBILE_CAMERA_FOLLOW_OFFSETS.y,
    cameraClamp: GET205_CAMERA_CLAMP,
    ...GET205_PROFILE_CONTRACTS.mobile,
  },
};

const DESKTOP_TILES = [
  { id: 'north-west', left: 0, top: 0, width: 2842, height: 2635 },
  { id: 'north-centre', left: 2838, top: 0, width: 2842, height: 2635 },
  { id: 'north-east', left: 5674, top: 0, width: 2842, height: 2635 },
  { id: 'south-west', left: 0, top: 2631, width: 2842, height: 2635 },
  { id: 'south-centre', left: 2838, top: 2631, width: 2842, height: 2635 },
  { id: 'south-east', left: 5674, top: 2631, width: 2842, height: 2635 },
];

const MOBILE_TILES = [
  { id: 'west', srcLeft: 0, srcWidth: 4262, left: 0, width: 2131 },
  { id: 'east', srcLeft: 4254, srcWidth: 4262, left: 2127, width: 2131 },
];

const digest = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const requireFile = (path, label) => {
  if (!existsSync(path)) throw new Error(`Missing ${label}: ${path}`);
};

const readJson = (path, label) => {
  requireFile(path, label);
  return JSON.parse(readFileSync(path, 'utf8'));
};

const pngDimensions = (path) => {
  const header = readFileSync(path).subarray(0, 24);
  if (
    header.length < 24 ||
    header.toString('hex', 0, 8) !== '89504e470d0a1a0a'
  ) {
    throw new Error(`Expected a PNG source asset: ${path}`);
  }
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
};

const placementFrom = (asset) => {
  const placement = {
    id: asset.id,
    role: asset.role,
    left: asset.left,
    top: asset.top,
    width: asset.width,
    height: asset.height,
  };
  if (asset.clusterId !== undefined) placement.clusterId = asset.clusterId;
  if (asset.depthAnchor !== undefined) placement.depthAnchor = asset.depthAnchor;
  return placement;
};

const stateFileFrom = (asset) => ({
  path: asset.path,
  sha256: asset.sha256,
  bytes: asset.bytes,
});

export const combineStateAssets = (stateAssets) => {
  const stateKeys = Object.keys(stateAssets);
  if (JSON.stringify(stateKeys) !== JSON.stringify(GET205_LIGHTING_STATES)) {
    throw new Error(`GET-205 state asset order mismatch: ${stateKeys.join(', ')}`);
  }
  const canonical = stateAssets.dusk;
  if (!Array.isArray(canonical) || canonical.length === 0) {
    throw new Error('GET-205 state asset matrix is empty');
  }
  for (const state of GET205_LIGHTING_STATES) {
    if (stateAssets[state].length !== canonical.length) {
      throw new Error(`GET-205 ${state} asset count drift`);
    }
  }

  return canonical.map((asset, index) => {
    const placement = placementFrom(asset);
    const states = {};
    for (const state of GET205_LIGHTING_STATES) {
      const candidate = stateAssets[state][index];
      if (JSON.stringify(placementFrom(candidate)) !== JSON.stringify(placement)) {
        throw new Error(`GET-205 placement drift for ${asset.id} in ${state}`);
      }
      states[state] = stateFileFrom(candidate);
    }
    return { ...placement, states };
  });
};

export const summarizeProfileResidency = (profile) => {
  const perStateTransferBytes = Object.fromEntries(
    GET205_LIGHTING_STATES.map((state) => [
      state,
      profile.assets.reduce((total, asset) => total + asset.states[state].bytes, 0),
    ])
  );
  const oneSetDecodedBytes = profile.assets.reduce(
    (total, asset) => total + asset.width * asset.height * 4,
    0
  );
  return {
    perStateTransferBytes,
    oneSetDecodedBytes,
    twoSetTransitionPeakBytes: oneSetDecodedBytes * 2,
  };
};

const runCwebp = (input, output, quality, options = []) => {
  mkdirSync(dirname(output), { recursive: true });
  execFileSync(
    cwebp,
    [
      '-quiet',
      '-q',
      String(quality),
      '-m',
      '6',
      '-mt',
      ...options,
      input,
      '-o',
      output,
    ],
    { stdio: 'inherit' }
  );
};

const stagedAssetRecord = (stagingRoot, output, metadata) => ({
  ...metadata,
  path: `${publicPrefix}/${relative(stagingRoot, output).replaceAll('\\', '/')}`,
  sha256: digest(output),
  bytes: statSync(output).size,
});

const stateSource = (state) => {
  const stateRoot = resolve(sourceRoot, 'runtime', state);
  const stablePlate = resolve(stateRoot, `stable-plate-${PLATE.width}x${PLATE.height}.png`);
  const foregroundMetadata = resolve(stateRoot, 'foreground-layers.json');
  const productionMetadata = resolve(stateRoot, 'metadata.json');
  const stateScene = sharedStateScenePath;
  requireFile(stablePlate, `${state} stable plate`);
  requireFile(foregroundMetadata, `${state} foreground metadata`);
  requireFile(productionMetadata, `${state} production metadata`);
  requireFile(stateScene, `${state} Blender scene`);
  return {
    stateRoot,
    stablePlate,
    foregroundMetadata,
    foregrounds: readJson(foregroundMetadata, `${state} foreground metadata`),
    productionMetadata: readJson(productionMetadata, `${state} production metadata`),
    stateScene,
  };
};

const validateSourceMatrix = (sources, stateContract) => {
  const canonicalForegrounds = sources['blue-hour'].foregrounds;
  if (canonicalForegrounds.length !== FOREGROUND_CLUSTER_COUNT) {
    throw new Error(
      `GET-205 requires ${FOREGROUND_CLUSTER_COUNT} ray-tested foregrounds, found ${canonicalForegrounds.length}`
    );
  }
  const geometryAfter = new Set();
  for (const state of GET205_LIGHTING_STATES) {
    const source = sources[state];
    if (pngDimensions(source.stablePlate).width !== PLATE.width ||
        pngDimensions(source.stablePlate).height !== PLATE.height) {
      throw new Error(`GET-205 ${state} stable plate dimensions drifted`);
    }
    assertPlacementParity(canonicalForegrounds, source.foregrounds);
    source.foregrounds.forEach((entry) => {
      requireFile(resolve(repositoryRoot, entry.path), `${state} ${entry.clusterId} foreground`);
      const dimensions = pngDimensions(resolve(repositoryRoot, entry.path));
      if (dimensions.width !== entry.crop.width || dimensions.height !== entry.crop.height) {
        throw new Error(`GET-205 ${state} foreground crop dimensions drifted for ${entry.clusterId}`);
      }
    });
    const metadata = source.productionMetadata;
    if (
      metadata.state !== state ||
      metadata.sourceScene !== stateContract.source.scene ||
      metadata.sourceSceneSha256 !== stateContract.source.sha256 ||
      metadata.peopleBakedIntoPlate !== false ||
      metadata.geometryBefore.sha256 !== stateContract.source.geometryFingerprint ||
      metadata.geometryAfter.sha256 !== stateContract.source.geometryFingerprint ||
      metadata.geometryBefore.objectCount !== metadata.geometryAfter.objectCount
    ) {
      throw new Error(`GET-205 ${state} production registration is not immutable`);
    }
    geometryAfter.add(metadata.geometryAfter.sha256);
  }
  if (geometryAfter.size !== 1) {
    throw new Error('GET-205 cleaned geometry differs between lighting states');
  }
  return { canonicalForegrounds, postCleanupGeometryFingerprint: [...geometryAfter][0] };
};

const buildDesktopState = ({ state, quality, source, stagingRoot }) => {
  const assets = [];
  for (const tile of DESKTOP_TILES) {
    const output = resolve(
      stagingRoot,
      'desktop',
      state,
      `background-${tile.id}.webp`
    );
    runCwebp(source.stablePlate, output, quality, [
      '-crop',
      String(tile.left),
      String(tile.top),
      String(tile.width),
      String(tile.height),
    ]);
    assets.push(stagedAssetRecord(stagingRoot, output, {
      ...tile,
      id: `background.${tile.id}`,
      role: 'architecture-back',
    }));
  }
  for (const entry of source.foregrounds) {
    const fileName = `${entry.clusterId.replaceAll('.', '-')}.webp`;
    const input = resolve(repositoryRoot, entry.path);
    const output = resolve(stagingRoot, 'desktop', state, 'foreground', fileName);
    runCwebp(input, output, quality);
    assets.push(stagedAssetRecord(stagingRoot, output, {
      id: `foreground.${entry.clusterId}`,
      role: 'architecture-front',
      clusterId: entry.clusterId,
      left: entry.crop.left,
      top: entry.crop.top,
      width: entry.crop.width,
      height: entry.crop.height,
      depthAnchor: entry.depthAnchor,
    }));
  }
  return assets;
};

const buildMobileState = ({ state, quality, source, stagingRoot }) => {
  const assets = [];
  for (const tile of MOBILE_TILES) {
    const output = resolve(
      stagingRoot,
      'mobile',
      state,
      `background-${tile.id}.webp`
    );
    runCwebp(source.stablePlate, output, quality, [
      '-crop',
      String(tile.srcLeft),
      '0',
      String(tile.srcWidth),
      String(PLATE.height),
      '-resize',
      String(tile.width),
      String(MOBILE_PLATE.height),
    ]);
    assets.push(stagedAssetRecord(stagingRoot, output, {
      id: `background.${tile.id}`,
      role: 'architecture-back',
      left: tile.left,
      top: 0,
      width: tile.width,
      height: MOBILE_PLATE.height,
    }));
  }
  for (const entry of source.foregrounds) {
    const fileName = `${entry.clusterId.replaceAll('.', '-')}.webp`;
    const input = resolve(repositoryRoot, entry.path);
    const output = resolve(stagingRoot, 'mobile', state, 'foreground', fileName);
    const width = Math.max(1, Math.round(entry.crop.width / 2));
    const height = Math.max(1, Math.round(entry.crop.height / 2));
    runCwebp(input, output, quality, ['-resize', String(width), String(height)]);
    assets.push(stagedAssetRecord(stagingRoot, output, {
      id: `foreground.${entry.clusterId}`,
      role: 'architecture-front',
      clusterId: entry.clusterId,
      left: Math.round(entry.crop.left / 2),
      top: Math.round(entry.crop.top / 2),
      width,
      height,
      depthAnchor: entry.depthAnchor,
    }));
  }
  return assets;
};

const stateTransfer = (assets) => assets.reduce((total, asset) => total + asset.bytes, 0);

const buildProfileMatrix = ({ profileId, sources, stagingRoot }) => {
  const contract = PROFILE_CONTRACTS[profileId];
  const quality = contract.encodingQuality;
  rmSync(resolve(stagingRoot, profileId), { recursive: true, force: true });
  const stateAssets = Object.fromEntries(
    GET205_LIGHTING_STATES.map((state) => [
      state,
      profileId === 'desktop'
        ? buildDesktopState({ state, quality, source: sources[state], stagingRoot })
        : buildMobileState({ state, quality, source: sources[state], stagingRoot }),
    ])
  );
  const largestState = Math.max(
    ...GET205_LIGHTING_STATES.map((state) => stateTransfer(stateAssets[state]))
  );
  if (largestState > contract.maximumTransferBytes) {
    throw new Error(
      `GET-205 ${profileId} payload ${largestState} exceeds the accepted production budget ${contract.maximumTransferBytes}`
    );
  }
  return { quality, stateAssets };
};

const sourceFileRecord = (path) => ({
  path: relative(repositoryRoot, path).replaceAll('\\', '/'),
  sha256: digest(path),
  bytes: statSync(path).size,
});

const buildManifest = ({
  stateContract,
  sources,
  sourceValidation,
  desktopBuild,
  mobileBuild,
}) => {
  const profiles = [desktopBuild, mobileBuild].map(({ profileId, build }) => {
    const contract = PROFILE_CONTRACTS[profileId];
    const profile = {
      id: contract.id,
      selection: contract.selection,
      fullPlate: contract.fullPlate,
      renderZoom: contract.renderZoom,
      initialZoom: contract.initialZoom,
      minimumZoom: contract.minimumZoom,
      cameraFollowOffsetXScenePixels: contract.cameraFollowOffsetXScenePixels,
      cameraFollowOffsetScenePixels: contract.cameraFollowOffsetScenePixels,
      cameraClamp: contract.cameraClamp,
      assets: combineStateAssets(build.stateAssets),
    };
    return {
      ...profile,
      residency: summarizeProfileResidency(profile),
    };
  });
  const budgets = Object.fromEntries(profiles.map((profile) => {
    const contract = PROFILE_CONTRACTS[profile.id];
    return [profile.id, {
      basis: 'production-v4 measured budget retained for dense-r2 publication 2026-08-24',
      maximumTransferBytes: contract.maximumTransferBytes,
      maximumOneSetDecodedBytes: contract.maximumOneSetDecodedBytes,
      actualTransferBytes: profile.residency.perStateTransferBytes,
      oneSetDecodedBytes: profile.residency.oneSetDecodedBytes,
      twoSetTransitionPeakBytes: profile.residency.twoSetTransitionPeakBytes,
    }];
  }));

  return {
    schemaVersion: 2,
    id: GET205_PRODUCTION_ID,
    ticket: 'GET-205',
    lightingStates: GET205_LIGHTING_STATES,
    source: {
      pack: 'KitBash3D Neo Tokyo 2',
      scene: stateContract.source.scene,
      sceneSha256: stateContract.source.sha256,
      geometryFingerprint: stateContract.source.geometryFingerprint,
      postCleanupGeometryFingerprint: sourceValidation.postCleanupGeometryFingerprint,
      peopleBakedIntoPlate: false,
      authoring: 'blender-baked-kitbash-master',
      stablePlates: Object.fromEntries(
        GET205_LIGHTING_STATES.map((state) => [
          state,
          { ...sourceFileRecord(sources[state].stablePlate), ...PLATE },
        ])
      ),
      stateScenes: Object.fromEntries(
        GET205_LIGHTING_STATES.map((state) => [state, sourceFileRecord(sources[state].stateScene)])
      ),
    },
    transition: {
      crossfadeMilliseconds: 750,
      phaseBoundaryMinutes: { 'blue-hour': 20 * 60, curfew: 22 * 60 },
      prefetchMinutes: { 'blue-hour': 19 * 60 + 50, curfew: 21 * 60 + 50 },
    },
    encoding: {
      format: 'webp',
      method: 6,
      desktopQuality: desktopBuild.build.quality,
      mobileQuality: mobileBuild.build.quality,
    },
    budgets,
    profiles,
  };
};

export const validateProductionAssetRoot = (assetRoot) => {
  const manifestFile = resolve(assetRoot, 'manifest.json');
  const manifest = readJson(manifestFile, 'GET-205 production manifest');
  if (
    manifest.schemaVersion !== 2 ||
    manifest.id !== GET205_PRODUCTION_ID ||
    JSON.stringify(manifest.lightingStates) !== JSON.stringify(GET205_LIGHTING_STATES)
  ) {
    throw new Error('GET-205 production manifest is not schema v2');
  }
  if (JSON.stringify(Object.keys(manifest.source.stablePlates)) !== JSON.stringify(GET205_LIGHTING_STATES)) {
    throw new Error('GET-205 stable-plate provenance is incomplete');
  }
  for (const profile of manifest.profiles) {
    const contract = PROFILE_CONTRACTS[profile.id];
    if (!contract || profile.assets.length !== contract.expectedAssets) {
      throw new Error(`GET-205 ${profile.id} asset matrix is incomplete`);
    }
    if (JSON.stringify(profile.cameraClamp) !== JSON.stringify(contract.cameraClamp)) {
      throw new Error(`GET-205 ${profile.id} camera clamp drifted`);
    }
    const seenPaths = new Set();
    for (const asset of profile.assets) {
      if (Math.max(asset.width, asset.height) > 4096) {
        throw new Error(`GET-205 texture edge exceeds 4096: ${asset.id}`);
      }
      if (JSON.stringify(Object.keys(asset.states)) !== JSON.stringify(GET205_LIGHTING_STATES)) {
        throw new Error(`GET-205 ${asset.id} state matrix is incomplete`);
      }
      for (const state of GET205_LIGHTING_STATES) {
        const file = asset.states[state];
        if (!file.path.startsWith(`${publicPrefix}/`)) {
          throw new Error(`GET-205 ${asset.id} has an unsafe public path`);
        }
        if (seenPaths.has(file.path)) {
          throw new Error(`GET-205 duplicate public asset path: ${file.path}`);
        }
        seenPaths.add(file.path);
        const absolute = resolve(assetRoot, file.path.slice(publicPrefix.length + 1));
        requireFile(absolute, `${profile.id} ${state} ${asset.id}`);
        if (statSync(absolute).size !== file.bytes || digest(absolute) !== file.sha256) {
          throw new Error(`GET-205 hash or byte drift: ${file.path}`);
        }
      }
    }
    const residency = summarizeProfileResidency(profile);
    if (JSON.stringify(residency) !== JSON.stringify(profile.residency)) {
      throw new Error(`GET-205 ${profile.id} residency report drifted`);
    }
    if (residency.oneSetDecodedBytes > contract.maximumOneSetDecodedBytes) {
      throw new Error(`GET-205 ${profile.id} decoded residency exceeds its accepted production budget`);
    }
    for (const state of GET205_LIGHTING_STATES) {
      if (residency.perStateTransferBytes[state] > contract.maximumTransferBytes) {
        throw new Error(`GET-205 ${profile.id} ${state} payload exceeds its accepted production budget`);
      }
    }
  }
  return manifest;
};

const main = () => {
  const stateContract = readJson(stateContractPath, 'GET-205 state contract');
  const sources = Object.fromEntries(
    GET205_LIGHTING_STATES.map((state) => [state, stateSource(state)])
  );
  const sourceValidation = validateSourceMatrix(sources, stateContract);
  mkdirSync(stagingParent, { recursive: true });
  const stagingRoot = resolve(
    stagingParent,
    `run-${Date.now()}-${randomUUID()}`
  );
  mkdirSync(stagingRoot, { recursive: true });
  try {
    const desktopBuild = {
      profileId: 'desktop',
      build: buildProfileMatrix({ profileId: 'desktop', sources, stagingRoot }),
    };
    const mobileBuild = {
      profileId: 'mobile',
      build: buildProfileMatrix({ profileId: 'mobile', sources, stagingRoot }),
    };
    const manifest = buildManifest({
      stateContract,
      sources,
      sourceValidation,
      desktopBuild,
      mobileBuild,
    });
    writeFileSync(resolve(stagingRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    publishValidatedDirectory({
      targetRoot: publicRoot,
      targetBasename: GET205_PRODUCTION_ID,
      stagingParent,
      stagingRoot,
      validateStaged: validateProductionAssetRoot,
      validatePublished: validateProductionAssetRoot,
    });
    const temporaryManifest = `${manifestPath}.${process.pid}.${randomUUID()}.tmp`;
    mkdirSync(dirname(manifestPath), { recursive: true });
    copyFileSync(resolve(publicRoot, 'manifest.json'), temporaryManifest);
    renameSync(temporaryManifest, manifestPath);
    const published = validateProductionAssetRoot(publicRoot);
    console.log(JSON.stringify({
      id: published.id,
      schemaVersion: published.schemaVersion,
      encoding: published.encoding,
      budgets: published.budgets,
    }, null, 2));
  } finally {
    rmSync(stagingRoot, { recursive: true, force: true });
  }
};

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main();
}
