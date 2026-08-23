import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const blender = process.env.BLENDER_BIN ?? '/Users/deus/Tools/Blender.app/Contents/MacOS/Blender';
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-source-hero-phase-a.json'
);
const dependencyReportName = 'dependency-report.json';
const builder = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_source_hero_phase_a.py'
);
const renderer = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_source_hero_phase_a.py'
);
const validator = resolve(
  repositoryRoot,
  'the-getaway/scripts/validate-get205-reference-native-source-hero-phase-a.mjs'
);

for (const path of [blender, manifestPath, builder, renderer, validator]) {
  if (!existsSync(path)) throw new Error(`GET-205 Phase A input is missing: ${path}`);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const source = resolve(repositoryRoot, manifest.source.scene);
const outputRoot = resolve(repositoryRoot, manifest.outputs.root);
const scene = resolve(outputRoot, manifest.outputs.scene);
const dependencyReport = resolve(outputRoot, dependencyReportName);
const reference = resolve(repositoryRoot, manifest.authority.compositionReference.path);
const composition = resolve(outputRoot, manifest.outputs.rawComposition);
const comparison = resolve(outputRoot, 'v6-source-phase-a-vs-reference2-2880x900.png');
mkdirSync(outputRoot, { recursive: true });

const sha256 = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const immutableSnapshot = () => Object.fromEntries(
  Object.entries(manifest.source.immutableInputs).map(([identity, declaration]) => {
    const path = resolve(repositoryRoot, declaration.path);
    if (!existsSync(path)) throw new Error(`immutable Phase A input is missing: ${path}`);
    return [identity, { sha256: sha256(path), bytes: readFileSync(path).byteLength }];
  })
);

const assertImmutable = (before) => {
  const after = immutableSnapshot();
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    throw new Error('immutable input changed during Phase A build');
  }
  for (const [identity, declaration] of Object.entries(manifest.source.immutableInputs)) {
    if (after[identity].sha256 !== declaration.sha256 || after[identity].bytes !== declaration.bytes) {
      throw new Error(`immutable input changed during Phase A build: ${identity}`);
    }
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

const immutableBefore = immutableSnapshot();
assertImmutable(immutableBefore);
run(blender, [
  '--background', source,
  '--python-exit-code', '1',
  '--python', builder,
  '--', '--repo-root', repositoryRoot,
]);
assertImmutable(immutableBefore);

// The first reopen writes dependency-report.json and exits without rendering.
// No image render may run until this saved-scene preflight is green.
run(blender, [
  '--background', scene,
  '--python-exit-code', '1',
  '--python', renderer,
  '--', '--repo-root', repositoryRoot, '--preflight-only',
]);
if (!existsSync(dependencyReport)) {
  throw new Error(`GET-205 Phase A dependency preflight report is missing: ${dependencyReport}`);
}
const dependency = JSON.parse(readFileSync(dependencyReport, 'utf8'));
if (
  dependency.valid !== true ||
  dependency.scene?.reopened !== true ||
  dependency.missingExternalImageCount !== 0 ||
  dependency.outsideDurableRootCount !== 0
) {
  throw new Error('GET-205 Phase A dependency preflight did not pass; render remains blocked');
}

run(blender, [
  '--background', scene,
  '--python-exit-code', '1',
  '--python', renderer,
  '--', '--repo-root', repositoryRoot,
]);
assertImmutable(immutableBefore);
run('ffmpeg', [
  '-v', 'error', '-y',
  '-i', reference,
  '-i', composition,
  '-filter_complex',
  '[0:v]scale=1440:900:flags=lanczos[reference];[1:v]scale=1440:900:flags=lanczos[candidate];[reference][candidate]hstack=inputs=2[stacked]',
  '-map', '[stacked]',
  '-frames:v', '1',
  comparison,
]);
run('node', [validator, '--manifest', manifestPath]);

for (const filename of [
  manifest.outputs.scene,
  manifest.outputs.rawComposition,
  manifest.outputs.sourceOnlyMask,
  manifest.outputs.glyphPreview,
  manifest.outputs.dependencyReport,
  manifest.outputs.provenanceReport,
  manifest.outputs.massingReport,
  manifest.outputs.glyphReport,
  manifest.outputs.validationReport,
  'render-report.json',
  'v6-source-phase-a-vs-reference2-2880x900.png',
]) {
  const path = resolve(outputRoot, filename);
  if (!existsSync(path)) throw new Error(`GET-205 Phase A output is missing: ${path}`);
}
process.stdout.write(
  'GET-205 v6 Phase A real-source composition passed durability, provenance, source-IoU, and glyph gates; downstream work remains blocked.\n'
);
