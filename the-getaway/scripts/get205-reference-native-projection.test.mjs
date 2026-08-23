import assert from 'node:assert/strict';
import test from 'node:test';

import {
  evaluateReferenceNativeRoofBand,
  evaluateReferenceNativeProjectionPreflight,
  rectangleIntersectsReferenceNativeWedge,
  segmentHasPositiveReferenceNativeOverlap,
} from './validate-get205-reference-native-projection.mjs';

test('treats endpoint-only wedge contact as clear for parcel occlusion', () => {
  const wedge = [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 4, y: 4 },
    { x: 0, y: 4 },
  ];
  assert.equal(
    rectangleIntersectsReferenceNativeWedge(
      { left: 4, top: 4, right: 6, bottom: 6 },
      wedge
    ),
    false
  );
  assert.equal(
    rectangleIntersectsReferenceNativeWedge(
      { left: 3.9, top: 3.9, right: 6, bottom: 6 },
      wedge
    ),
    true
  );
});

test('requires positive line overlap instead of endpoint-only contact', () => {
  assert.equal(
    segmentHasPositiveReferenceNativeOverlap(
      { from: { x: 0, y: 0 }, to: { x: 2, y: 0 } },
      { left: 2, top: 0, right: 4, bottom: 2 }
    ),
    false
  );
  assert.equal(
    segmentHasPositiveReferenceNativeOverlap(
      { from: { x: 0, y: 0 }, to: { x: 3, y: 0 } },
      { left: 2, top: 0, right: 4, bottom: 2 }
    ),
    true
  );
});

test('measures the authored roof-band thickness, not the union placement spread', () => {
  const report = evaluateReferenceNativeRoofBand([
    { id: 'west', top: 0.20, bottom: 0.31 },
    { id: 'east', top: 0.52, bottom: 0.64 },
  ]);
  assert.equal(report.maximumParcelFrameHeightFraction, 0.12);
  assert.equal(report.unionFrameHeightFraction, 0.44);
  assert.equal(report.pass, true);
});

test('fails the preflight when a tall parcel occupies positive wedge area', () => {
  const manifest = {
    camera: {
      family: { viewport: { width: 1440, height: 900 } },
      derivation: {
        failedGreyboxTargetLayout: { x: 0, y: 2, z: 0 },
        northwardTargetAmendment: { minimum: 1.5, maximum: 2, axis: 'decreasing-y' },
      },
    },
    greyboxContract: { maximumForegroundRoofFrameHeightFraction: 0.18 },
    parcels: [
      { id: 'foreground', bounds: { left: 0, top: 0, right: 1, bottom: 1 }, floors: 1 },
      { id: 'occluder', bounds: { left: 1, top: 1, right: 3, bottom: 3 }, floors: 2 },
    ],
    projectionPreflight: {
      foregroundParcelIds: ['foreground'],
      roofBandParcelIds: ['foreground'],
      maximumForegroundFloors: 1,
      maximumRoofPropHeight: 0.5,
      displacedSafehouseParcelIds: [],
      lowerBandTop: 1,
      visibilityWedges: [{
        id: 'transit-apron',
        polygon: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }],
        targetPolygon: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 0, y: 1 }],
        maximumIntersectingFloors: 1,
        minimumProjectedPixels: 0,
      }],
    },
  };
  const camera = {
    valid: true,
    targetLayout: { x: 0, y: 0.5, z: 0 },
    orthographicScale: 20,
    azimuthDegrees: 45,
    elevationDegrees: 30,
  };
  const report = evaluateReferenceNativeProjectionPreflight(manifest, camera);
  assert.equal(report.valid, false);
  assert.deepEqual(report.gates.transitApron.occluders, [
    { id: 'occluder', floors: 2, kind: 'parcel' },
  ]);
});
