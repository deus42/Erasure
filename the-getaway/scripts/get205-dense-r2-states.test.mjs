import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const liveContractPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2-live-blue-hour.json'
);
const stateContractPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2-states.json'
);
const sourceContractPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2-source-hero.json'
);

const load = (path) => JSON.parse(readFileSync(path, 'utf8'));
const source = load(sourceContractPath);

test('pins the accepted dense-r2 hero into one registered people-free live plate', () => {
  assert.equal(existsSync(liveContractPath), true);
  const live = load(liveContractPath);
  assert.equal(live.id, 'get205-reference-native-v6-dense-r2-live-blue-hour');
  assert.equal(live.source.blendPath, `${source.outputs.root}/${source.outputs.scene}`);
  assert.equal(live.source.approvedHeroPath, `${source.outputs.root}/${source.outputs.rawHero}`);
  assert.equal(live.source.peopleBakedIntoPlate, false);
  assert.deepEqual(live.fullPlate, {
    width: 8516,
    height: 5266,
    renderZoom: 2,
    targetLayout: { x: 23, y: 22 },
    focusPixel: { x: 4139.71, y: 3254.95 },
  });
  assert.equal(live.rayTest.fixedLayerCap, null);
  assert.equal(live.cutoutClusters.length, live.rayTest.occluderCount);
  assert.ok(live.cutoutClusters.length >= 12);
  assert.equal(live.outputs.plate, 'dense-r2-blue-hour-live-plate-8516x5266.png');
});
test('freezes one aligned three-state source contract and keeps geometry immutable', () => {
  assert.equal(existsSync(stateContractPath), true);
  const contract = load(stateContractPath);
  const live = load(liveContractPath);
  assert.equal(contract.id, 'get205-reference-native-v6-dense-r2-states');
  assert.equal(contract.source.scene, live.source.blendPath);
  assert.equal(contract.source.approvedHero.path, live.source.approvedHeroPath);
  assert.equal(contract.source.blueHourPlate.path, `${live.outputs.root}/${live.outputs.plate}`);
  assert.equal(contract.source.cutoutMasks.count, live.cutoutClusters.length);
  assert.equal(contract.source.peopleBakedIntoPlate, false);
  assert.deepEqual(Object.keys(contract.states), ['dusk', 'blue-hour', 'curfew']);
  assert.deepEqual(contract.plate, live.fullPlate);
  assert.equal(contract.outputRoot, 'art/references/get205/.generated/reference-native-v6-dense-r2-states');
  assert.equal(contract.prohibited.includes('geometry-or-transform-mutation'), true);
});

test('generalizes the proven dense-r1 machinery instead of forking a second pipeline', () => {
  const paths = [
    'art/blender/get205/scripts/derive_reference_native_v6_dense_r1_live_occluders.py',
    'art/blender/get205/scripts/render_reference_native_v6_dense_r1_live_blue_hour.py',
    'art/blender/get205/scripts/render_reference_native_v6_dense_r1_live_cutout_masks.py',
    'art/blender/get205/scripts/render_reference_native_v6_dense_r1_state_plate.py',
    'the-getaway/scripts/build-get205-dense-r1-state-sources.py',
  ];
  for (const path of paths) {
    const contents = readFileSync(resolve(repositoryRoot, path), 'utf8');
    assert.match(contents, /--manifest/u, `${path} must accept the selected dense contract`);
  }
});
