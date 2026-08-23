import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { solveReferenceNativeCamera } from './validate-get205-reference-native-greybox.mjs';
import { validateDenseR1Plan } from './validate-get205-dense-r1-plan.mjs';

const repositoryRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const blender = process.env.BLENDER_BIN ?? '/Users/deus/Tools/Blender.app/Contents/MacOS/Blender';
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1.json'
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
const recoveredComparisonPath = '/tmp/get205-v6-reference2-vs-recovered-r2-2880x900.png';

for (const path of [
  blender,
  manifestPath,
  baseManifestPath,
  builderPath,
  rendererPath,
  sightlineDiagnosticPath,
  referencePath,
  recoveredComparisonPath,
]) {
  if (!existsSync(path)) throw new Error(`GET-205 dense-r1 greybox input is missing: ${path}`);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const baseManifest = JSON.parse(readFileSync(baseManifestPath, 'utf8'));
const planValidation = validateDenseR1Plan(manifest, baseManifest);
if (!planValidation.valid) {
  throw new Error(`GET-205 dense-r1 plan is invalid:\n${planValidation.errors.join('\n')}`);
}
if (
  manifest.gates.sourceArtAllowed !== false ||
  manifest.gates.runtimeMutationAllowed !== false ||
  manifest.gates.stateBakeAllowed !== false ||
  manifest.gates.publicationAllowed !== false
) {
  throw new Error('GET-205 downstream gates must remain closed during density rendering');
}

const output = manifest.outputs.greybox;
const outputRoot = resolve(repositoryRoot, output.root);
mkdirSync(outputRoot, { recursive: true });
const cameraReportPath = resolve(outputRoot, output.cameraReport);
const historicalCamera = solveReferenceNativeCamera(baseManifest);
if (!historicalCamera.valid) throw new Error('accepted v6 composition camera no longer solves');
const cameraReport = {
  ...historicalCamera,
  schemaVersion: 3,
  id: 'get205-reference-native-v6-dense-r1-camera-candidate',
  status: 'preserved-v6-composition-density-trial',
  frozen: false,
  densityVariableClassOnly: true,
  runtimeScaleTrial: manifest.cameraDerivation.firstDesktopTrial,
  maximumZoomOutTrial: manifest.edgeSafety.maximumZoomOutTrial,
  accepted: false,
};
writeFileSync(cameraReportPath, `${JSON.stringify(cameraReport, null, 2)}\n`, 'utf8');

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
const sneakParcelBlockers = Object.entries(
  sightlineReport.regions['sneak-mouth'].blockers
).filter(([id]) => parcelIds.has(id) || id.startsWith('perimeter.'));
if (sneakParcelBlockers.length > 0) {
  throw new Error(
    `GET-205 dense-r1 sightline preflight blocked render: ${JSON.stringify(sneakParcelBlockers)}`
  );
}
for (const [regionId, region] of Object.entries(sightlineReport.regions)) {
  const backdropBlockers = Object.entries(region.blockers)
    .filter(([id]) => id.startsWith('perimeter.'));
  if (backdropBlockers.length > 0) {
    throw new Error(
      `GET-205 dense-r1 ${regionId} backdrop preflight blocked render: ` +
      JSON.stringify(backdropBlockers)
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
]);

const normalPlayPath = resolve(outputRoot, output.normalPlay);
const referenceComparisonOutput = resolve(outputRoot, output.referenceComparison);
run('ffmpeg', [
  '-v', 'error', '-y',
  '-i', referencePath,
  '-i', normalPlayPath,
  '-filter_complex',
  '[0:v]scale=1440:900:flags=lanczos[reference];[1:v]scale=1440:900:flags=neighbor[candidate];[reference][candidate]hstack=inputs=2[stacked]',
  '-map', '[stacked]',
  '-frames:v', '1',
  referenceComparisonOutput,
]);
const recoveredComparisonOutput = resolve(outputRoot, output.recoveredComparison);
run('ffmpeg', [
  '-v', 'error', '-y',
  '-i', recoveredComparisonPath,
  '-i', normalPlayPath,
  '-filter_complex',
  '[0:v]scale=2880:900:flags=lanczos[history];[1:v]scale=1440:900:flags=neighbor[candidate];[history][candidate]hstack=inputs=2[stacked]',
  '-map', '[stacked]',
  '-frames:v', '1',
  recoveredComparisonOutput,
]);

const evidencePath = resolve(outputRoot, 'render-evidence.json');
const evidence = JSON.parse(readFileSync(evidencePath, 'utf8'));
const errors = [];
if (evidence.scene.parcels !== 46) errors.push('rendered scene must contain 46 playable parcels');
if (evidence.scene.perimeterParcels < 400) errors.push('perimeter city does not cover the derived edge domain');
if (evidence.scene.fixtures !== 5 || evidence.scene.presence !== 7) {
  errors.push('mission fixtures or authored presence changed');
}
if (evidence.rawFrameHasLabels !== false) errors.push('raw greybox contains explanatory labels');
if (!Object.values(evidence.downstreamBlocked).every(Boolean)) {
  errors.push('a downstream GET-205 gate opened before density acceptance');
}
const identityGate = manifest.identityContributionGate;
if (evidence.identity.evidence !== identityGate.evidence) {
  errors.push('identity evidence is not occlusion-aware rendered evidence');
}
if (evidence.identity.meaningfulVisibleCount < identityGate.heroMinimumVisibleIdentities) {
  errors.push('too few playable identities are visibly distinguishable');
}
if (evidence.identity.largestFrameFraction > identityGate.maximumFrameFractionPerIdentity) {
  errors.push('one playable parcel dominates more than the permitted frame share');
}
if (evidence.identity.directionalDensity.lowerLeft < 0.25) {
  errors.push('lower-left playable architecture remains visually sparse');
}
if (evidence.identity.directionalDensity.leftHalf < 0.30) {
  errors.push('left-half playable architecture remains visually sparse');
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
  errors.push('maximum-zoom perimeter coverage is below the 65% edge-safety floor');
}
if (planValidation.summary.coverage.unnamedFraction > 0.1) {
  errors.push('unnamed playable ground exceeds 10%');
}
if (evidence.camera.normalPlay.actorBodyPx < 140 || evidence.camera.normalPlay.actorBodyPx > 160) {
  errors.push('normal-play runtime actor scale is outside 140–160 px');
}

const expectedFiles = [
  output.scene,
  output.normalPlay,
  output.maximumZoomOut,
  output.mobileSanity,
  output.routeOverlay,
  output.namedGroundMask,
  output.identitySegmentation,
  output.perimeterMask,
  output.hiddenMissionKey,
  output.referenceComparison,
  output.recoveredComparison,
  output.cameraReport,
  output.identityReport,
  output.metadata,
  output.sightlineReport,
  'build-metadata.json',
  'render-evidence.json',
];
for (const filename of expectedFiles) {
  if (!existsSync(resolve(outputRoot, filename))) errors.push(`missing greybox evidence: ${filename}`);
}

const validation = {
  schemaVersion: 1,
  id: 'get205-reference-native-v6-dense-r1-greybox-validation',
  ticket: 'GET-205',
  valid: errors.length === 0,
  errors,
  plan: planValidation,
  camera: evidence.camera,
  scene: evidence.scene,
  identity: evidence.identity,
  legibility: evidence.legibility,
  namedGroundMask: evidence.namedGroundMask,
  perimeterMask: evidence.perimeterMask,
  sightlines: sightlineReport,
  gates: {
    densityGreybox: manifest.approval.densityGreybox,
    cameraFrozen: false,
    sourceArtBlocked: manifest.gates.sourceArtAllowed === false,
    runtimeBlocked: manifest.gates.runtimeMutationAllowed === false,
    statesBlocked: manifest.gates.stateBakeAllowed === false,
    publicationBlocked: manifest.gates.publicationAllowed === false,
  },
};
writeFileSync(
  resolve(outputRoot, output.validationReport),
  `${JSON.stringify(validation, null, 2)}\n`,
  'utf8'
);
if (!validation.valid) {
  throw new Error(`GET-205 dense-r1 greybox self-rejected:\n${errors.join('\n')}`);
}

process.stdout.write(
  `GET-205 dense-r1 greybox internally green: ${evidence.scene.parcels} playable + ` +
  `${evidence.scene.perimeterParcels} perimeter parcels; ` +
  `${evidence.identity.meaningfulVisibleCount} meaningful identities; requester gate remains pending.\n`
);
