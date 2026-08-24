import assert from 'node:assert/strict';
import test from 'node:test';
import * as runtimeAssetBuilder from './build-get205-runtime-assets.mjs';

const {
  GET205_LIGHTING_STATES,
  combineStateAssets,
  deriveGet205CameraClamp,
  summarizeProfileResidency,
} = runtimeAssetBuilder;

const placement = {
  id: 'background.full',
  role: 'architecture-back',
  left: 0,
  top: 0,
  width: 3200,
  height: 1800,
};

const stateAsset = (state, bytes = 100) => ({
  ...placement,
  path: `environment/level0/get205-reference-native-production-v5/mobile/${state}/background.webp`,
  sha256: state[0].repeat(64),
  bytes,
});

test('publishes dense-r2 under one replacement production identity and measured budgets', () => {
  assert.equal(
    runtimeAssetBuilder.GET205_PRODUCTION_ID,
    'get205-reference-native-production-v5'
  );
  assert.deepEqual(runtimeAssetBuilder.GET205_PROFILE_CONTRACTS, {
    desktop: {
      expectedAssets: 25,
      encodingQuality: 92,
      maximumTransferBytes: 7 * 1024 * 1024,
      maximumOneSetDecodedBytes: 200 * 1024 * 1024,
    },
    mobile: {
      expectedAssets: 21,
      encodingQuality: 90,
      maximumTransferBytes: 5 * 1024 * 1024 / 2,
      maximumOneSetDecodedBytes: 50 * 1024 * 1024,
    },
  });
});

test('derives the runtime camera clamp from the protected playable domain', () => {
  assert.deepEqual(
    deriveGet205CameraClamp({
      maximumZoomOutTrial: 1.4,
      largestViewportScene: {
        width: 1371.428571,
        height: 771.428571,
      },
      protectedPlayableProjectedBounds: {
        minimum: { x: -640, y: 392 },
        maximum: { x: 784, y: 960 },
      },
    }),
    {
      left: -1325.714285,
      top: 6.285714,
      right: 1469.714286,
      bottom: 1345.714286,
    }
  );
});

test('keeps the live recovered-R2 camera independent from the density overview', () => {
  assert.deepEqual(runtimeAssetBuilder.GET205_LIVE_CAMERA_TARGET, {
    x: 19.491851806641,
    y: 18.812255859375,
    z: 1.62196858724,
  });
  assert.deepEqual(runtimeAssetBuilder.GET205_CAMERA_FOLLOW_OFFSETS, {
    x: -10.25293,
    y: 107.134277,
  });
  assert.deepEqual(runtimeAssetBuilder.GET205_MOBILE_CAMERA_FOLLOW_OFFSETS, {
    x: -10.25293,
    y: 28,
  });
});

test('nests state files under one immutable placement contract', () => {
  const assets = combineStateAssets({
    dusk: [stateAsset('dusk', 100)],
    'blue-hour': [stateAsset('blue-hour', 110)],
    curfew: [stateAsset('curfew', 120)],
  });

  assert.deepEqual(GET205_LIGHTING_STATES, ['dusk', 'blue-hour', 'curfew']);
  assert.deepEqual(assets, [
    {
      ...placement,
      states: {
        dusk: {
          path: stateAsset('dusk').path,
          sha256: 'd'.repeat(64),
          bytes: 100,
        },
        'blue-hour': {
          path: stateAsset('blue-hour').path,
          sha256: 'b'.repeat(64),
          bytes: 110,
        },
        curfew: {
          path: stateAsset('curfew').path,
          sha256: 'c'.repeat(64),
          bytes: 120,
        },
      },
    },
  ]);
});

test('rejects registration drift instead of publishing misaligned states', () => {
  assert.throws(
    () => combineStateAssets({
      dusk: [stateAsset('dusk')],
      'blue-hour': [{ ...stateAsset('blue-hour'), left: 1 }],
      curfew: [stateAsset('curfew')],
    }),
    /placement drift/
  );
});

test('reports one-set residency, transition peak, and per-state transfer', () => {
  const profile = {
    assets: combineStateAssets({
      dusk: [stateAsset('dusk', 100)],
      'blue-hour': [stateAsset('blue-hour', 110)],
      curfew: [stateAsset('curfew', 120)],
    }),
  };
  expectProfileSummary(
    summarizeProfileResidency(profile),
    {
      perStateTransferBytes: { dusk: 100, 'blue-hour': 110, curfew: 120 },
      oneSetDecodedBytes: 3200 * 1800 * 4,
      twoSetTransitionPeakBytes: 3200 * 1800 * 8,
    }
  );
});

const expectProfileSummary = (actual, expected) => {
  assert.deepEqual(actual, expected);
};
