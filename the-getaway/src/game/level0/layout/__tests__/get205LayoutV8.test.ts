import { LEVEL0_ACTOR_WORLD_SCALE } from '../../../../content/characters/spriteManifest';
import {
  resolveLevel0LayoutContract,
  resolveLevel0MovementContract,
} from '../../../../content/levels/level0/layoutContract';
import {
  resolveLevel0RuntimeVisual,
} from '../../art/get205HidzuRuntime';
import {
  GET205_LAYOUT_V8,
  GET205_LAYOUT_V8_CORRIDORS,
  GET205_LAYOUT_V8_POPULATION,
  GET205_LAYOUT_V8_ROUTE_PROOF,
  GET205_LAYOUT_V8_VISUAL_PROFILES,
  createGet205LayoutV8MovementContract,
  measureGet205LayoutV8Composition,
} from '../get205LayoutV8';
import {
  findDisconnectedRequiredAnchors,
  isPointInPolygon,
  isPointWalkableWithClearance,
  validateLevel0LayoutContract,
} from '../validator';

describe('GET-205 reference-native v8 live layout recovery', () => {
  it('is a valid page-stable diagnostic without replacing the production default', () => {
    expect(GET205_LAYOUT_V8.id).toBe('level0-get205-reference-native-v8');
    expect(validateLevel0LayoutContract(GET205_LAYOUT_V8)).toEqual([]);
    expect(resolveLevel0LayoutContract('?visualTreatment=get205-layout-v8')).toBe(
      GET205_LAYOUT_V8
    );
    expect(resolveLevel0MovementContract('?visualTreatment=get205-layout-v8').id).toBe(
      'level0-get205-reference-native-runtime-v8-closed'
    );
    expect(resolveLevel0LayoutContract('').id).toBe('level0-get205-reference-native-v6');
  });

  it('locks compact route widths and continuous authored ground', () => {
    const publicCorridors = GET205_LAYOUT_V8_CORRIDORS.filter(
      ({ kind }) => kind === 'public'
    );
    const alleys = GET205_LAYOUT_V8_CORRIDORS.filter(({ kind }) => kind === 'alley');

    expect(publicCorridors.every(({ width }) => width >= 2 && width <= 2.4)).toBe(true);
    expect(alleys.every(({ width }) => width >= 1 && width <= 1.4)).toBe(true);

    const composition = measureGet205LayoutV8Composition();
    expect(composition.unnamedGroundFraction).toBeLessThanOrEqual(0.1);
    expect(composition.boundedCoreStreetEdgeFraction).toBeGreaterThanOrEqual(0.8);
    expect(composition.overviewBuildingIdentityCount).toBeGreaterThanOrEqual(20);
    expect(composition.heroVisibleBuildingIdentityCount).toBeGreaterThanOrEqual(20);
    expect(composition.largestNonLandmarkHeroShare).toBeLessThanOrEqual(0.2);
    expect(composition.tallLowerLeftIdentityCount).toBeGreaterThanOrEqual(4);
  });

  it('prevents deep roof slabs while keeping tall city mass at the lower frame edge', () => {
    const bounds = GET205_LAYOUT_V8.buildingFootprints.map((footprint) => {
      const xs = footprint.polygon.map(({ x }) => x);
      const ys = footprint.polygon.map(({ y }) => y);
      return {
        footprint,
        left: Math.min(...xs),
        right: Math.max(...xs),
        top: Math.min(...ys),
        bottom: Math.max(...ys),
      };
    });
    const nonLandmarkSpans = bounds
      .filter(({ footprint }) => footprint.id !== 'hidzu.landmark')
      .map(({ left, right, top, bottom }) => Math.max(right - left, bottom - top));
    const nearMissionStreetWalls = bounds.filter(({ footprint, top, bottom }) =>
      (footprint.function.includes('life-street') ||
        footprint.function.includes('junction') ||
        footprint.function.includes('service-street-wall')) &&
      top < 29 && bottom > 20
    );
    const tallLowerEdge = bounds.filter(({ footprint, bottom }) =>
      bottom >= 34 && footprint.height >= 7
    );

    expect(Math.max(...nonLandmarkSpans)).toBeLessThanOrEqual(8);
    expect(Math.max(...nearMissionStreetWalls.map(({ footprint }) => footprint.height)))
      .toBeLessThanOrEqual(4);
    expect(tallLowerEdge).toHaveLength(6);
  });

  it('fits the mission reads inside one authoritative human-scale junction frame', () => {
    const junction = { x: 21, y: 20 };
    const project = ({ x, y }: { x: number; y: number }) => ({
      x: (x - y) * 32,
      y: (x + y) * 16,
    });
    const junctionScene = project(junction);
    const screenDeltaX = (point: { x: number; y: number }) =>
      Math.abs(project(point).x - junctionScene.x) * 2.5;
    const anchor = (id: string) => {
      const value = GET205_LAYOUT_V8.anchors.find((candidate) => candidate.id === id);
      if (!value) throw new Error(`missing v8 anchor: ${id}`);
      return value;
    };
    const landmark = GET205_LAYOUT_V8.buildingFootprints.find(
      ({ id }) => id === 'hidzu.landmark'
    );
    if (!landmark) throw new Error('missing HIDZU landmark');
    const xs = landmark.polygon.map(({ x }) => x);
    const ys = landmark.polygon.map(({ y }) => y);
    const landmarkFaceSceneY = (
      Math.max(...xs) + (Math.min(...ys) + Math.max(...ys)) / 2
    ) * 16 - landmark.height * 11 / 2 - 8;
    const cameraTopSceneY = junctionScene.y - 28 - 900 / 2 / 2.5;
    const landmarkLabelScreenY = (landmarkFaceSceneY - cameraTopSceneY) * 2.5;
    const landmarkForecourt = { x: 18, y: 18 };

    expect(screenDeltaX(anchor('terminal.outbound_transit').position))
      .toBeLessThanOrEqual(360);
    expect(screenDeltaX(anchor('blend.public_queue').position))
      .toBeLessThanOrEqual(520);
    expect(Math.max(
      Math.max(...xs) - Math.min(...xs),
      Math.max(...ys) - Math.min(...ys)
    )).toBeLessThanOrEqual(4.5);
    expect(landmarkLabelScreenY).toBeGreaterThanOrEqual(70);
    expect(landmarkLabelScreenY).toBeLessThanOrEqual(260);
    expect(GET205_LAYOUT_V8.surfaces.some(
      ({ polygon }) => isPointInPolygon(landmarkForecourt, polygon)
    )).toBe(true);
    expect(GET205_LAYOUT_V8.buildingFootprints.some(
      ({ polygon }) => isPointInPolygon(landmarkForecourt, polygon)
    )).toBe(false);
  });

  it('preserves one continuous safehouse-to-service mission route', () => {
    const closed = createGet205LayoutV8MovementContract(false);
    const open = createGet205LayoutV8MovementContract(true);

    GET205_LAYOUT_V8_ROUTE_PROOF.forEach(({ point }) => {
      expect(isPointWalkableWithClearance(closed, point)).toBe(true);
    });
    expect(isPointWalkableWithClearance(closed, { x: 21, y: 13.8 })).toBe(false);
    expect(isPointWalkableWithClearance(open, { x: 21, y: 13.8 })).toBe(true);
    expect(findDisconnectedRequiredAnchors(
      closed,
      'safehouse.spawn',
      ['entrance.logistics.service', 'objective.medkits']
    )).toEqual([]);
  });

  it('owns exactly seven authored runtime roles and no ambient allocation', () => {
    expect(GET205_LAYOUT_V8_POPULATION.map(({ id }) => id)).toEqual([
      'presence.transit.seated-west',
      'presence.transit.seated-east',
      'presence.transit.standing',
      'presence.cafe.seated-west',
      'presence.cafe.seated-east',
      'presence.guard.public',
      'presence.needle.launch',
    ]);
    expect(GET205_LAYOUT_V8_POPULATION).toHaveLength(7);
  });

  it('keeps desktop at 140-160px and uses the proven mobile-only mission fit', () => {
    const desktop = resolveLevel0RuntimeVisual(
      '?visualTreatment=get205-layout-v8',
      1440
    );
    const mobile = resolveLevel0RuntimeVisual(
      '?visualTreatment=get205-layout-v8',
      390
    );

    expect(desktop).toBe(GET205_LAYOUT_V8_VISUAL_PROFILES.desktop);
    expect(mobile).toBe(GET205_LAYOUT_V8_VISUAL_PROFILES.mobile);
    expect(desktop.runtimeEnabled).toBe(false);
    expect(desktop.layers).toEqual([]);
    expect(desktop.population).toBe(GET205_LAYOUT_V8_POPULATION);
    expect(desktop.proofStart).toEqual({ x: 16.8, y: 32.2 });
    expect(desktop.manualOverviewZoom).toBe(1.18);

    const desktopActorBodyPixels = 62 * LEVEL0_ACTOR_WORLD_SCALE * desktop.defaultZoom;
    const mobileActorBodyPixels = 62 * LEVEL0_ACTOR_WORLD_SCALE * mobile.defaultZoom;
    expect(desktop.actorScreenHeightTargetPx).toEqual({ min: 140, max: 160 });
    expect(mobile.defaultZoom).toBe(0.78);
    expect(mobile.actorScreenHeightTargetPx).toEqual({ min: 44, max: 50 });
    expect(mobile.zoomPresentation.cameraFollowOffsetXScenePixels).toBe(18);
    expect(desktopActorBodyPixels).toBeGreaterThanOrEqual(140);
    expect(desktopActorBodyPixels).toBeLessThanOrEqual(160);
    expect(mobileActorBodyPixels).toBeGreaterThanOrEqual(44);
    expect(mobileActorBodyPixels).toBeLessThanOrEqual(50);
  });
});
