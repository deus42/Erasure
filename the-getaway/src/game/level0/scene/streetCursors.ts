// The runtime shell owns the SVGs so the canvas and DOM resolve the same cursor art.
export const STREET_CURSOR_DEFAULT = 'var(--cursor-default, default)';
export const STREET_CURSOR_TALK = 'var(--cursor-talk, pointer)';
export const STREET_CURSOR_INTERACT = 'var(--cursor-interact, pointer)';
export const STREET_CURSOR_BLOCKED = 'var(--cursor-blocked, not-allowed)';
export const STREET_CURSOR_PAN = 'var(--cursor-pan, grab)';
export const STREET_CURSOR_PANNING = 'var(--cursor-panning, grabbing)';

export const STREET_CURSORS = {
  default: STREET_CURSOR_DEFAULT,
  talk: STREET_CURSOR_TALK,
  interact: STREET_CURSOR_INTERACT,
  blocked: STREET_CURSOR_BLOCKED,
  pan: STREET_CURSOR_PAN,
  panning: STREET_CURSOR_PANNING,
} as const;
export type StreetCursorMode = keyof typeof STREET_CURSORS;
