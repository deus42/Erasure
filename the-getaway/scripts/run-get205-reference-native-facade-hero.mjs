import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { validateFacadeHeroMissionReport } from './validate-get205-reference-native-facade-hero.mjs';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const blender = process.env.BLENDER_BIN ?? '/Users/deus/Tools/Blender.app/Contents/MacOS/Blender';
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-facade-hero.json'
);
const builder = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_facade_hero.py'
);
const renderer = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_facade_hero.py'
);
const deltaValidator = resolve(
  repositoryRoot,
  'the-getaway/scripts/validate-get205-reference-delta.mjs'
);

for (const path of [blender, manifestPath, builder, renderer, deltaValidator]) {
  if (!existsSync(path)) throw new Error(`GET-205 facade hero input is missing: ${path}`);
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const source = resolve(repositoryRoot, manifest.source.scene);
const reference = resolve(repositoryRoot, manifest.authority.compositionReference.path);
const deltaContract = resolve(repositoryRoot, manifest.acceptance.referenceDelta.contract);
const outputRoot = resolve(repositoryRoot, manifest.outputs.root);
const scene = resolve(outputRoot, manifest.outputs.scene);
const rawHero = resolve(outputRoot, manifest.outputs.rawHero);
const comparison = resolve(outputRoot, manifest.outputs.referenceComparison);
const roadCrop = resolve(outputRoot, manifest.outputs.roadCrop);
const renderMetadata = resolve(outputRoot, 'render-metadata.json');
mkdirSync(outputRoot, { recursive: true });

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
  '--background', source,
  '--python-exit-code', '1',
  '--python', builder,
  '--', '--repo-root', repositoryRoot,
]);
run(blender, [
  '--background', scene,
  '--python-exit-code', '1',
  '--python', renderer,
  '--', '--repo-root', repositoryRoot,
]);
run('ffmpeg', [
  '-v', 'error', '-y',
  '-i', reference,
  '-i', rawHero,
  '-filter_complex',
  '[0:v]scale=1440:900:flags=lanczos[reference];[1:v]scale=1440:900:flags=lanczos[candidate];[reference][candidate]hstack=inputs=2[stacked]',
  '-map', '[stacked]',
  '-frames:v', '1',
  comparison,
]);
run('ffmpeg', [
  '-v', 'error', '-y',
  '-i', rawHero,
  '-vf', 'crop=720:450:240:300,scale=1440:900:flags=lanczos',
  '-frames:v', '1',
  roadCrop,
]);
run('node', [
  deltaValidator,
  '--contract', deltaContract,
  '--candidate', rawHero,
  '--output', resolve(outputRoot, manifest.outputs.artDeltaReport),
]);

const mission = validateFacadeHeroMissionReport({
  manifestPath,
  renderMetadataPath: renderMetadata,
});
writeFileSync(
  resolve(outputRoot, manifest.outputs.missionReport),
  `${JSON.stringify(mission, null, 2)}\n`,
  'utf8'
);
if (!mission.valid) {
  throw new Error(`GET-205 facade hero mission gate failed:\n${mission.errors.join('\n')}`);
}
for (const filename of [
  manifest.outputs.scene,
  manifest.outputs.rawHero,
  manifest.outputs.referenceComparison,
  manifest.outputs.buildingMask,
  manifest.outputs.roadCrop,
  manifest.outputs.artDeltaReport,
  manifest.outputs.missionReport,
  manifest.outputs.identityReport,
  'build-metadata.json',
  'render-metadata.json',
]) {
  const path = resolve(outputRoot, filename);
  if (!existsSync(path)) throw new Error(`GET-205 facade hero output is missing: ${path}`);
}
process.stdout.write('GET-205 v6 blue-hour facade hero passed both evidence gates; downstream work remains blocked.\n');
