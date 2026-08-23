import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');

const sha256 = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const decodeGray = (path, width, height) => {
  if (!existsSync(path)) throw new Error(`GET-205 facade mask is missing: ${path}`);
  const result = spawnSync('ffmpeg', [
    '-v', 'error', '-i', path,
    '-vf', `scale=${width}:${height}:flags=neighbor`,
    '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', 'pipe:1',
  ], {
    encoding: null,
    maxBuffer: width * height + 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(`ffmpeg failed for ${path}: ${result.stderr?.toString('utf8') ?? ''}`);
  }
  if (result.stdout.length !== width * height) {
    throw new Error(`GET-205 facade mask byte mismatch: ${path}`);
  }
  return result.stdout;
};

export const binaryMaskIntersectionOverUnion = (reference, candidate, threshold = 128) => {
  if (reference.length === 0 || reference.length !== candidate.length) {
    throw new Error('GET-205 facade masks must be non-empty and equally registered');
  }
  let intersection = 0;
  let union = 0;
  for (let index = 0; index < reference.length; index += 1) {
    const referenceOn = reference[index] >= threshold;
    const candidateOn = candidate[index] >= threshold;
    if (referenceOn && candidateOn) intersection += 1;
    if (referenceOn || candidateOn) union += 1;
  }
  if (union === 0) throw new Error('GET-205 facade masks have an empty union');
  return intersection / union;
};

const evaluateMassingParity = (manifest) => {
  const width = manifest.camera.width;
  const height = manifest.camera.height;
  const referenceDefinition = manifest.authority.approvedGreyboxBuildingMask;
  const referencePath = resolve(repositoryRoot, referenceDefinition.path);
  if (sha256(referencePath) !== referenceDefinition.sha256) {
    throw new Error('approved greybox building-mask hash drifted');
  }
  const candidatePath = resolve(
    repositoryRoot,
    manifest.outputs.root,
    manifest.outputs.buildingMask
  );
  const intersectionOverUnion = binaryMaskIntersectionOverUnion(
    decodeGray(referencePath, width, height),
    decodeGray(candidatePath, width, height)
  );
  return {
    evidence: manifest.acceptance.massingParity.evidence,
    referenceMask: {
      path: referenceDefinition.path,
      sha256: referenceDefinition.sha256,
    },
    candidateMask: {
      path: candidatePath.replace(`${repositoryRoot}/`, ''),
      sha256: sha256(candidatePath),
    },
    intersectionOverUnion,
    minimumIntersectionOverUnion:
      manifest.acceptance.massingParity.minimumIntersectionOverUnion,
    pass:
      intersectionOverUnion >=
      manifest.acceptance.massingParity.minimumIntersectionOverUnion,
  };
};

export const evaluateFacadeHeroMissionReport = (manifest, renderMetadata) => {
  const errors = [];
  if (manifest.stage !== 'blue-hour-facade-hero-gate' || manifest.state !== 'blue-hour') {
    errors.push('only the blue-hour facade hero is authorized');
  }
  if (manifest.camera.frozen !== true) errors.push('camera must remain frozen');
  if (renderMetadata.engine !== 'CYCLES' || renderMetadata.device !== 'METAL') {
    errors.push('hero must be rendered in Cycles on Metal');
  }
  for (const key of ['stateBakes', 'cutouts', 'mobileProfile', 'runtimeMutation', 'publication']) {
    if (renderMetadata[key] !== false) errors.push(`${key} must remain false`);
  }
  const identity = renderMetadata.identity ?? {};
  const thresholds = manifest.acceptance.missionLegibility;
  if (identity.evidence !== thresholds.evidence) {
    errors.push('identity evidence must use occlusion-aware rendered masks');
  }
  if (identity.meaningfulVisibleCount < thresholds.minimumMeaningfulIdentities) {
    errors.push('fewer than ten meaningful parcel identities remain visible');
  }
  if (identity.largestFrameFraction > thresholds.maximumIdentityFrameFraction) {
    errors.push('one parcel exceeds the hero identity cap');
  }
  const surfaceThresholds = manifest.acceptance.surfaceIdentity;
  if (identity.surfaceEvidence !== surfaceThresholds.evidence) {
    errors.push('surface identity evidence must use raw hero pixels and rendered parcel masks');
  }
  if (
    !Number.isFinite(identity.surfaceDistinctIdentityCount) ||
    identity.surfaceDistinctIdentityCount <
      surfaceThresholds.minimumDistinguishableIdentities
  ) {
    errors.push('fewer than twelve parcel identities are distinguishable by rendered surface');
  }
  if (
    !Number.isFinite(identity.surfaceEligibleIdentityCount) ||
    identity.surfaceEligibleIdentityCount <
      surfaceThresholds.minimumDistinguishableIdentities
  ) {
    errors.push('fewer than twelve parcel identities have enough rendered surface evidence');
  }
  const legibility = renderMetadata.legibility ?? {};
  for (const [category, minimum] of Object.entries(thresholds.minimumPixels)) {
    const key = `${category}Pixels`;
    if (!Number.isFinite(legibility[key]) || legibility[key] < minimum) {
      errors.push(`${key} is below ${minimum}`);
    }
  }
  if (
    !Number.isFinite(legibility.foregroundRoofMaximumParcelFrameHeightFraction) ||
    legibility.foregroundRoofMaximumParcelFrameHeightFraction >
      thresholds.maximumForegroundRoofFrameHeightFraction
  ) {
    errors.push('foreground roof span exceeds the approved greybox cap');
  }
  const massingParity = renderMetadata.massingParity ?? {};
  if (
    massingParity.evidence !== manifest.acceptance.massingParity.evidence ||
    massingParity.pass !== true
  ) {
    errors.push('dressed building silhouette is below the approved greybox IoU floor');
  }
  return { valid: errors.length === 0, errors };
};

export const validateFacadeHeroMissionReport = ({ manifestPath, renderMetadataPath }) => {
  for (const path of [manifestPath, renderMetadataPath]) {
    if (!existsSync(path)) throw new Error(`GET-205 facade hero evidence is missing: ${path}`);
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const renderMetadata = JSON.parse(readFileSync(renderMetadataPath, 'utf8'));
  const massingParity = evaluateMassingParity(manifest);
  const evaluated = evaluateFacadeHeroMissionReport(manifest, {
    ...renderMetadata,
    massingParity,
  });
  return {
    schemaVersion: 1,
    id: 'get205-reference-native-v6-facade-hero-mission-validation',
    ticket: 'GET-205',
    ...evaluated,
    camera: renderMetadata.camera,
    identity: renderMetadata.identity,
    legibility: renderMetadata.legibility,
    massingParity,
  };
};

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const manifestPath = resolve(
    repositoryRoot,
    'art/blender/get205/manifests/reference-native-v6-facade-hero.json'
  );
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const report = validateFacadeHeroMissionReport({
    manifestPath,
    renderMetadataPath: resolve(repositoryRoot, manifest.outputs.root, 'render-metadata.json'),
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.valid) process.exitCode = 1;
}
