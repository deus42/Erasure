import type { Level0SurveillanceRuntimeState } from '../../../game/level0/runtime/types';

/** How the street currently sees the hero, as the HUD names it. */
export const OBSERVATION_COPY = {
  unobserved: { en: 'Unobserved', uk: 'Не помічено' },
  watched: { en: 'Watched', uk: 'Під наглядом' },
  suspicious: { en: 'Suspicious', uk: 'Підозра' },
  pursuit: { en: 'Pursuit', uk: 'Погоня' },
} as const;

export type Level0ObservationState = keyof typeof OBSERVATION_COPY;

export const observationStateOf = (
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>
): Level0ObservationState => {
  if (surveillance.level === 'pursuit') return 'pursuit';
  if (surveillance.level === 'suspicious') return 'suspicious';
  return surveillance.directlyObserved ? 'watched' : 'unobserved';
};
