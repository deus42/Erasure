export interface OcclusionRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface SelectiveOcclusionInput {
  readonly layerDepth: number;
  readonly actorDepth: number;
  readonly layerBounds: OcclusionRectangle;
  readonly actorBounds: OcclusionRectangle;
  readonly revealAlpha?: number;
}

const rectanglesOverlap = (
  first: OcclusionRectangle,
  second: OcclusionRectangle
): boolean =>
  first.width > 0 &&
  first.height > 0 &&
  second.width > 0 &&
  second.height > 0 &&
  first.x < second.x + second.width &&
  first.x + first.width > second.x &&
  first.y < second.y + second.height &&
  first.y + first.height > second.y;

/**
 * Keep normal depth occlusion until a foreground crop actually covers the
 * protagonist. Then reveal the actor without making the whole city x-ray.
 */
export const resolveSelectiveOcclusionMultiplier = ({
  layerDepth,
  actorDepth,
  layerBounds,
  actorBounds,
  revealAlpha = 0.24,
}: SelectiveOcclusionInput): number => {
  if (layerDepth <= actorDepth || !rectanglesOverlap(layerBounds, actorBounds)) return 1;
  return Math.max(0, Math.min(1, revealAlpha));
};
