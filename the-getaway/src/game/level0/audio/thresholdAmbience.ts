import { store } from '../../../store';
import { getLevel0AudioOutput, getLevel0Sample, primeLevel0AudioCues } from '../../feedback/audioCues';
import type { Level0CityCopy } from '../city/routeNames';
import type { StreetStage } from '../city/streetMoments';

export type AmbienceEmitterId =
  | 'ambience.restaurant'
  | 'ambience.workshop'
  | 'ambience.apartment';

export interface AmbienceEmitterDefinition {
  id: AmbienceEmitterId;
  anchorId: string;
  subtitle: Level0CityCopy;
  // Clock-following loudness target per street stage (OPEN-AUD-001 provisional
  // trial data; replaceable without code changes).
  stageLevels: Record<StreetStage, number>;
}

export const LEVEL0_AMBIENCE_EMITTERS: Record<AmbienceEmitterId, AmbienceEmitterDefinition> = {
  'ambience.restaurant': {
    id: 'ambience.restaurant',
    anchorId: 'audio.ambience.restaurant',
    subtitle: {
      en: 'Muffled restaurant chatter and dishes',
      uk: 'Приглушений гомін ресторану та посуд',
    },
    stageLevels: {
      evening: 1,
      'wind-down-first': 0.8,
      'wind-down-second': 0.5,
      curfew: 0.15,
      'last-train': 0.1,
    },
  },
  'ambience.workshop': {
    id: 'ambience.workshop',
    anchorId: 'audio.ambience.workshop',
    subtitle: {
      en: 'Workshop hum and slow machinery',
      uk: 'Гул майстерні й повільні механізми',
    },
    stageLevels: {
      evening: 0.9,
      'wind-down-first': 0.9,
      'wind-down-second': 0.6,
      curfew: 0.2,
      'last-train': 0.15,
    },
  },
  'ambience.apartment': {
    id: 'ambience.apartment',
    anchorId: 'audio.ambience.apartment',
    subtitle: {
      en: 'Television and voices behind an apartment wall',
      uk: 'Телевізор і голоси за стіною квартири',
    },
    stageLevels: {
      evening: 0.7,
      'wind-down-first': 0.7,
      'wind-down-second': 0.75,
      curfew: 0.8,
      'last-train': 0.8,
    },
  },
};

// Quadratic falloff from the threshold: full at the door, silent past 1.25x the
// authored radius, so the leak reads spatial instead of as a global bed.
export const computeAmbienceGain = (
  definition: AmbienceEmitterDefinition,
  options: { distance: number; radius: number; stage: StreetStage }
): number => {
  if (!Number.isFinite(options.distance) || options.radius <= 0) return 0;
  const reach = options.radius * 1.25;
  const proximity = Math.max(0, 1 - options.distance / reach);
  return definition.stageLevels[options.stage] * proximity * proximity;
};

export const computeAmbiencePan = (playerX: number, emitterX: number): number =>
  Math.max(-1, Math.min(1, (emitterX - playerX) / 8));

interface EmitterNodes {
  input: GainNode;
  gain: GainNode;
  pan: StereoPannerNode;
  sources: Array<AudioScheduledSourceNode>;
}

const MASTER_AMBIENCE_VOLUME = 0.05;
const PAUSED_DUCK = 0.3;

const createNoiseBuffer = (context: BaseAudioContext, seconds: number): AudioBuffer => {
  const length = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    // Brown-ish noise: integrate white noise for a soft interior texture.
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
};

const buildEmitterVoice = (
  context: BaseAudioContext,
  id: AmbienceEmitterId | 'warehouse',
  destination: AudioNode
): EmitterNodes => {
  const input = context.createGain();
  input.gain.value = 1;
  const gain = context.createGain();
  gain.gain.value = 0;
  const pan = context.createStereoPanner();
  input.connect(gain);
  gain.connect(pan);
  pan.connect(destination);

  const sources: Array<AudioScheduledSourceNode> = [];

  const addNoise = (filterFrequency: number, level: number) => {
    const source = context.createBufferSource();
    source.buffer = createNoiseBuffer(context, 2.4);
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const noiseGain = context.createGain();
    noiseGain.gain.value = level;
    source.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(input);
    source.start();
    sources.push(source);
  };

  const addTone = (
    frequency: number,
    level: number,
    type: OscillatorType,
    wobbleHz?: number
  ) => {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    const toneGain = context.createGain();
    toneGain.gain.value = level;
    oscillator.connect(toneGain);
    toneGain.connect(input);
    if (wobbleHz) {
      const lfo = context.createOscillator();
      lfo.frequency.value = wobbleHz;
      const lfoGain = context.createGain();
      lfoGain.gain.value = level * 0.6;
      lfo.connect(lfoGain);
      lfoGain.connect(toneGain.gain);
      lfo.start();
      sources.push(lfo);
    }
    oscillator.start();
    sources.push(oscillator);
  };

  if (id === 'warehouse') {
    addNoise(420, .18);
    addTone(100, .24, 'triangle');
  } else if (id === 'ambience.restaurant') {
    addNoise(900, 0.55);
    addTone(196, 0.1, 'sine', 0.35);
    addTone(247, 0.07, 'sine', 0.22);
  } else if (id === 'ambience.workshop') {
    addNoise(400, 0.35);
    addTone(55, 0.28, 'sawtooth', 0.9);
    addTone(110, 0.1, 'triangle', 1.7);
  } else {
    addNoise(600, 0.4);
    addTone(311, 0.06, 'sine', 0.18);
    addTone(415, 0.04, 'sine', 0.11);
  }

  return { input, gain, pan, sources };
};

type StreetLoopId = 'rain-street' | 'drone-hum' | 'music-night' | 'music-tension';

interface StreetLoop {
  source: AudioBufferSourceNode;
  filter: BiquadFilterNode | null;
  gain: GainNode;
  pan: StereoPannerNode | null;
  level: number;
  balance: number;
}

export interface AmbienceFrameInput {
  playerX: number;
  playerY: number;
  stage: StreetStage;
  paused: boolean;
  inSafehouse?: boolean;
  inWarehouse?: boolean;
  warehouseBlackout?: boolean;
  needle: { x: number; y: number } | null;
  emitters: Array<{ id: AmbienceEmitterId; x: number; y: number; radius: number }>;
}

export class Level0ThresholdAmbience {
  private musicStartedAt: number | null = null;
  private rainCutoff = 18000;

  private voices = new Map<AmbienceEmitterId | 'warehouse', EmitterNodes>();

  private disposed = false;
  private loops = new Map<StreetLoopId, StreetLoop>();

  private updateLoop(output: GainNode, id: StreetLoopId, level: number, balance = 0): void {
    const context = output.context;
    const music = id === 'music-night' || id === 'music-tension';
    let loop = this.loops.get(id);
    if (!loop) {
      const buffer = getLevel0Sample(id);
      if (!buffer || !level) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gain = context.createGain();
      gain.gain.value = 0;
      const pan = id === 'drone-hum' ? context.createStereoPanner() : null;
      const filter = id === 'rain-street' ? context.createBiquadFilter() : null;
      if (filter) {
        filter.type = 'lowpass';
        filter.frequency.value = this.rainCutoff;
        source.connect(filter).connect(gain);
      } else source.connect(gain);
      if (pan) gain.connect(pan).connect(output);
      else gain.connect(output);
      const now = context.currentTime;
      // A late decode or a first alert halfway through a bar must keep the two stems in phase.
      if (music) this.musicStartedAt ??= now;
      const offset = music && this.musicStartedAt !== null ? (now - this.musicStartedAt) % buffer.duration : 0;
      source.start(now, offset);
      loop = { source, filter, gain, pan, level: -1, balance: 0 };
      this.loops.set(id, loop);
    }
    if (level !== loop.level) {
      loop.gain.gain.setTargetAtTime(level, context.currentTime, music ? .65 : .16);
      loop.level = level;
    }
    if (balance !== loop.balance) {
      loop.pan?.pan.setTargetAtTime(balance, context.currentTime, .14);
      loop.balance = balance;
    }
  }

  updateFrame(input: AmbienceFrameInput): void {
    if (this.disposed) return;
    primeLevel0AudioCues();
    const output = getLevel0AudioOutput();
    if (!output || output.context.state !== 'running') return;

    const duck = input.paused ? PAUSED_DUCK : 1;
    const indoors = Boolean(input.inWarehouse);
    const rainLevel = indoors ? .14 * duck : input.inSafehouse ? .18 : .27 * duck;
    this.updateLoop(output, 'rain-street', rainLevel);
    if (indoors && !this.voices.has('warehouse')) this.voices.set('warehouse', buildEmitterVoice(output.context, 'warehouse', output));
    this.voices.get('warehouse')?.gain.gain.setTargetAtTime(indoors && !input.warehouseBlackout ? .065 * duck : 0, output.context.currentTime, .14);
    const cutoff = indoors || input.inSafehouse ? 520 : 18000;
    const rainFilter = this.loops.get('rain-street')?.filter;
    if (rainFilter && cutoff !== this.rainCutoff) {
      rainFilter.frequency.setTargetAtTime(cutoff, output.context.currentTime, .25);
      this.rainCutoff = cutoff;
    }
    const surveillance = store.getState().level0Runtime.run?.surveillance.level;
    const alert = surveillance === 'suspicious' || surveillance === 'pursuit';
    const curfew = input.stage === 'curfew' || input.stage === 'last-train';
    const tension = alert ? .18 : curfew ? .10 : 0;
    const musicDuck = input.paused ? .5 : 1;
    this.updateLoop(output, 'music-night', input.inSafehouse ? .22 : .18 * musicDuck);
    this.updateLoop(output, 'music-tension', input.inSafehouse ? 0 : tension * musicDuck);
    const drone = indoors || input.inSafehouse ? null : input.needle;
    const distance = drone ? Math.hypot(drone.x - input.playerX, drone.y - input.playerY) : Infinity;
    // Screen-right is the sum of both isometric ground axes.
    const balance = drone ? Math.max(-1, Math.min(1, (drone.x - input.playerX + drone.y - input.playerY) / 8)) : 0;
    this.updateLoop(output, 'drone-hum', .40 * Math.max(0, 1 - distance / 10) * duck, balance);

    for (const emitter of input.emitters) {
      const definition = LEVEL0_AMBIENCE_EMITTERS[emitter.id];
      if (!definition) continue;
      let voice = this.voices.get(emitter.id);
      if (!voice) {
        try {
          voice = buildEmitterVoice(output.context, emitter.id, output);
        } catch {
          continue;
        }
        this.voices.set(emitter.id, voice);
      }
      const distance = Math.hypot(input.playerX - emitter.x, input.playerY - emitter.y);
      const gain =
        computeAmbienceGain(definition, {
          distance,
          radius: emitter.radius,
          stage: input.stage,
        }) * (indoors ? 0 : duck) * MASTER_AMBIENCE_VOLUME;
      const now = output.context.currentTime;
      voice.gain.gain.setTargetAtTime(gain, now, 0.12);
      voice.pan.pan.setTargetAtTime(computeAmbiencePan(input.playerX, emitter.x), now, 0.2);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const { source, filter, gain, pan } of this.loops.values()) {
      const disconnect = () => {
        try {
          source.disconnect();
          filter?.disconnect();
          gain.disconnect();
          pan?.disconnect();
        } catch {
          // Disconnecting an already-released node graph must never throw upward.
        }
      };
      try {
        if (gain.context.state !== 'running') {
          // A suspended clock cannot finish a scheduled fade or emit "ended" on exit.
          disconnect();
          source.stop();
          continue;
        }
        const now = gain.context.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, .018);
        source.onended = disconnect;
        source.stop(now + .10);
      } catch {
        disconnect();
      }
    }
    this.loops.clear();
    for (const voice of this.voices.values()) {
      for (const source of voice.sources) {
        try {
          source.stop();
        } catch {
          // Sources that never started or already stopped are fine to ignore.
        }
      }
      try {
        voice.pan.disconnect();
        voice.gain.disconnect();
        voice.input.disconnect();
      } catch {
        // Disconnecting an already-released node graph must never throw upward.
      }
    }
    this.voices.clear();
  }
}
