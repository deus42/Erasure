import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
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

const scriptRoot = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(scriptRoot, '..');
const repositoryRoot = resolve(appRoot, '..');
const generatedRoot = resolve(
  repositoryRoot,
  'art/blender/get205/.generated/wet-blue-black-v4/states/runtime'
);
const canonicalState = 'blue-hour';
const targetStates = ['dusk', 'curfew'];

const digest = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const registration = (entry) => ({
  clusterId: entry.clusterId,
  crop: entry.crop,
  depthAnchor: entry.depthAnchor,
  targetLayout: entry.targetLayout,
  renderZoom: entry.renderZoom,
  colorSource: entry.colorSource,
  fullPlate: entry.fullPlate,
});

export const placementSignature = (entries) =>
  JSON.stringify(entries.map(registration));

export const assertPlacementParity = (canonical, candidate) => {
  if (placementSignature(candidate) !== placementSignature(canonical)) {
    throw new Error('GET-205 foreground registration drift between lighting states');
  }
};

export const toDerivedForegroundEntry = (canonical, file) => ({
  ...canonical,
  path: file.path,
  sha256: file.sha256,
  bytes: file.bytes,
  alphaSha256: file.alphaSha256,
});

const requireFile = (path, label) => {
  if (!existsSync(path)) throw new Error(`Missing ${label}: ${path}`);
};

const pngDimensions = (path) => {
  const header = readFileSync(path).subarray(0, 24);
  if (
    header.length < 24 ||
    header.toString('hex', 0, 8) !== '89504e470d0a1a0a'
  ) {
    throw new Error(`Expected a PNG foreground: ${path}`);
  }
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
};

const alphaDigest = (path, width, height, ffmpeg) => {
  const result = spawnSync(
    ffmpeg,
    [
      '-v',
      'error',
      '-i',
      path,
      '-vf',
      'alphaextract',
      '-frames:v',
      '1',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'gray',
      'pipe:1',
    ],
    { encoding: null, maxBuffer: width * height + 1024 * 1024 }
  );
  if (result.status !== 0 || result.stdout.length !== width * height) {
    throw new Error(
      `Unable to verify GET-205 foreground alpha for ${path}: ${result.stderr?.toString('utf8') ?? ''}`
    );
  }
  return createHash('sha256').update(result.stdout).digest('hex');
};

const composeRegisteredForeground = ({
  stablePlate,
  canonicalForeground,
  output,
  crop,
  ffmpeg,
}) => {
  const filter =
    `[0:v]crop=${crop.width}:${crop.height}:${crop.left}:${crop.top},format=rgba[base];` +
    '[1:v]alphaextract[alpha];[base][alpha]alphamerge[out]';
  execFileSync(
    ffmpeg,
    [
      '-y',
      '-loglevel',
      'error',
      '-i',
      stablePlate,
      '-i',
      canonicalForeground,
      '-filter_complex',
      filter,
      '-map',
      '[out]',
      '-frames:v',
      '1',
      output,
    ],
    { stdio: 'inherit' }
  );
};

export const deriveStateForegrounds = ({
  state,
  canonicalEntries,
  stablePlate,
  outputRoot,
  repoRoot = repositoryRoot,
  ffmpeg = process.env.FFMPEG_BIN ?? 'ffmpeg',
}) => {
  requireFile(stablePlate, `${state} stable plate`);
  const stateRoot = resolve(outputRoot, state);
  const targetRoot = resolve(stateRoot, 'foreground');
  const stagingRoot = resolve(
    stateRoot,
    `.foreground-staging-${process.pid}-${randomUUID()}`
  );
  const backupRoot = resolve(
    stateRoot,
    `.foreground-backup-${process.pid}-${randomUUID()}`
  );
  mkdirSync(stagingRoot, { recursive: true });
  const entries = [];

  try {
    for (const canonical of canonicalEntries) {
      const canonicalForeground = resolve(repoRoot, canonical.path);
      requireFile(canonicalForeground, `${canonical.clusterId} canonical foreground`);
      const fileName = `${canonical.clusterId.replaceAll('.', '-')}.png`;
      const stagedOutput = resolve(stagingRoot, fileName);
      composeRegisteredForeground({
        stablePlate,
        canonicalForeground,
        output: stagedOutput,
        crop: canonical.crop,
        ffmpeg,
      });
      const dimensions = pngDimensions(stagedOutput);
      if (
        dimensions.width !== canonical.crop.width ||
        dimensions.height !== canonical.crop.height
      ) {
        throw new Error(`GET-205 ${state} foreground dimensions drifted for ${canonical.clusterId}`);
      }
      const canonicalAlpha = alphaDigest(
        canonicalForeground,
        canonical.crop.width,
        canonical.crop.height,
        ffmpeg
      );
      const stagedAlpha = alphaDigest(
        stagedOutput,
        canonical.crop.width,
        canonical.crop.height,
        ffmpeg
      );
      if (stagedAlpha !== canonicalAlpha) {
        throw new Error(`GET-205 ${state} foreground alpha drifted for ${canonical.clusterId}`);
      }
      const finalPath = resolve(targetRoot, fileName);
      entries.push(
        toDerivedForegroundEntry(canonical, {
          path: relative(repoRoot, finalPath).replaceAll('\\', '/'),
          sha256: digest(stagedOutput),
          bytes: statSync(stagedOutput).size,
          alphaSha256: stagedAlpha,
        })
      );
    }
    assertPlacementParity(canonicalEntries, entries);

    const metadataPath = resolve(stateRoot, 'foreground-layers.json');
    const stagedMetadataPath = resolve(
      stateRoot,
      `.foreground-layers-${process.pid}-${randomUUID()}.json`
    );
    writeFileSync(stagedMetadataPath, `${JSON.stringify(entries, null, 2)}\n`);
    if (existsSync(targetRoot)) renameSync(targetRoot, backupRoot);
    try {
      renameSync(stagingRoot, targetRoot);
      renameSync(stagedMetadataPath, metadataPath);
      rmSync(backupRoot, { recursive: true, force: true });
    } catch (error) {
      rmSync(targetRoot, { recursive: true, force: true });
      if (existsSync(backupRoot)) renameSync(backupRoot, targetRoot);
      rmSync(stagedMetadataPath, { force: true });
      throw error;
    }
    return entries;
  } catch (error) {
    rmSync(stagingRoot, { recursive: true, force: true });
    rmSync(backupRoot, { recursive: true, force: true });
    throw error;
  }
};

const main = () => {
  const canonicalMetadata = resolve(
    generatedRoot,
    canonicalState,
    'foreground-layers.json'
  );
  requireFile(canonicalMetadata, 'blue-hour foreground metadata');
  const canonicalEntries = JSON.parse(readFileSync(canonicalMetadata, 'utf8'));
  if (canonicalEntries.length !== 16) {
    throw new Error(`Expected 16 canonical foregrounds, found ${canonicalEntries.length}`);
  }
  for (const state of targetStates) {
    const entries = deriveStateForegrounds({
      state,
      canonicalEntries,
      stablePlate: resolve(
        generatedRoot,
        state,
        'stable-people-free-6400x3600.png'
      ),
      outputRoot: generatedRoot,
    });
    console.log(`GET-205 ${state} foregrounds: ${entries.length} aligned layers`);
  }
};

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main();
}
