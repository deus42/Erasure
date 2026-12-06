export type Level0FeedbackCue =
  | 'pickup' | 'objective' | 'invalid' | 'curfew' | 'paranoia' | 'recovery'
  | 'mission' | 'street-pa' | 'last-train' | 'grounding';

const SAMPLES = [
  'rain-street', 'drone-hum', 'footstep-wet-1', 'footstep-wet-2', 'footstep-wet-3',
  'footstep-dry-1', 'footstep-dry-2', 'footstep-dry-3', 'breaker-clunk', 'door-transition',
  'umbrella-open', 'token-clink', 'latch-tick', 'latch-open', 'paper-stamp', 'alert-camera', 'stage-chime', 'music-night', 'music-tension',
] as const;
export type Level0Sample = typeof SAMPLES[number];

let context: AudioContext | null = null;
let output: GainNode | null = null;
const buffers = new Map<Level0Sample, AudioBuffer>();
let listening = false;
let resumeOnVisible = false;
const MUTE_KEY = 'untagged-audio-muted';

function readStoredMute(fallback: boolean): boolean {
  try {
    const value = window.localStorage.getItem(MUTE_KEY);
    return value === null ? fallback : value === '1';
  } catch {
    return fallback;
  }
}

let muted = readStoredMute(false);

export function isLevel0AudioMuted(): boolean {
  return muted;
}

export function setLevel0AudioMuted(next: boolean): void {
  if (muted !== next && output) {
    const now = output.context.currentTime;
    const gain = output.gain;
    const current = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(current, now);
    gain.linearRampToValueAtTime(next ? 0 : 1, now + .08);
  }
  muted = next;
  if (!muted && context?.state === 'suspended' && (typeof document === 'undefined' || !document.hidden)) {
    void context.resume().catch(() => {});
  }
  try {
    window.localStorage.setItem(MUTE_KEY, next ? '1' : '0');
  } catch {
    // Keep the in-session setting when persistent storage is unavailable.
  }
}

export function getLevel0AudioOutput(): GainNode | null {
  return output;
}

export function getLevel0AudioContext(): AudioContext | null {
  return context;
}

export function getLevel0Sample(id: Level0Sample): AudioBuffer | undefined {
  return buffers.get(id);
}

async function loadSample(audio: AudioContext, id: Level0Sample): Promise<void> {
  try {
    const response = await fetch('/audio/level0/' + id + '.mp3');
    if (response.ok) buffers.set(id, await audio.decodeAudioData(await response.arrayBuffer()));
  } catch {
    // Audio is optional when the browser denies playback or the asset is unavailable.
  }
}

function unlockAudio(): void {
  if (!window.AudioContext) return;
  if (typeof document !== 'undefined' && document.hidden) {
    if (context) resumeOnVisible = !muted;
    return;
  }
  try {
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = muted ? 0 : 1;
      output.connect(context.destination);
      for (const id of SAMPLES) void loadSample(context, id);
    }
    if (!muted && context.state !== 'running') void context.resume().catch(() => {});
  } catch {
    // Keep the next genuine gesture eligible to unlock playback.
  }
}

// One shared context and one gesture handler per page, including after Restart.
export function primeLevel0AudioCues(): void {
  if (typeof window === 'undefined' || listening) return;
  listening = true;
  muted = readStoredMute(muted);
  document.addEventListener('visibilitychange', () => {
    if (!context) return;
    if (document.hidden && context.state === 'running') {
      resumeOnVisible = true;
      void context.suspend().catch(() => {});
    } else if (!document.hidden && resumeOnVisible) {
      resumeOnVisible = false;
      if (!muted) void context.resume().catch(() => {});
    }
  });
  window.addEventListener('level0:audio-mute', (event) => {
    const next = (event as CustomEvent<unknown>).detail;
    if (typeof next === 'boolean') setLevel0AudioMuted(next);
  });
  window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { capture: true, passive: true });
  if (navigator.userActivation?.hasBeenActive) unlockAudio();
}

export function playLevel0Sample(id: Level0Sample, volume: number): void {
  const buffer = buffers.get(id);
  if (!context || context.state !== 'running' || !output || !buffer) return;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain).connect(output);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };
  source.start();
}

const feedbackSamples: Record<Level0FeedbackCue, Level0Sample> = {
  pickup: 'latch-open', objective: 'stage-chime', invalid: 'alert-camera', curfew: 'stage-chime',
  paranoia: 'alert-camera', recovery: 'stage-chime', mission: 'stage-chime', grounding: 'stage-chime',
  'street-pa': 'stage-chime', 'last-train': 'stage-chime',
};
const lastCueAt = new Map<Level0FeedbackCue, number>();

export function playLevel0FeedbackCue(cue: Level0FeedbackCue): void {
  primeLevel0AudioCues();
  const now = performance.now();
  if (now - (lastCueAt.get(cue) ?? -Infinity) < 160) return;
  lastCueAt.set(cue, now);
  playLevel0Sample(feedbackSamples[cue], .30);
}
