import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

import {
  evaluateGreyboxReport,
  loadGreyboxManifest,
  evaluateReferenceNativeProjectionPreflight,
  solveReferenceNativeCamera,
} from './validate-get205-reference-native-greybox.mjs';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6.json'
);
const builderPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_greybox.py'
);
const rendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_greybox.py'
);
const runnerPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/run-get205-reference-native-greybox.mjs'
);

test('records the approved greybox and opens only the source-facade hero stage', () => {
  const manifest = loadGreyboxManifest(manifestPath);
  assert.equal(manifest.stage, 'source-facade-hero');
  assert.equal(manifest.approval.dimensionedPlan, 'approved-requester-2026-08-13');
  assert.equal(manifest.approval.greybox, 'approved-requester-2026-08-13');
  assert.equal(manifest.gates.blenderGeometryAllowed, true);
  assert.equal(manifest.gates.blenderGeometryScope, 'source-derived-v6-hero-only');
  assert.equal(manifest.gates.facadeAuthoringAllowed, true);
  assert.equal(manifest.gates.lookDevelopmentAllowed, true);
  for (const gate of ['runtimeMutationAllowed', 'stateBakeAllowed', 'publicationAllowed']) {
    assert.equal(manifest.gates[gate], false, `${gate} must remain blocked`);
  }
  assert.equal(manifest.openDecision, null);
  assert.equal(manifest.camera.derivation.frozen, true);
  assert.equal(manifest.probes.status, 'frozen-requester-approved-greybox');
  assert.equal(manifest.greyboxContract.maximumForegroundRoofFrameHeightFraction, 0.18);
});

test('declares the complete raw-greybox evidence boundary', () => {
  const output = loadGreyboxManifest(manifestPath).outputs.greybox;
  assert.equal(output.root, 'art/references/get205/.generated/reference-native-v6-greybox');
  assert.deepEqual(output, {
    root: 'art/references/get205/.generated/reference-native-v6-greybox',
    scene: 'get205-reference-native-v6-greybox.blend',
    rawHero: 'v6-raw-greybox-1440x900.png',
    overview: 'v6-greybox-overview-1920x1080.png',
    routeOverlay: 'v6-route-overlay-1440x900.png',
    buildingMask: 'v6-building-mask-1440x900.png',
    identitySegmentation: 'v6-identity-segmentation-1440x900.png',
    hiddenMissionKey: 'v6-mission-legibility-key-1440x900.png',
    referenceComparison: 'v6-reference2-vs-raw-greybox-2880x900.png',
    cameraReport: 'camera-report.json',
    identityReport: 'identity-report.json',
    validationReport: 'greybox-validation.json',
    projectionPreflightReport: 'projection-preflight.json',
    metadata: 'metadata.json',
  });
});

test('resolves the frozen 45/30 camera from all six composition facts', () => {
  const manifest = loadGreyboxManifest(manifestPath);
  const report = solveReferenceNativeCamera(manifest);
  assert.equal(report.valid, true, JSON.stringify(report.facts, null, 2));
  assert.equal(report.frozen, true);
  assert.equal(report.status, 'frozen-requester-approved-greybox');
  assert.equal(report.viewport.width, 1440);
  assert.equal(report.viewport.height, 900);
  assert.equal(report.azimuthDegrees, 45);
  assert.equal(report.elevationDegrees, 30);
  assert.notDeepEqual(report.targetLayout, manifest.camera.retiredTarget);
  assert.equal(report.facts.length, 6);
  assert.equal(report.facts.every(({ inside }) => inside), true);
  assert.equal(report.northwardTargetDelta, 1.5);
  assert.deepEqual(report.targetLayout, { x: 21.177121, y: 17.126983, z: 1.621967 });
  assert.equal(report.orthographicScale, 25.687085);
  const preflight = evaluateReferenceNativeProjectionPreflight(manifest, report);
  assert.equal(preflight.valid, true, preflight.errors.join('\n'));
  assert.equal(preflight.renderAuthorized, true);
});

test('build and render scripts create every required mission-stage element', () => {
  for (const path of [builderPath, rendererPath, runnerPath]) {
    assert.equal(existsSync(path), true, `missing ${path}`);
  }
  const builder = readFileSync(builderPath, 'utf8');
  const renderer = readFileSync(rendererPath, 'utf8');
  const runner = readFileSync(runnerPath, 'utf8');

  for (const token of [
    'GET205_V6_ARCHITECTURE',
    'GET205_V6_GROUND',
    'GET205_V6_FIXTURES',
    'GET205_V6_PRESENCE',
    'fixture.transit-shelter',
    'fixture.cafe-terrace',
    'gate.guard-booth',
    'gate.hidzu.public',
    'fixture.terminal.outbound-transit',
    'fixture.terminal.cache-locker',
    'fixture.terminal.camera-loop',
    'presence.needle.launch',
  ]) {
    assert.match(builder, new RegExp(token.replaceAll('.', '\\.'), 'u'));
  }
  assert.match(builder, /for parcel in manifest\["parcels"\]/u);
  assert.match(builder, /for slot in manifest\["runtimePresence"\]/u);
  assert.match(renderer, /1440/u);
  assert.match(renderer, /900/u);
  assert.match(renderer, /render_identity_segmentation/u);
  assert.match(renderer, /raw_frame_has_labels.*False/u);
  assert.match(runner, /--python-exit-code/u);
  assert.match(runner, /reference2-vs-raw-greybox/u);
  assert.match(runner, /projection preflight/u);
});

test('fails the evidence gate when render counts, camera facts, or labels drift', () => {
  const manifest = loadGreyboxManifest(manifestPath);
  const camera = solveReferenceNativeCamera(manifest);
  const base = {
    camera,
    scene: {
      parcels: 27,
      fixtures: 5,
      presence: 7,
      rawFrameHasLabels: false,
      randomAmbientAllocation: false,
      facadeAuthoring: false,
      lookDevelopment: false,
      runtimeMutation: false,
    },
    identity: {
      meaningfulVisibleCount: 10,
      largestFrameFraction: 0.14,
      evidence: 'occlusion-aware-rendered-masks',
    },
    legibility: {
      barrierPixels: 230,
      terminalsPixels: 991,
      transitPresencePixels: 120,
      cafePresencePixels: 90,
      dronePixels: 262,
      sneakMouthPixels: 4_000,
      foregroundRoofFrameHeightFraction: 0.17,
    },
  };
  assert.equal(evaluateGreyboxReport(manifest, base).valid, true);

  for (const mutate of [
    (report) => { report.scene.parcels = 26; },
    (report) => { report.scene.rawFrameHasLabels = true; },
    (report) => { report.identity.meaningfulVisibleCount = 9; },
    (report) => { report.identity.largestFrameFraction = 0.16; },
    (report) => { report.identity.evidence = 'declared-recipe-count'; },
    (report) => { report.camera.valid = false; },
  ]) {
    const candidate = structuredClone(base);
    mutate(candidate);
    assert.equal(evaluateGreyboxReport(manifest, candidate).valid, false);
  }
});

test('keeps the raw five-question fixtures visible at gameplay scale', () => {
  const manifest = loadGreyboxManifest(manifestPath);
  const camera = solveReferenceNativeCamera(manifest);
  const report = {
    camera,
    scene: {
      parcels: 27,
      fixtures: 5,
      presence: 7,
      rawFrameHasLabels: false,
      randomAmbientAllocation: false,
      facadeAuthoring: false,
      lookDevelopment: false,
      runtimeMutation: false,
    },
    identity: {
      meaningfulVisibleCount: 10,
      largestFrameFraction: 0.14,
      evidence: 'occlusion-aware-rendered-masks',
    },
    legibility: {
      barrierPixels: 230,
      terminalsPixels: 991,
      transitPresencePixels: 120,
      cafePresencePixels: 90,
      dronePixels: 262,
      sneakMouthPixels: 4_000,
      foregroundRoofFrameHeightFraction: 0.17,
    },
  };
  assert.equal(evaluateGreyboxReport(manifest, report).valid, true);
  for (const key of Object.keys(report.legibility).filter((key) => key !== 'foregroundRoofFrameHeightFraction')) {
    const candidate = structuredClone(report);
    candidate.legibility[key] = 0;
    assert.equal(evaluateGreyboxReport(manifest, candidate).valid, false, key);
  }
  const roofFailure = structuredClone(report);
  roofFailure.legibility.foregroundRoofFrameHeightFraction = 0.181;
  assert.equal(evaluateGreyboxReport(manifest, roofFailure).valid, false);
});

test('uses the rendered maximum per-roof span instead of union placement spread', () => {
  const manifest = loadGreyboxManifest(manifestPath);
  const camera = solveReferenceNativeCamera(manifest);
  const base = {
    camera,
    scene: {
      parcels: 27,
      fixtures: 5,
      presence: 7,
      rawFrameHasLabels: false,
      randomAmbientAllocation: false,
      facadeAuthoring: false,
      lookDevelopment: false,
      runtimeMutation: false,
    },
    identity: {
      meaningfulVisibleCount: 10,
      largestFrameFraction: 0.14,
      evidence: 'occlusion-aware-rendered-masks',
    },
    legibility: {
      barrierPixels: 230,
      terminalsPixels: 991,
      transitPresencePixels: 120,
      cafePresencePixels: 90,
      dronePixels: 262,
      sneakMouthPixels: 4_000,
      foregroundRoofFrameHeightFraction: 0.31,
      foregroundRoofMaximumParcelFrameHeightFraction: 0.12,
    },
  };
  assert.equal(evaluateGreyboxReport(manifest, base).valid, true);
  const drift = structuredClone(base);
  drift.legibility.foregroundRoofMaximumParcelFrameHeightFraction = 0.181;
  assert.equal(evaluateGreyboxReport(manifest, drift).valid, false);
});
