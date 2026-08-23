import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { validateReferenceNativePlan } from './validate-get205-reference-native-plan.mjs';
import {
  evaluateGreyboxReport,
  evaluateReferenceNativeProjectionPreflight,
  loadGreyboxManifest,
  solveReferenceNativeCamera,
} from './validate-get205-reference-native-greybox.mjs';

const repositoryRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const blender = process.env.BLENDER_BIN ?? '/Users/deus/Tools/Blender.app/Contents/MacOS/Blender';
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6.json'
);
const builder = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_greybox.py'
);
const renderer = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_greybox.py'
);
const reference = resolve(
  repositoryRoot,
  'art/references/get205/kitbash-reference2-blend-concept-v1.png'
);

for (const path of [blender, manifestPath, builder, renderer, reference]) {
  if (!existsSync(path)) throw new Error(`GET-205 v6 greybox input is missing: ${path}`);
}

const manifest = loadGreyboxManifest(manifestPath);
const planValidation = validateReferenceNativePlan(manifest);
if (!planValidation.valid) {
  throw new Error(`GET-205 v6 plan authority is invalid:\n${planValidation.errors.join('\n')}`);
}
const output = manifest.outputs.greybox;
if (output.referenceComparison !== 'v6-reference2-vs-raw-greybox-2880x900.png') {
  throw new Error('GET-205 v6 reference comparison filename drifted');
}
const outputRoot = resolve(repositoryRoot, output.root);
const scene = resolve(outputRoot, output.scene);
const cameraReportPath = resolve(outputRoot, output.cameraReport);
const renderEvidencePath = resolve(outputRoot, 'render-evidence.json');
mkdirSync(outputRoot, { recursive: true });

const camera = solveReferenceNativeCamera(manifest);
if (!camera.valid) {
  throw new Error(`GET-205 v6 camera candidate missed composition facts:\n${JSON.stringify(camera.facts, null, 2)}`);
}
writeFileSync(cameraReportPath, `${JSON.stringify(camera, null, 2)}\n`, 'utf8');
const projectionPreflight = evaluateReferenceNativeProjectionPreflight(manifest, camera);
if (!projectionPreflight.valid || !projectionPreflight.renderAuthorized) {
  throw new Error(
    `GET-205 v6 projection preflight blocked Blender:\n${projectionPreflight.errors.join('\n')}`
  );
}
writeFileSync(
  resolve(outputRoot, output.projectionPreflightReport),
  `${JSON.stringify(projectionPreflight, null, 2)}\n`,
  'utf8'
);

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
  builder,
  '--',
  '--repo-root',
  repositoryRoot,
  '--camera-report',
  cameraReportPath,
]);
run(blender, [
  '--background',
  scene,
  '--python-exit-code',
  '1',
  '--python',
  renderer,
  '--',
  '--repo-root',
  repositoryRoot,
  '--camera-report',
  cameraReportPath,
]);

const rawHero = resolve(outputRoot, output.rawHero);
const referenceComparison = resolve(outputRoot, output.referenceComparison);
run('ffmpeg', [
  '-v', 'error', '-y',
  '-i', reference,
  '-i', rawHero,
  '-filter_complex',
  '[0:v]scale=1440:900:flags=lanczos[reference];[1:v]scale=1440:900:flags=neighbor[candidate];[reference][candidate]hstack=inputs=2[stacked]',
  '-map', '[stacked]',
  '-frames:v', '1',
  referenceComparison,
]);

const expectedFiles = [
  output.scene,
  output.rawHero,
  output.overview,
  output.routeOverlay,
  output.buildingMask,
  output.identitySegmentation,
  output.hiddenMissionKey,
  output.referenceComparison,
  output.cameraReport,
  output.projectionPreflightReport,
  output.identityReport,
  output.metadata,
  'build-metadata.json',
  'render-evidence.json',
];
for (const filename of expectedFiles) {
  const path = resolve(outputRoot, filename);
  if (!existsSync(path)) throw new Error(`GET-205 v6 greybox output is missing: ${path}`);
}

const renderEvidence = JSON.parse(readFileSync(renderEvidencePath, 'utf8'));
const report = {
  camera: renderEvidence.camera,
  scene: renderEvidence.scene,
  identity: renderEvidence.identity,
  legibility: renderEvidence.legibility,
};
const validation = evaluateGreyboxReport(manifest, report);
if (renderEvidence.camera.blenderProjectionValid !== true) {
  validation.errors.push('Blender projection diverges from the camera solver');
  validation.valid = false;
}
const finalReport = {
  schemaVersion: 1,
  id: 'get205-reference-native-v6-greybox-validation',
  ticket: 'GET-205',
  valid: validation.valid,
  errors: validation.errors,
  plan: planValidation,
  projectionPreflight,
  camera: {
    valid: renderEvidence.camera.valid,
    frozen: renderEvidence.camera.frozen,
    targetLayout: renderEvidence.camera.targetLayout,
    orthographicScale: renderEvidence.camera.orthographicScale,
    facts: renderEvidence.camera.facts,
    blenderProjectionValid: renderEvidence.camera.blenderProjectionValid,
  },
  scene: renderEvidence.scene,
  identity: renderEvidence.identity,
  legibility: renderEvidence.legibility,
  buildingMask: renderEvidence.buildingMask,
  gates: {
    dimensionedPlan: manifest.approval.dimensionedPlan,
    greybox: manifest.approval.greybox,
    openDecision: manifest.openDecision,
    facadesBlocked: manifest.gates.facadeAuthoringAllowed === false,
    runtimeBlocked: manifest.gates.runtimeMutationAllowed === false,
    cameraFrozen: false,
  },
};
writeFileSync(
  resolve(outputRoot, output.validationReport),
  `${JSON.stringify(finalReport, null, 2)}\n`,
  'utf8'
);
if (!finalReport.valid) {
  throw new Error(`GET-205 v6 raw-greybox validation failed:\n${finalReport.errors.join('\n')}`);
}

process.stdout.write(
  `GET-205 v6 raw greybox ready: ${renderEvidence.identity.meaningfulVisibleCount} meaningful identities; ` +
  `largest ${renderEvidence.identity.largestIdentity}=${renderEvidence.identity.largestFrameFraction.toFixed(4)}; ` +
  `camera provisional; facades/runtime blocked.\n`
);
