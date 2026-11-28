import type { Level0SurveillanceRuntimeState } from '../../../game/level0/runtime/types';

export type Level0ObservationState = 'unobserved' | 'watched' | 'suspicious' | 'pursuit';

/** The HUD names only real danger; an unobserved street shows nothing. */
export const OBSERVATION_COPY: Record<Exclude<Level0ObservationState, 'unobserved'>, { en: string; uk: string }> = {
  watched: { en: 'In sight', uk: 'У полі зору' },
  suspicious: { en: 'Suspicious', uk: 'Підозра' },
  pursuit: { en: 'Chased', uk: 'Погоня' },
};

export const observationStateOf = (
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>
): Level0ObservationState => {
  if (surveillance.level === 'pursuit') return 'pursuit';
  if (surveillance.level === 'suspicious') return 'suspicious';
  return surveillance.directlyObserved ? 'watched' : 'unobserved';
};
