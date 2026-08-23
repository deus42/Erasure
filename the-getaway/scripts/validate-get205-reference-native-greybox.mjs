import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export {
  evaluateReferenceNativeProjectionPreflight,
  solveReferenceNativeCamera,
} from './validate-get205-reference-native-projection.mjs';
import { solveReferenceNativeCamera } from './validate-get205-reference-native-projection.mjs';

export const loadGreyboxManifest = (path) => {
  if (!existsSync(path)) throw new Error(`missing GET-205 v6 manifest: ${path}`);
  return JSON.parse(readFileSync(path, 'utf8'));
};

export const evaluateGreyboxReport = (manifest, report) => {
  const errors = [];
  if (!report?.camera?.valid || report.camera?.frozen !== true) {
    errors.push('camera baseline must satisfy all facts and remain frozen');
  }
  const scene = report?.scene ?? {};
  if (scene.parcels !== 27) errors.push('scene must contain 27 parcel identities');
  if (scene.fixtures !== 5) errors.push('scene must contain five manifest fixtures');
  if (scene.presence !== 7) errors.push('scene must contain seven authored presence slots');
  if (scene.rawFrameHasLabels !== false) errors.push('raw frame must be label-free');
  if (scene.randomAmbientAllocation !== false) errors.push('random ambient population is prohibited');
  if (scene.facadeAuthoring !== false || scene.lookDevelopment !== false) {
    errors.push('facade and look development remain blocked');
  }
  if (scene.runtimeMutation !== false) errors.push('runtime mutation remains blocked');

  const identity = report?.identity ?? {};
  const gate = manifest.identityContributionGate;
  if (identity.evidence !== gate.evidence) {
    errors.push('identity evidence must come from occlusion-aware rendered masks');
  }
  if (identity.meaningfulVisibleCount < gate.heroMinimumVisibleIdentities) {
    errors.push('fewer than ten meaningful parcel identities are visible');
  }
  if (identity.largestFrameFraction > gate.maximumFrameFractionPerIdentity) {
    errors.push('one parcel exceeds the 15 percent hero-frame identity cap');
  }
  const legibility = report?.legibility ?? {};
  const minimumLegibilityPixels = {
    barrierPixels: 180,
    terminalsPixels: 700,
    transitPresencePixels: 80,
    cafePresencePixels: 60,
    dronePixels: 180,
    sneakMouthPixels: 2_500,
  };
  for (const [key, minimum] of Object.entries(minimumLegibilityPixels)) {
    if (!Number.isFinite(legibility[key]) || legibility[key] < minimum) {
      errors.push(`${key} is below the raw-frame legibility floor of ${minimum} pixels`);
    }
  }
  const foregroundRoofFraction = legibility.foregroundRoofMaximumParcelFrameHeightFraction ??
    legibility.foregroundRoofFrameHeightFraction;
  const maximumForegroundRoofFraction =
    manifest.greyboxContract.maximumForegroundRoofFrameHeightFraction;
  if (!Number.isFinite(foregroundRoofFraction) ||
      foregroundRoofFraction > maximumForegroundRoofFraction) {
    errors.push(
      `foregroundRoofFrameHeightFraction exceeds the ${maximumForegroundRoofFraction} raw-frame cap`
    );
  }
  return { valid: errors.length === 0, errors };
};

const isDirectRun = () => process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun()) {
  const repositoryRoot = resolve(import.meta.dirname, '../..');
  const manifestPath = resolve(
    repositoryRoot,
    'art/blender/get205/manifests/reference-native-v6.json'
  );
  const manifest = loadGreyboxManifest(manifestPath);
  const camera = solveReferenceNativeCamera(manifest);
  const output = resolve(repositoryRoot, manifest.outputs.greybox.root, manifest.outputs.greybox.cameraReport);
  writeFileSync(output, `${JSON.stringify(camera, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(camera, null, 2)}\n`);
  if (!camera.valid) process.exitCode = 1;
}
