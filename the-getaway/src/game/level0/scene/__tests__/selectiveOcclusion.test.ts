import { resolveSelectiveOcclusionMultiplier } from '../selectiveOcclusion';

const actorBounds = { x: 100, y: 100, width: 32, height: 72 };

describe('resolveSelectiveOcclusionMultiplier', () => {
  it('selectively reveals a foreground crop that covers the protagonist', () => {
    expect(resolveSelectiveOcclusionMultiplier({
      layerDepth: 600,
      actorDepth: 500,
      layerBounds: { x: 80, y: 80, width: 100, height: 120 },
      actorBounds,
    })).toBe(0.24);
  });

  it('keeps full opacity when depth or screen overlap does not occlude the protagonist', () => {
    expect(resolveSelectiveOcclusionMultiplier({
      layerDepth: 400,
      actorDepth: 500,
      layerBounds: { x: 80, y: 80, width: 100, height: 120 },
      actorBounds,
    })).toBe(1);
    expect(resolveSelectiveOcclusionMultiplier({
      layerDepth: 600,
      actorDepth: 500,
      layerBounds: { x: 240, y: 80, width: 100, height: 120 },
      actorBounds,
    })).toBe(1);
  });

  it('clamps an authored reveal alpha to a valid multiplier', () => {
    expect(resolveSelectiveOcclusionMultiplier({
      layerDepth: 600,
      actorDepth: 500,
      layerBounds: { x: 80, y: 80, width: 100, height: 120 },
      actorBounds,
      revealAlpha: 0.08,
    })).toBe(0.08);
    expect(resolveSelectiveOcclusionMultiplier({
      layerDepth: 600,
      actorDepth: 500,
      layerBounds: { x: 80, y: 80, width: 100, height: 120 },
      actorBounds,
      revealAlpha: 2,
    })).toBe(1);
  });
});
