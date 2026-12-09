export type Level0FeedbackCue =
  | 'pickup' | 'objective' | 'invalid' | 'curfew' | 'paranoia' | 'recovery'
  | 'mission' | 'street-pa' | 'last-train' | 'grounding';

const SAMPLES = [
  'rain-street', 'drone-hum', 'footstep-wet-1', 'footstep-wet-2', 'footstep-wet-3',
  'footstep-dry-1', 'footstep-dry-2', 'footstep-dry-3', 'breaker-clunk', 'door-transition',
  'umbrella-open', 'latch-tick', 'latch-open', 'paper-stamp', 'alert-camera', 'stage-chime', 'music-night', 'music-tension',
  'cafe-ambience', 'cafe-shutter', 'warehouse-chiller', 'warehouse-power-up', 'rain-umbrella',
  'train-distant', 'paranoia-pulse',
] as const;
export type Level0Sample = typeof SAMPLES[number];

export type Level0AudioBus = 'master' | 'music' | 'worldFx';
export interface Level0AudioMix {
  master: number;
  music: number;
  worldFx: number;
}
type SampleBus = 'music' | 'worldFx' | 'alertFx';
export const LEVEL0_AUDIO_MIX_KEY = 'untagged-audio-mix';
export const LEVEL0_AUDIO_MIX_EVENT = 'level0:audio-mix';
export const DEFAULT_LEVEL0_AUDIO_MIX: Level0AudioMix = { master: 1, music: 1, worldFx: 1 };

const MUTE_KEY = 'untagged-audio-muted';
const BUS_NAMES = ['master', 'music', 'worldFx'] as const;
const WORLD_LOCAL_SHOTS = new Set<Level0Sample>(['cafe-shutter', 'warehouse-power-up', 'train-distant']);
const buffers = new Map<Level0Sample, AudioBuffer>();
const activeShots = new Map<() => void, Level0Sample>();
let context: AudioContext | null = null;
let graph: ReturnType<typeof createMixer> | null = null;
let listening = false;
let paranoia = 0;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const perceptualGain = (v: number): number => Math.pow(clamp01(v), 1.6);

function mergeMix(base: Level0AudioMix, patch: unknown): Level0AudioMix {
  const next = { ...base };
  if (!patch || typeof patch !== 'object') return next;
  for (const bus of BUS_NAMES) {
    const v = (patch as Partial<Level0AudioMix>)[bus];
    if (typeof v === 'number' && Number.isFinite(v)) next[bus] = clamp01(v);
  }
  return next;
}

function readMix(): Level0AudioMix {
  try {
    return mergeMix(DEFAULT_LEVEL0_AUDIO_MIX, JSON.parse(window.localStorage.getItem(LEVEL0_AUDIO_MIX_KEY) ?? '{}'));
  } catch {
    return { ...DEFAULT_LEVEL0_AUDIO_MIX };
  }
}

let mix = readMix();
export function getLevel0AudioMix(): Level0AudioMix {
  return { ...mix };
}

export function rampLevel0Gain(node: GainNode, value: number, seconds = .065): void {
  const param = node.gain;
  const now = node.context.currentTime;
  if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
  else {
    const current = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(current, now);
  }
  param.linearRampToValueAtTime(value, now + seconds);
}

export function setLevel0AudioMix(next: Partial<Level0AudioMix>): Level0AudioMix {
  const previous = mix;
  mix = mergeMix(previous, next);
  if (graph) {
    for (const bus of BUS_NAMES) {
      if (mix[bus] === previous[bus]) continue;
      const gain = perceptualGain(mix[bus]);
      rampLevel0Gain(graph[bus], gain);
      if (bus === 'worldFx') rampLevel0Gain(graph.alertFx, gain);
    }
  }
  try {
    window.localStorage.setItem(LEVEL0_AUDIO_MIX_KEY, JSON.stringify(mix));
  } catch {
    // The session mix still works with storage blocked.
  }
  return getLevel0AudioMix();
}

export function setLevel0AudioBusVolume(bus: Level0AudioBus, value: number): Level0AudioMix {
  return setLevel0AudioMix({ [bus]: value });
}

function worldCutoff(amount: number): number {
  // Interpolate in octaves between the calm, tense and on-edge targets.
  if (amount <= .35) return 18000 * (4800 / 18000) ** (amount / .35);
  if (amount <= .78) return 4800 * (1350 / 4800) ** ((amount - .35) / .43);
  return 1350 * (950 / 1350) ** ((amount - .78) / .22);
}

export function setLevel0ParanoiaAcoustic(intensity: number): void {
  if (!Number.isFinite(intensity)) return;
  const next = clamp01(intensity);
  if (next === paranoia || (next !== 0 && Math.abs(next - paranoia) < .005)) return;
  paranoia = next;
  if (graph && context) graph.filter.frequency.setTargetAtTime(worldCutoff(next), context.currentTime, .14);
}

function createMixer(audio: AudioContext) {
  const music = audio.createGain();
  const master = audio.createGain();
  const worldFxInput = audio.createGain();
  const worldFx = audio.createGain();
  const alertFx = audio.createGain();
  const mute = audio.createGain();
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = .85;
  filter.frequency.value = worldCutoff(paranoia);
  const exterior = audio.createBiquadFilter();
  exterior.type = 'lowpass';
  exterior.frequency.value = 18000;
  exterior.connect(worldFxInput);
  music.gain.value = perceptualGain(mix.music);
  master.gain.value = perceptualGain(mix.master);
  worldFx.gain.value = alertFx.gain.value = perceptualGain(mix.worldFx);
  mute.gain.value = muted ? 0 : 1;
  music.connect(master);
  worldFxInput.connect(filter).connect(worldFx).connect(master);
  alertFx.connect(master);
  master.connect(mute).connect(audio.destination);
  return { music, master, worldFxInput, worldFx, alertFx, filter, mute, exterior };
}

export function getLevel0AudioBus(bus: SampleBus): GainNode | null {
  if (!graph) return null;
  return bus === 'worldFx' ? graph.worldFxInput : graph[bus];
}

// Rain and the passing train share the outdoor-to-listener path through glass or a roof.
export function getLevel0ExteriorFilter(): BiquadFilterNode | null {
  return graph?.exterior ?? null;
}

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
  if (muted !== next && graph) rampLevel0Gain(graph.mute, next ? 0 : 1);
  muted = next;
  // Unconditionally queue resume on visible unmute so a pending suspend() cannot win the race.
  if (!muted && context && !document.hidden) {
    void context.resume().catch(() => {});
  }
  try {
    window.localStorage.setItem(MUTE_KEY, next ? '1' : '0');
  } catch {
    // Keep the in-session setting when persistent storage is unavailable.
  }
}

export function getLevel0AudioOutput(): GainNode | null {
  return getLevel0AudioBus('worldFx');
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
  if (!window.AudioContext || document.hidden) return;
  try {
    if (!context) {
      context = new AudioContext();
      graph = createMixer(context);
      for (const id of SAMPLES) void loadSample(context, id);
    }
    if (!muted) void context.resume().catch(() => {});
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
    // Queue the desired state even when the previous suspend/resume is still pending.
    if (document.hidden) void context.suspend().catch(() => {});
    else if (!muted) void context.resume().catch(() => {});
  });
  window.addEventListener(LEVEL0_AUDIO_MIX_EVENT, (event) => {
    setLevel0AudioMix((event as CustomEvent<Partial<Level0AudioMix>>).detail);
  });
  window.addEventListener('level0:audio-mute', (event) => {
    const next = (event as CustomEvent<unknown>).detail;
    if (typeof next === 'boolean') setLevel0AudioMuted(next);
  });
  window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { capture: true, passive: true });
  if (navigator.userActivation?.hasBeenActive) unlockAudio();
}

function sampleBus(id: Level0Sample): SampleBus {
  if (id === 'alert-camera' || id === 'stage-chime' || id === 'paranoia-pulse') return 'alertFx';
  if (id === 'music-night' || id === 'music-tension') return 'music';
  return 'worldFx';
}

export function playLevel0Sample(id: Level0Sample, volume: number, options?: {
  bus?: SampleBus; pan?: number; lowpassHz?: number;
}): boolean {
  const buffer = buffers.get(id);
  const bus = options?.bus ?? sampleBus(id);
  const output = id === 'train-distant' && bus === 'worldFx' ? getLevel0ExteriorFilter() : getLevel0AudioBus(bus);
  if (!context || context.state !== 'running' || !output || !buffer) return false;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  let filter: BiquadFilterNode | undefined;
  if (options?.lowpassHz !== undefined) {
    filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = options.lowpassHz;
    source.connect(filter).connect(gain);
  } else source.connect(gain);
  const pan = options?.pan;
  const panner = pan !== undefined && Number.isFinite(pan) ? context.createStereoPanner() : null;
  if (panner && pan !== undefined) {
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    gain.connect(panner).connect(output);
  } else gain.connect(output);

  const disconnect = () => {
    source.onended = null;
    try {
      source.disconnect();
      gain.disconnect();
      filter?.disconnect();
      panner?.disconnect();
    } catch {
      // Ignore already detached nodes.
    }
    activeShots.delete(stop);
  };
  const stop = () => {
    try {
      source.stop();
    } catch {
      // Ignore already stopped sources.
    }
    disconnect();
  };
  activeShots.set(stop, id);
  source.onended = disconnect;
  source.start();
  return true;
}

export function stopLevel0WorldShots(): void {
  for (const [stop, id] of [...activeShots.entries()]) {
    if (WORLD_LOCAL_SHOTS.has(id)) stop();
  }
}

export function stopLevel0Samples(): void {
  for (const stop of [...activeShots.keys()]) stop();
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
  playLevel0Sample(feedbackSamples[cue], cue === 'last-train' ? .24 : .30);
}
