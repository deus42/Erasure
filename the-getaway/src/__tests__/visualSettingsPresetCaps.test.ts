import {
  applyCameraVisualSettings,
  bindCameraToVisualSettings,
  getVisualSettings,
  getVisualFxBudgetForPreset,
  getVisualPresetCaps,
  resetVisualSettings,
  subscribeToVisualSettings,
  updateVisualSettings,
  type VisualPresetCaps,
} from '../game/settings/visualSettings';
import { MATERIAL_PALETTES } from '../game/visual/theme/materialPalettes';

type Preset = 'performance' | 'balanced' | 'cinematic';

const expectedCaps: Record<Preset, VisualPresetCaps> = {
  performance: {
    bloomStrengthCap: 0.18,
    vignetteCap: 0.22,
    colorMatrixEnabled: false,
    maxFogBands: 2,
    maxEmissiveZones: 6,
    wetReflectionAlpha: 0.08,
    occlusionFadeFloor: 0.56,
  },
  balanced: {
    bloomStrengthCap: 0.32,
    vignetteCap: 0.34,
    colorMatrixEnabled: true,
    maxFogBands: 4,
    maxEmissiveZones: 10,
    wetReflectionAlpha: 0.14,
    occlusionFadeFloor: 0.48,
  },
  cinematic: {
    bloomStrengthCap: 0.48,
    vignetteCap: 0.44,
    colorMatrixEnabled: true,
    maxFogBands: 6,
    maxEmissiveZones: 14,
    wetReflectionAlpha: 0.2,
    occlusionFadeFloor: 0.38,
  },
};

describe('visual settings preset caps', () => {
  const presets: Preset[] = ['performance', 'balanced', 'cinematic'];

  test.each(presets)('returns expected cap table for %s', (preset) => {
    expect(getVisualPresetCaps(preset)).toEqual(expectedCaps[preset]);
  });

  test.each(presets)('budget helper matches preset cap helper for %s', (preset) => {
    expect(getVisualFxBudgetForPreset(preset)).toEqual(getVisualPresetCaps(preset));
  });

  it('keeps readability guardrails across presets', () => {
    const performance = getVisualPresetCaps('performance');
    const balanced = getVisualPresetCaps('balanced');
    const cinematic = getVisualPresetCaps('cinematic');

    expect(performance.maxFogBands).toBeLessThan(balanced.maxFogBands);
    expect(balanced.maxFogBands).toBeLessThan(cinematic.maxFogBands);

    expect(performance.wetReflectionAlpha).toBeLessThan(balanced.wetReflectionAlpha);
    expect(balanced.wetReflectionAlpha).toBeLessThan(cinematic.wetReflectionAlpha);

    expect(performance.occlusionFadeFloor).toBeGreaterThan(balanced.occlusionFadeFloor);
    expect(balanced.occlusionFadeFloor).toBeGreaterThan(cinematic.occlusionFadeFloor);
  });
});

describe('visual settings runtime ownership', () => {
  afterEach(() => {
    resetVisualSettings();
  });

  it('publishes immutable snapshots and stops notifying an unsubscribed listener', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeToVisualSettings(listener);

    expect(listener).toHaveBeenCalledTimes(1);
    updateVisualSettings({
      qualityPreset: 'cinematic',
      lightsEnabled: true,
      bloom: { enabled: true, strength: 0.24 },
      vignette: { enabled: true, strength: 0.2 },
      colorMatrix: { enabled: true, saturation: 0.1 },
    });

    const snapshot = getVisualSettings();
    expect(snapshot).toMatchObject({
      qualityPreset: 'cinematic',
      lightsEnabled: true,
      bloom: { enabled: true, strength: 0.24 },
      vignette: { enabled: true, strength: 0.2 },
      colorMatrix: { enabled: true, saturation: 0.1 },
    });
    expect(listener).toHaveBeenCalledTimes(2);

    snapshot.bloom.strength = 99;
    expect(getVisualSettings().bloom.strength).toBe(0.24);

    unsubscribe();
    updateVisualSettings({ lightsEnabled: false });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('applies enabled camera effects in a stable color-matrix order', () => {
    const matrix = {
      saturate: jest.fn(),
      hue: jest.fn(),
      contrast: jest.fn(),
      brightness: jest.fn(),
    };
    const postFX = {
      addBloom: jest.fn(),
      addVignette: jest.fn(),
      addColorMatrix: jest.fn(() => matrix),
    };
    const camera = {
      clearFX: jest.fn(),
      postFX,
    } as unknown as Parameters<typeof applyCameraVisualSettings>[0];

    updateVisualSettings({
      bloom: {
        enabled: true,
        color: 0x123456,
        offsetX: 1,
        offsetY: 2,
        blurStrength: 3,
        strength: 0.4,
        steps: 5,
      },
      vignette: { enabled: true, x: 0.4, y: 0.6, radius: 0.8, strength: 0.2 },
      colorMatrix: {
        enabled: true,
        saturation: 0.1,
        hue: 0.2,
        contrast: 0.3,
        brightness: 0.9,
      },
    });

    applyCameraVisualSettings(camera);

    expect(camera.clearFX).toHaveBeenCalledTimes(1);
    expect(postFX.addBloom).toHaveBeenCalledWith(0x123456, 1, 2, 3, 0.4, 5);
    expect(postFX.addVignette).toHaveBeenCalledWith(0.4, 0.6, 0.8, 0.2);
    expect(matrix.saturate).toHaveBeenCalledWith(0.1, false);
    expect(matrix.hue).toHaveBeenCalledWith(0.2, true);
    expect(matrix.contrast).toHaveBeenCalledWith(0.3, true);
    expect(matrix.brightness).toHaveBeenCalledWith(0.9, true);
  });

  it('keeps disabled effects off and detaches camera bindings cleanly', () => {
    const postFX = {
      addBloom: jest.fn(),
      addVignette: jest.fn(),
      addColorMatrix: jest.fn(),
    };
    const camera = {
      clearFX: jest.fn(),
      postFX,
    } as unknown as Parameters<typeof applyCameraVisualSettings>[0];

    const unbind = bindCameraToVisualSettings(camera);
    expect(camera.clearFX).toHaveBeenCalledTimes(1);
    expect(postFX.addBloom).not.toHaveBeenCalled();
    expect(postFX.addVignette).not.toHaveBeenCalled();
    expect(postFX.addColorMatrix).not.toHaveBeenCalled();

    updateVisualSettings({ bloom: { enabled: true, strength: 0.1 } });
    expect(camera.clearFX).toHaveBeenCalledTimes(2);
    expect(postFX.addBloom).toHaveBeenCalledTimes(1);

    unbind();
    expect(camera.clearFX).toHaveBeenCalledTimes(3);
    updateVisualSettings({ bloom: { strength: 0.2 } });
    expect(camera.clearFX).toHaveBeenCalledTimes(3);
  });
});

describe('material palette registry', () => {
  it('keeps each registered palette self-identifying and visually complete', () => {
    expect(Object.keys(MATERIAL_PALETTES)).toEqual([
      'asphaltNight',
      'ferroConcrete',
      'rustedSteel',
      'hazardTech',
    ]);

    for (const [id, palette] of Object.entries(MATERIAL_PALETTES)) {
      expect(palette.id).toBe(id);
      expect(palette).toEqual(
        expect.objectContaining({
          base: expect.any(Number),
          highlight: expect.any(Number),
          shadow: expect.any(Number),
          accent: expect.any(Number),
          glow: expect.any(Number),
        })
      );
    }
  });
});
