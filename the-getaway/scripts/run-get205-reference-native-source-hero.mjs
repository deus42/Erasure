import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const blender = process.env.BLENDER_BIN ?? '/Users/deus/Tools/Blender.app/Contents/MacOS/Blender';
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-source-hero.json'
);
const builder = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_source_hero.py'
);
const renderer = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_source_hero.py'
);
const deltaValidator = resolve(
  repositoryRoot,
  'the-getaway/scripts/validate-get205-reference-delta.mjs'
);
const sourceValidator = resolve(
  repositoryRoot,
  'the-getaway/scripts/validate-get205-reference-native-source-hero.mjs'
);

for (const path of [blender, manifestPath, builder, renderer, deltaValidator, sourceValidator]) {
  if (!existsSync(path)) throw new Error(`GET-205 source hero input is missing: ${path}`);
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const phaseA = resolve(repositoryRoot, manifest.source.acceptedPhaseAScene.path);
const outputRoot = resolve(repositoryRoot, manifest.outputs.root);
const scene = resolve(outputRoot, manifest.outputs.scene);
const rawHero = resolve(outputRoot, manifest.outputs.rawHero);
const reference = resolve(repositoryRoot, manifest.authority.compositionReference.path);
const comparison = resolve(outputRoot, manifest.outputs.referenceComparison);
const roadCrop = resolve(outputRoot, manifest.outputs.roadCrop);
const facadeCrop = resolve(outputRoot, manifest.outputs.facadeCrop);
const deltaContract = resolve(repositoryRoot, manifest.acceptance.referenceDelta.contract);
mkdirSync(outputRoot, { recursive: true });

const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const immutablePhaseA = { sha256: sha256(phaseA), bytes: readFileSync(phaseA).byteLength };
const assertPhaseA = () => {
  const current = { sha256: sha256(phaseA), bytes: readFileSync(phaseA).byteLength };
  if (JSON.stringify(current) !== JSON.stringify(immutablePhaseA) ||
      current.sha256 !== manifest.source.acceptedPhaseAScene.sha256 ||
      current.bytes !== manifest.source.acceptedPhaseAScene.bytes) {
    throw new Error('accepted Phase A source changed during B/C build');
  }
};

const run = (command, args) => {
  const result = spawnSync(command, args, {
    cwd: repositoryRoot,
    encoding: 'utf8',
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
};

assertPhaseA();
run(blender, [
  '--background', phaseA,
  '--python-exit-code', '1',
  '--python', builder,
  '--', '--repo-root', repositoryRoot,
]);
assertPhaseA();
run(blender, [
  '--background', scene,
  '--python-exit-code', '1',
  '--python', renderer,
  '--', '--repo-root', repositoryRoot, '--preflight-only',
]);
const dependency = JSON.parse(
  readFileSync(resolve(outputRoot, manifest.outputs.dependencyReport), 'utf8')
);
if (dependency.valid !== true || dependency.scene?.reopened !== true ||
    dependency.missingExternalImageCount !== 0 || dependency.outsideDurableRootCount !== 0) {
  throw new Error('GET-205 source hero dependency preflight failed; render remains blocked');
}
run(blender, [
  '--background', scene,
  '--python-exit-code', '1',
  '--python', renderer,
  '--', '--repo-root', repositoryRoot,
]);
assertPhaseA();

run('ffmpeg', [
  '-v', 'error', '-y',
  '-i', reference,
  '-i', rawHero,
  '-filter_complex',
  '[0:v]scale=1440:900:flags=lanczos[reference];[1:v]scale=1440:900:flags=lanczos[candidate];[reference][candidate]hstack=inputs=2[stacked]',
  '-map', '[stacked]', '-frames:v', '1', comparison,
]);
run('ffmpeg', [
  '-v', 'error', '-y', '-i', rawHero,
  '-vf', 'crop=720:450:240:300,scale=1440:900:flags=lanczos',
  '-frames:v', '1', roadCrop,
]);
run('ffmpeg', [
  '-v', 'error', '-y', '-i', rawHero,
  '-vf', 'crop=720:450:360:40,scale=1440:900:flags=lanczos',
  '-frames:v', '1', facadeCrop,
]);
run('node', [
  deltaValidator,
  '--contract', deltaContract,
  '--candidate', rawHero,
  '--output', resolve(outputRoot, manifest.outputs.artDeltaReport),
]);
run('node', [sourceValidator]);

for (const filename of [
  manifest.outputs.scene,
  manifest.outputs.rawHero,
  manifest.outputs.referenceComparison,
  manifest.outputs.sourceOnlyMask,
  manifest.outputs.identitySegmentation,
  manifest.outputs.windowAuthorityMask,
  manifest.outputs.roadCrop,
  manifest.outputs.facadeCrop,
  manifest.outputs.dependencyReport,
  manifest.outputs.buildReport,
  manifest.outputs.clutterReport,
  manifest.outputs.artDeltaReport,
  manifest.outputs.missionReport,
  manifest.outputs.identityReport,
  manifest.outputs.renderReport,
  manifest.outputs.validationReport,
]) {
  const path = resolve(outputRoot, filename);
  if (!existsSync(path)) throw new Error(`GET-205 source hero output is missing: ${path}`);
}
process.stdout.write(
  'GET-205 v6 source blue-hour hero passed durability, clutter, provenance, IoU, mission, identity, and ART-016 gates; downstream work remains blocked.\n'
);
