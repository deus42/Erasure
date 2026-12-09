import { store } from '../../../store';
import {
  getLevel0AudioBus, getLevel0ExteriorFilter, getLevel0Sample, playLevel0Sample,
  rampLevel0Gain, setLevel0ParanoiaAcoustic, stopLevel0Samples, type Level0Sample,
} from '../../feedback/audioCues';
import { CAFE_AMBIENCE_ANCHOR } from '../episode/augustGeometry';
import { EVENING } from '../episode/eveningTimetable';
import { STREET_DOORS } from '../episode/warehouseGeometry';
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
      curfew: 0,
      'last-train': 0,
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

function spatialGain(definition: AmbienceEmitterDefinition, distance: number, radius: number, stage: StreetStage): number {
  if (!Number.isFinite(distance) || radius <= 0) return 0;
  const proximity = Math.max(0, 1 - distance / (radius * 1.25));
  return definition.stageLevels[stage] * proximity * proximity;
}

export const computeAmbienceGain = (
  definition: AmbienceEmitterDefinition,
  options: { distance: number; radius: number; stage: StreetStage }
): number => spatialGain(definition, options.distance, options.radius, options.stage);

export const computeAmbiencePan = (playerX: number, emitterX: number): number =>
  Math.max(-1, Math.min(1, (emitterX - playerX) / 8));

type RoomTone = 'ambience.workshop' | 'ambience.apartment';
type LoopId = RoomTone | Extract<Level0Sample,
  'cafe-ambience' | 'drone-hum' | 'rain-street' | 'rain-umbrella' | 'warehouse-chiller'
  | 'paranoia-pulse' | 'music-night' | 'music-tension'>;

interface AmbienceLoop {
  source: AudioBufferSourceNode;
  gain: GainNode;
  filter: BiquadFilterNode | null;
  pan: StereoPannerNode | null;
  level: number;
  balance: number;
  rate: number;
}

export interface AmbienceFrameInput {
  playerX: number;
  playerY: number;
  stage: StreetStage;
  paused: boolean;
  inSafehouse?: boolean;
  inWarehouse?: boolean;
  warehouseBlackout?: boolean;
  worldMinute?: number;
  cafeLevel?: number;
  paranoia?: number;
  latchActive?: boolean;
  umbrellaOpen?: boolean;
  underShelter?: boolean;
  silentJump?: boolean;
  needle: { x: number; y: number } | null;
  emitters: ReadonlyArray<{ id: AmbienceEmitterId; x: number; y: number; radius: number }>;
}

const EMITTER_LOOPS: Record<AmbienceEmitterId, LoopId> = {
  'ambience.restaurant': 'cafe-ambience',
  'ambience.workshop': 'ambience.workshop',
  'ambience.apartment': 'ambience.apartment',
};
const EXTERIOR_RELAY = { bus: 'worldFx', lowpassHz: 1200 } as const;

// A shared, soft room tone behind the two quieter thresholds. Taper the ends to zero
// so neither the workshop nor the apartment needs a live oscillator.
function createRoomTone(context: BaseAudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, Math.round(2.4 * context.sampleRate), context.sampleRate);
  const data = buffer.getChannelData(0);
  const edge = Math.round(.02 * context.sampleRate);
  let sample = 0;
  for (let i = 0; i < data.length; i++) {
    sample = .98 * sample + .02 * (Math.random() * 2 - 1);
    data[i] = sample * Math.min(1, i / edge, (data.length - 1 - i) / edge);
  }
  return buffer;
}

export class Level0ThresholdAmbience {
  private readonly loops = new Map<LoopId, AmbienceLoop>();
  private musicStartedAt: number | null = null;
  private roomTone?: AudioBuffer;
  private rainCutoff = NaN;
  private previousMinute?: number;
  private wasOnStreet = false;
  private wasInBlackout = false;
  private shutterPlayed = false;
  private pendingShutterUntil = 0;
  private trainPlayed = false;
  private pendingTrainUntil = 0;
  private disposed = false;

  private startLoop(id: LoopId, output: AudioNode): AmbienceLoop | undefined {
    const context = output.context;
    const room = id === 'ambience.workshop' || id === 'ambience.apartment';
    const buffer = room ? (this.roomTone ??= createRoomTone(context)) : getLevel0Sample(id);
    if (!buffer) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = context.createGain();
    gain.gain.value = 0;
    const filter = room ? context.createBiquadFilter() : null;
    if (filter) {
      filter.frequency.value = id === 'ambience.workshop' ? 350 : 600;
      source.connect(filter).connect(gain);
    } else source.connect(gain);
    const pan = room || id === 'drone-hum' || id === 'cafe-ambience' ? context.createStereoPanner() : null;
    if (pan) gain.connect(pan).connect(output);
    else gain.connect(output);

    const now = context.currentTime;
    let offset = id === 'ambience.apartment' ? buffer.duration / 2 : 0;
    if (id === 'music-night' || id === 'music-tension') {
      this.musicStartedAt ??= now;
      offset = (now - this.musicStartedAt) % buffer.duration;
    }
    source.start(now, offset);
    const loop = { source, gain, filter, pan, level: 0, balance: 0, rate: 1 };
    this.loops.set(id, loop);
    return loop;
  }

  private updateLoop(id: LoopId, output: AudioNode, level: number, fade: number, balance = 0, rate = 1): void {
    let loop = this.loops.get(id);
    if (!loop && level > 0) loop = this.startLoop(id, output);
    if (!loop) return;
    const now = output.context.currentTime;
    if (level !== loop.level) {
      if (id === 'rain-umbrella' || id === 'rain-street' || (id === 'warehouse-chiller' && level > 0)) {
        rampLevel0Gain(loop.gain, level, fade);
      } else {
        loop.gain.gain.setTargetAtTime(level, now, fade);
      }
      loop.level = level;
    }
    if (balance !== loop.balance) {
      loop.pan?.pan.setTargetAtTime(balance, now, .14);
      loop.balance = balance;
    }
    if (rate !== loop.rate) {
      loop.source.playbackRate.setTargetAtTime(rate, now, .15);
      loop.rate = rate;
    }
  }

  private updateBoundaries(input: AmbienceFrameInput, street: boolean): void {
    const minute = input.worldMinute;
    const previous = this.previousMinute;
    const nowMs = performance.now();
    if (!street) this.pendingShutterUntil = 0;
    if (!this.shutterPlayed && street && this.wasOnStreet && !input.paused && !input.silentJump &&
        minute !== undefined && previous !== undefined && previous < EVENING.curfew &&
        minute >= EVENING.curfew && minute - previous <= 20) {
      this.pendingShutterUntil = nowMs + 2500;
    }
    if (!this.shutterPlayed && this.pendingShutterUntil > nowMs && street && !input.paused) {
      const dx = CAFE_AMBIENCE_ANCHOR.x - input.playerX;
      const dy = CAFE_AMBIENCE_ANCHOR.y - input.playerY;
      const level = .44 * (.45 + .55 / (1 + Math.hypot(dx, dy) / 7));
      if (playLevel0Sample('cafe-shutter', level, { pan: computeAmbiencePan(0, dx + dy) })) {
        this.shutterPlayed = true;
        this.pendingShutterUntil = 0;
      }
    }
    // Trigger the 23:30 distant train at the actual world-clock crossing with the listener's current acoustics.
    if (!this.trainPlayed && !input.silentJump && minute !== undefined && previous !== undefined &&
        previous < EVENING.lastTrain && minute >= EVENING.lastTrain && minute - previous <= 25) {
      this.pendingTrainUntil = nowMs + 2500;
    }
    if (!this.trainPlayed && this.pendingTrainUntil > nowMs) {
      if (playLevel0Sample('train-distant', .56)) {
        this.trainPlayed = true;
        this.pendingTrainUntil = 0;
      }
    }
    if (this.wasInBlackout && !input.warehouseBlackout && !input.silentJump && !input.paused) {
      if (input.inWarehouse) playLevel0Sample('warehouse-power-up', .42);
      else if (street) {
        const door = STREET_DOORS.warehouse_public;
        if (Math.hypot(input.playerX - door.x, input.playerY - door.y) <= 11) {
          playLevel0Sample('warehouse-power-up', .18, EXTERIOR_RELAY);
        }
      }
    }
    this.wasInBlackout = Boolean((input.inWarehouse || street) && input.warehouseBlackout);
    this.previousMinute = minute;
    this.wasOnStreet = street;
  }

  private updatePressure(input: AmbienceFrameInput, output: GainNode): void {
    const stress = input.paranoia ?? 0;
    let filter = 0, pulse = 0, rate = 1;
    if (stress >= 70) {
      const t = Math.min(1, (stress - 70) / 29);
      filter = .78 + .22 * t;
      pulse = .36 + .12 * t;
      if (input.latchActive) {
        pulse += .10;
        rate = 1.18;
      }
    } else if (stress >= 35) {
      const t = Math.min(1, (stress - 35) / 34);
      filter = .16 + .26 * t;
      pulse = .07 + .09 * t;
    }
    if (input.inSafehouse) {
      filter *= .25;
      pulse *= .30;
    }
    if (input.paused) {
      filter *= .35;
      pulse *= .25;
    }
    setLevel0ParanoiaAcoustic(filter);
    this.updateLoop('paranoia-pulse', output, pulse, .15, 0, rate);
  }

  updateFrame(input: AmbienceFrameInput): void {
    if (this.disposed) return;
    const street = !input.inWarehouse && !input.inSafehouse;
    this.updateBoundaries(input, street);
    const world = getLevel0AudioBus('worldFx');
    const music = getLevel0AudioBus('music');
    const alertFx = getLevel0AudioBus('alertFx');
    const exterior = getLevel0ExteriorFilter();
    if (!world || world.context.state !== 'running' || !music || !alertFx || !exterior) return;

    const sheltered = street && input.underShelter;
    const cutoff = street ? (sheltered ? 2100 : 18000) : 520;
    if (cutoff !== this.rainCutoff) {
      exterior.frequency.setTargetAtTime(cutoff, world.context.currentTime, .15);
      this.rainCutoff = cutoff;
    }
    const rainDuck = input.inSafehouse ? 1 : input.paused ? .55 : 1;
    let rain = .27, canopy = 0;
    if (!street) rain = input.inWarehouse ? .13 : .16;
    else if (sheltered || input.umbrellaOpen) {
      rain = .21;
      if (input.umbrellaOpen) canopy = sheltered ? .06 : .25;
    }
    this.updateLoop('rain-street', exterior, rain * rainDuck, .15);
    this.updateLoop('rain-umbrella', world, canopy * rainDuck, .15);

    const duck = input.paused ? .3 : 1;
    const chilling = input.inWarehouse && !input.warehouseBlackout;
    this.updateLoop('warehouse-chiller', world, chilling ? .48 * duck : 0, this.wasInBlackout ? .025 : .45);
    this.updatePressure(input, alertFx);
    const surveillance = store.getState().level0Runtime.run?.surveillance.level;
    const alert = surveillance === 'suspicious' || surveillance === 'pursuit';
    const curfew = input.stage === 'curfew' || input.stage === 'last-train';
    const tension = alert ? .18 : curfew ? .10 : 0;
    const musicDuck = input.paused ? .5 : 1;
    this.updateLoop('music-night', music, input.inSafehouse ? .22 : .18 * musicDuck, .65);
    this.updateLoop('music-tension', music, input.inSafehouse ? 0 : tension * musicDuck, .65);
    const drone = street ? input.needle : null;
    const listenerX = input.playerX + input.playerY;
    const distance = drone ? Math.hypot(drone.x - input.playerX, drone.y - input.playerY) : Infinity;
    const balance = drone ? computeAmbiencePan(listenerX, drone.x + drone.y) : 0;
    this.updateLoop('drone-hum', world, .40 * Math.max(0, 1 - distance / 10) * duck, .16, balance);

    for (let i = 0; i < input.emitters.length; i++) {
      const emitter = input.emitters[i];
      const definition = LEVEL0_AMBIENCE_EMITTERS[emitter.id];
      const distance = Math.hypot(input.playerX - emitter.x, input.playerY - emitter.y);
      let level = street ? spatialGain(definition, distance, emitter.radius, input.stage) * duck : 0;
      if (emitter.id === 'ambience.restaurant') {
        const closed = input.worldMinute !== undefined && input.worldMinute >= EVENING.curfew;
        level *= closed ? 0 : .68 * (input.cafeLevel ?? 1);
      } else level *= .12;
      this.updateLoop(EMITTER_LOOPS[emitter.id], world, level, .12, computeAmbiencePan(listenerX, emitter.x + emitter.y));
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.pendingShutterUntil = 0;
    this.pendingTrainUntil = 0;
    for (const { source, gain, filter, pan } of this.loops.values()) {
      try {
        if (gain.context.state === 'running') {
          // Fade across Restart. The wall-clock cleanup also runs if the audio
          // clock is suspended before the scheduled stop.
          rampLevel0Gain(gain, 0, .035);
          source.stop(gain.context.currentTime + .04);
          window.setTimeout(disconnect, 60);
        } else {
          source.stop();
          disconnect();
        }
      } catch {
        disconnect();
      }

      function disconnect() {
        try {
          source.disconnect();
          filter?.disconnect();
          gain.disconnect();
          pan?.disconnect();
        } catch {
          // Ignore nodes already detached by the audio context.
        }
      }
    }
    this.loops.clear();
    this.roomTone = undefined;
    stopLevel0Samples();
    setLevel0ParanoiaAcoustic(0);
    const exterior = getLevel0ExteriorFilter();
    if (exterior) exterior.frequency.setTargetAtTime(18000, exterior.context.currentTime, .15);
  }
}
