import {
  GET205_HIDZU_RUNTIME_PROFILES,
  GET205_PRODUCTION_MANIFEST,
  GET205_TRANSITION_CONTRACT,
  resolveGet205AssetState,
  resolveGet205LightingLayers,
} from '../get205HidzuRuntime';

describe('GET-205 schema-v2 lighting resolver', () => {
  it('exposes one immutable placement graph with three state files per asset', () => {
    expect(GET205_PRODUCTION_MANIFEST.schemaVersion).toBe(2);
    expect(GET205_PRODUCTION_MANIFEST.lightingStates).toEqual([
      'dusk',
      'blue-hour',
      'curfew',
    ]);
    GET205_PRODUCTION_MANIFEST.profiles.forEach((profile) => {
      profile.assets.forEach((asset) => {
        expect(Object.keys(asset.states)).toEqual([
          'dusk',
          'blue-hour',
          'curfew',
        ]);
        expect(asset).not.toHaveProperty('path');
        expect(asset).not.toHaveProperty('sha256');
        expect(asset).not.toHaveProperty('bytes');
      });
    });
  });

  it('resolves aligned layers with state-specific texture paths and keys', () => {
    const visual = GET205_HIDZU_RUNTIME_PROFILES.desktop;
    const dusk = resolveGet205LightingLayers(visual, 'dusk');
    const blueHour = resolveGet205LightingLayers(visual, 'blue-hour');
    const curfew = resolveGet205LightingLayers(visual, 'curfew');

    expect(dusk).toHaveLength(25);
    expect(blueHour).toHaveLength(25);
    expect(curfew).toHaveLength(25);
    dusk.forEach((layer, index) => {
      const blueLayer = blueHour[index];
      const curfewLayer = curfew[index];
      expect({
        id: layer.id,
        kind: layer.kind,
        depth: layer.depth,
        width: layer.width,
        height: layer.height,
        focusPixel: layer.focusPixel,
        sourceCrop: layer.sourceCrop,
        occlusion: layer.occlusion,
      }).toEqual({
        id: blueLayer.id,
        kind: blueLayer.kind,
        depth: blueLayer.depth,
        width: blueLayer.width,
        height: blueLayer.height,
        focusPixel: blueLayer.focusPixel,
        sourceCrop: blueLayer.sourceCrop,
        occlusion: blueLayer.occlusion,
      });
      expect(curfewLayer.focusPixel).toEqual(layer.focusPixel);
      expect(layer.path).toContain('/dusk/');
      expect(blueLayer.path).toContain('/blue-hour/');
      expect(curfewLayer.path).toContain('/curfew/');
      expect(layer.textureKey).toContain(':dusk:');
      expect(blueLayer.textureKey).toContain(':blue-hour:');
      expect(curfewLayer.textureKey).toContain(':curfew:');
    });
  });

  it('provides typed per-asset state records and the approved timing contract', () => {
    expect(
      resolveGet205AssetState('desktop', 'background.north-west', 'curfew').path
    ).toContain('/desktop/curfew/');
    expect(GET205_TRANSITION_CONTRACT).toEqual({
      crossfadeMilliseconds: 750,
      phaseBoundaryMinutes: { 'blue-hour': 1200, curfew: 1320 },
      prefetchMinutes: { 'blue-hour': 1190, curfew: 1310 },
    });
  });
});
