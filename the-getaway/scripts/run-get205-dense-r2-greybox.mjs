import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { solveReferenceNativeCamera } from './validate-get205-reference-native-greybox.mjs';
import { validateDenseR2PlanFiles } from './validate-get205-dense-r2-plan.mjs';

const repositoryRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const blender = process.env.BLENDER_BIN ?? '/Users/deus/Tools/Blender.app/Contents/MacOS/Blender';
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2.json'
);
const baseManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6.json'
);
const builderPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_dense_r1_greybox.py'
);
const rendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_dense_r1_greybox.py'
);
const sightlineDiagnosticPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/diagnose_reference_native_v6_dense_r1_sightlines.py'
);
const referencePath = resolve(
  repositoryRoot,
  'art/references/get205/kitbash-reference2-blend-concept-v1.png'
);
const referenceMaskPath = resolve(
  repositoryRoot,
  'art/references/get205/masks/kitbash-reference2-building-mask-v1.png'
);
const recoveredComparisonPath = '/tmp/get205-v6-reference2-vs-recovered-r2-2880x900.png';

for (const path of [
  blender,
  manifestPath,
  baseManifestPath,
  builderPath,
  rendererPath,
  sightlineDiagnosticPath,
  referencePath,
  referenceMaskPath,
  recoveredComparisonPath,
]) {
  if (!existsSync(path)) throw new Error(`GET-205 dense-r2 greybox input is missing: ${path}`);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const baseManifest = JSON.parse(readFileSync(baseManifestPath, 'utf8'));
const planValidation = validateDenseR2PlanFiles();
if (!planValidation.valid) {
  throw new Error(`GET-205 dense-r2 plan is invalid:\n${planValidation.errors.join('\n')}`);
}

const output = manifest.outputs.greybox;
const outputRoot = resolve(repositoryRoot, output.root);
mkdirSync(outputRoot, { recursive: true });
const cameraReportPath = resolve(outputRoot, output.cameraReport);
const historicalCamera = solveReferenceNativeCamera(baseManifest);
if (!historicalCamera.valid) throw new Error('accepted v6 composition camera no longer solves');
const cameraReport = {
  ...historicalCamera,
  schemaVersion: 4,
  id: 'get205-reference-native-v6-dense-r2-camera-candidate',
  status: 'preserved-v6-human-scale-correction-trial',
  frozen: false,
  densityVariableClassOnly: true,
  runtimeScaleTrial: manifest.cameraDerivation.firstDesktopTrial,
  maximumZoomOutTrial: manifest.edgeSafety.maximumZoomOutTrial,
  accepted: false,
};
writeFileSync(cameraReportPath, `${JSON.stringify(cameraReport, null, 2)}\n`);

const run = (command, args) => {
  const result = spawnSync(command, args, {
    cwd: repositoryRoot,
    encoding: 'utf8',
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
};

run(blender, [
  '--background',
  '--factory-startup',
  '--python-exit-code',
  '1',
  '--python',
  builderPath,
  '--',
  '--repo-root',
  repositoryRoot,
  '--camera-report',
  cameraReportPath,
  '--manifest',
  manifestPath,
]);

const scenePath = resolve(outputRoot, output.scene);
const sightlineReportPath = resolve(outputRoot, output.sightlineReport);
run(blender, [
  '--background',
  scenePath,
  '--python-exit-code',
  '1',
  '--python',
  sightlineDiagnosticPath,
  '--',
  '--manifest',
  manifestPath,
  '--camera-report',
  cameraReportPath,
  '--output',
  sightlineReportPath,
]);

const sightlineReport = JSON.parse(readFileSync(sightlineReportPath, 'utf8'));
const parcelIds = new Set(manifest.parcels.map(({ id }) => id));
const preflightErrors = [];
const sneakBlockers = Object.entries(sightlineReport.regions['sneak-mouth'].blockers)
  .filter(([id]) => parcelIds.has(id) || id.startsWith('perimeter.'));
if (sneakBlockers.length > 0) {
  preflightErrors.push(
    `dense-r2 sneak-mouth preflight blocked: ${JSON.stringify(sneakBlockers)}`
  );
}
for (const [regionId, region] of Object.entries(sightlineReport.regions)) {
  const backdropBlockers = Object.entries(region.blockers)
    .filter(([id]) => id.startsWith('perimeter.'));
  if (backdropBlockers.length > 0) {
    preflightErrors.push(
      `dense-r2 ${regionId} backdrop preflight blocked: ${JSON.stringify(backdropBlockers)}`
    );
  }
}

run(blender, [
  '--background',
  scenePath,
  '--python-exit-code',
  '1',
  '--python',
  rendererPath,
  '--',
  '--repo-root',
  repositoryRoot,
  '--camera-report',
  cameraReportPath,
  '--manifest',
  manifestPath,
]);

const normalPlayPath = resolve(outputRoot, output.normalPlay);
run('ffmpeg', [
  '-v', 'error', '-y',
  '-i', referencePath,
  '-i', normalPlayPath,
  '-filter_complex',
  '[0:v]scale=1440:900:flags=lanczos[reference];[1:v]scale=1440:900:flags=neighbor[candidate];[reference][candidate]hstack=inputs=2[stacked]',
  '-map', '[stacked]',
  '-frames:v', '1',
  resolve(outputRoot, output.referenceComparison),
]);
run('ffmpeg', [
  '-v', 'error', '-y',
  '-i', recoveredComparisonPath,
  '-i', normalPlayPath,
  '-filter_complex',
  '[0:v]scale=2880:900:flags=lanczos[history];[1:v]scale=1440:900:flags=neighbor[candidate];[history][candidate]hstack=inputs=2[stacked]',
  '-map', '[stacked]',
  '-frames:v', '1',
  resolve(outputRoot, output.recoveredComparison),
]);

const maskDensity = (path) => {
  const result = spawnSync('ffmpeg', [
    '-v', 'error', '-i', path,
    '-vf', 'scale=1440:900:flags=neighbor',
    '-f', 'rawvideo', '-pix_fmt', 'gray', '-',
  ], { maxBuffer: 20 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr.toString());
  const bytes = result.stdout;
  const width = 1440;
  const height = 900;
  const regions = {
    upperLeft: [0, 0, width / 2, height / 2],
    upperRight: [width / 2, 0, width, height / 2],
    lowerLeft: [0, height / 2, width / 2, height],
    lowerRight: [width / 2, height / 2, width, height],
    lowerHalf: [0, height / 2, width, height],
  };
  return Object.fromEntries(Object.entries(regions).map(([id, [left, top, right, bottom]]) => {
    let visible = 0;
    let total = 0;
    for (let y = top; y < bottom; y += 1) {
      for (let x = left; x < right; x += 1) {
        if (bytes[y * width + x] > 128) visible += 1;
        total += 1;
      }
    }
    return [id, visible / total];
  }));
};

const evidence = JSON.parse(readFileSync(resolve(outputRoot, 'render-evidence.json'), 'utf8'));
const referenceDensity = maskDensity(referenceMaskPath);
const candidateDensity = evidence.identity.directionalDensity;
const requiredRatios = manifest.actualOpenGroundContract.referenceMaskRatios;
const densityRatios = Object.fromEntries(Object.keys(requiredRatios).map((key) => [
  key,
  candidateDensity[key] / referenceDensity[key],
]));

const errors = [...preflightErrors];
if (evidence.scene.parcels !== manifest.parcels.length) {
  errors.push('rendered parcel count does not match dense-r2');
}
if (evidence.scene.fixtures !== 5 || evidence.scene.presence !== 7) {
  errors.push('mission fixtures or authored presence changed');
}
if (evidence.rawFrameHasLabels !== false) errors.push('raw greybox contains explanatory labels');
if (!Object.values(evidence.downstreamBlocked).every(Boolean)) {
  errors.push('a downstream stage opened before greybox acceptance');
}
for (const [key, minimum] of Object.entries(requiredRatios)) {
  if (densityRatios[key] < minimum) {
    errors.push(`${key} building density is ${densityRatios[key].toFixed(4)}x Reference 2; requires ${minimum}x`);
  }
}
const legibilityFloors = {
  barrierPixels: 180,
  terminalsPixels: 700,
  transitPresencePixels: 80,
  cafePresencePixels: 60,
  dronePixels: 180,
  sneakMouthPixels: 2500,
};
for (const [key, minimum] of Object.entries(legibilityFloors)) {
  if (!Number.isFinite(evidence.legibility[key]) || evidence.legibility[key] < minimum) {
    errors.push(`${key} is below the protected mission-read floor of ${minimum}`);
  }
}
if (evidence.perimeterMask.frameFraction < 0.65) {
  errors.push('maximum-zoom perimeter coverage is below the edge-safety floor');
}
if (evidence.camera.normalPlay.actorBodyPx < 140 || evidence.camera.normalPlay.actorBodyPx > 160) {
  errors.push('normal-play actor scale left the approved 140–160 px band');
}

const validation = {
  schemaVersion: 1,
  id: 'get205-reference-native-v6-dense-r2-greybox-validation',
  ticket: 'GET-205',
  valid: errors.length === 0,
  errors,
  plan: planValidation.summary,
  referenceDirectionalDensity: referenceDensity,
  candidateDirectionalDensity: candidateDensity,
  referenceRatios: densityRatios,
  legibility: evidence.legibility,
  camera: evidence.camera,
  downstreamBlocked: evidence.downstreamBlocked,
};
writeFileSync(
  resolve(outputRoot, output.validationReport),
  `${JSON.stringify(validation, null, 2)}\n`
);
process.stdout.write(`${JSON.stringify(validation, null, 2)}\n`);
if (!validation.valid) process.exitCode = 1;
