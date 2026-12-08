"""Synthesize the Level 0 Foley pack. Run with Python 3 and Homebrew FFmpeg."""

from array import array
from math import cos, exp, pi, sin, sqrt, tau
from pathlib import Path
from random import Random
import subprocess
import sys
from tempfile import TemporaryDirectory
import wave


RATE = 44100
OUTPUT = Path(__file__).resolve().parents[3] / "the-getaway/public/audio/level0"
FFMPEG = "/opt/homebrew/bin/ffmpeg"


def silence(seconds):
    return array("f", [0.0]) * round(seconds * RATE)


class NoiseBand:
    """A band of noise between two one-pole lowpasses, with retained history."""

    def __init__(self, low_hz, high_hz):
        self.slow = self.fast = 0.0
        self.low = 1 - exp(-tau * low_hz / RATE)
        self.high = 1 - exp(-tau * high_hz / RATE)

    def sample(self, white):
        self.fast += self.high * (white - self.fast)
        self.slow += self.low * (self.fast - self.slow)
        return self.fast - self.slow


def envelope(t, attack, decay):
    if t < 0:
        return 0.0
    return (1 - exp(-t / attack)) * exp(-t / decay)


def periodic_bed(channels, seconds, *, diffuse=False):
    """Wrap the extra tail onto the head, retaining the original sample cadence."""
    length = round(seconds * RATE)
    overlap = len(channels[0]) - length
    for channel in channels:
        for i in range(overlap):
            head = 0.5 - 0.5 * cos(pi * i / (overlap - 1))
            tail = 1 - head
            if diffuse:  # Keep the power of decorrelated rain constant across the join.
                head, tail = sqrt(head), sqrt(tail)
            channel[i] = channel[length + i] * tail + channel[i] * head
        del channel[length:]
    return channels


def water_drop(channels, at, pan, amp, freq, decay, rng):
    # A small bubble rings up in pitch as the film of water closes over it.
    start = round(at * RATE)
    gains = (sqrt(1 - pan), sqrt(pan))
    spray = NoiseBand(620, 2700)
    count = min(len(channels[0]) - start, round(7 * decay * RATE))
    for i in range(count):
        t = i / RATE
        bubble = sin(tau * freq * (t + 6 * t * t))
        grain = spray.sample(rng.uniform(-1, 1))
        value = amp * envelope(t, 0.0014, decay) * (0.40 * bubble + 0.95 * grain)
        for channel, gain in zip(channels, gains):
            channel[start + i] += value * gain


def rain():
    rng = Random(4622)
    seconds = 14
    left, right = silence(seconds + 1), silence(seconds + 1)
    wash_l, wash_r = NoiseBand(250, 2050), NoiseBand(235, 2220)
    street, tires = NoiseBand(36, 230), NoiseBand(170, 820)
    for i in range(len(left)):
        t = i / RATE
        shared = rng.uniform(-1, 1)
        wind = 0.66 + 0.12 * sin(tau * t / 6.7) + 0.07 * cos(tau * t / 3.1)
        traffic = exp(-((t - 5.6) / 1.8) ** 2)
        distant = street.sample(shared) * 0.65 + 0.011 * sin(tau * 50 * t)
        swish = tires.sample(shared) * traffic * 0.63
        left[i] = distant + (0.78 - 0.035 * t) * swish + wind * wash_l.sample(
            0.56 * shared + 0.44 * rng.uniform(-1, 1))
        right[i] = distant + (0.25 + 0.035 * t) * swish + wind * wash_r.sample(
            0.56 * shared + 0.44 * rng.uniform(-1, 1))
    # Diffuse fine rain under sparser near-field drops, each with its own position.
    for density, gain, lifetime in ((57, 0.039, 0.0055), (6, 0.096, 0.012)):
        at = 0.0
        while True:
            at += rng.expovariate(density)
            if at >= len(left) / RATE:
                break
            water_drop((left, right), at, rng.random(), rng.uniform(0.4, 1) * gain,
                       rng.uniform(590, 1950), lifetime * rng.uniform(0.7, 1.2), rng)
    return periodic_bed([left, right], seconds, diffuse=True)


def rotors():
    rng = Random(2604)
    track = silence(4.3)
    air = NoiseBand(110, 720)
    # Four slightly different blade-pass rates beat against the same frame.
    blades = (66.0, 68.5, 69.25, 71.0)
    for i in range(len(track)):
        t = i / RATE
        frame = 0.0
        for rotor, hz in enumerate(blades):
            phase = tau * hz * t + rotor * 1.1 + 0.16 * sin(tau * 0.5 * t + rotor)
            frame += (sin(phase) + 0.32 * sin(phase * 2.0) + 0.14 * sin(phase * 3)) / 4
        servo = sin(tau * 734 * t + 1.2 * sin(tau * t)) + 0.27 * sin(tau * 1124 * t)
        wash = air.sample(rng.uniform(-1, 1)) * (0.60 + 0.25 * cos(tau * 68 * t))
        track[i] = 0.6 * frame + 0.036 * servo + wash
    return periodic_bed([track], 4.0)


def footstep(variant):
    rng = Random(931 + variant)
    seconds, heel, toe = ((0.18, 92, 0.062), (0.19, 79, 0.070), (0.175, 99, 0.055))[variant]
    track = silence(seconds)
    leather, splash = NoiseBand(130, 740), NoiseBand(680, 2900)
    for i in range(len(track)):
        t = i / RATE
        white = rng.uniform(-1, 1)
        heel_phase = tau * (heel * t + 1.1 * (1 - exp(-t / 0.021)))
        weight = 0.68 * sin(heel_phase) * envelope(t, 0.003, 0.028)
        sole = leather.sample(white) * (envelope(t, 0.002, 0.018)
                                        + 0.85 * envelope(t - toe, 0.005, 0.025))
        water = splash.sample(white) * envelope(t - 0.011, 0.006, 0.029)
        track[i] = weight + sole + 0.70 * water
    for _ in range(5):
        water_drop([track], rng.uniform(0.014, 0.084), 0, rng.uniform(0.07, 0.14),
                   rng.uniform(810, 1650), rng.uniform(0.003, 0.007), rng)
    return [track]


def latch(opening):
    rng = Random(783 if opening else 420)
    track = silence(0.45 if opening else 0.12)
    # Each strike has a contact transient, a fundamental and a short steel partial.
    strikes = ((0.001, 0.47, 1180, 0.008), (0.046, 0.9, 136, 0.045),
               (0.068, 0.56, 410, 0.025)) if opening else (
                   (0.001, 0.88, 1770, 0.009), (0.017, 0.64, 915, 0.016))
    contact, vent = NoiseBand(450, 4900), NoiseBand(390, 2350)
    for i in range(len(track)):
        t = i / RATE
        white = rng.uniform(-1, 1)
        clack = contact.sample(white)
        for start, amp, freq, decay in strikes:
            elapsed = t - start
            if elapsed < 0:
                continue
            phase = tau * freq * elapsed
            steel = sin(phase) + 0.33 * sin(2.73 * phase)
            track[i] += amp * (steel * envelope(elapsed, 0.0007, decay)
                               + 1.4 * clack * envelope(elapsed, 0.0005, 0.006))
        if opening:
            track[i] += 0.75 * vent.sample(white) * envelope(t - 0.076, 0.018, 0.100)
    return [track]


def umbrella_open():
    rng = Random(1345)
    track = silence(0.28)
    vinyl, canopy = NoiseBand(1350, 6600), NoiseBand(180, 1600)
    for i in range(len(track)):
        t = i / RATE
        white = rng.uniform(-1, 1)
        snap = vinyl.sample(white) * envelope(t - 0.045, 0.0007, 0.009)
        spring = sin(tau * 286 * t) * envelope(t - 0.045, 0.001, 0.016)
        whoosh = canopy.sample(white) * envelope(t, 0.03, 0.060)
        track[i] = snap + 0.14 * spring + 0.85 * whoosh
    return [track]


def token_clink():
    rng = Random(683)
    track = silence(0.32)
    contact = NoiseBand(650, 5400)
    for start, gain in ((0.004, 1.0), (0.117, 0.46)):
        for i in range(round(start * RATE), len(track)):
            t = i / RATE - start
            ring = (sin(tau * 1640 * t) + 0.39 * sin(tau * 3721 * t)
                    + 0.18 * sin(tau * 5340 * t))
            grit = contact.sample(rng.uniform(-1, 1))
            track[i] += gain * (ring * envelope(t, 0.0006, 0.028)
                                + grit * envelope(t, 0.0003, 0.006))
    return [track]


def paper_stamp():
    rng = Random(4126)
    track = silence(0.30)
    paper, rubber = NoiseBand(1900, 6200), NoiseBand(380, 2100)
    for i in range(len(track)):
        t = i / RATE
        rustle = paper.sample(rng.uniform(-1, 1))
        slap = rubber.sample(rng.uniform(-1, 1))
        impact = max(0, t - 0.008)
        # The desk resonance settles from 122 to 108 Hz under the rubber strike.
        phase = tau * (108 * impact + 14 * 0.018 * (1 - exp(-impact / 0.018)))
        wood = sin(phase) * envelope(impact, 0.0016, 0.036)
        track[i] = (0.36 * rustle * envelope(t, 0.0007, 0.012)
                    + 0.68 * wood + 1.35 * slap * envelope(impact, 0.0006, 0.018)
                    + 0.22 * (slap + rustle) * envelope(t - 0.115, 0.0015, 0.013))
    return [track]


def concrete_step(variant):
    rng = Random(4001 + variant)
    track = silence(0.20)
    grit = NoiseBand(900, 4100)
    for i in range(len(track)):
        t = i / RATE
        heel = sin(tau * (83 + 4 * variant) * t) * envelope(t, 0.002, 0.031)
        scrape = grit.sample(rng.uniform(-1, 1)) * envelope(t - 0.021, 0.003, 0.028)
        track[i] = heel + 0.55 * scrape
    return [track]


def steel_switch(door):
    track = silence(0.30 if door else 0.40)
    rng = Random(1708 if door else 1511)
    contact = NoiseBand(400, 3100)
    for i in range(len(track)):
        t = i / RATE
        grit = contact.sample(rng.uniform(-1, 1))
        first = envelope(t, 0.0009, 0.018) * (grit + 0.48 * sin(tau * 520 * t))
        tail = envelope(t - (0.058 if door else 0.098), 0.002, 0.045)
        track[i] = first + tail * (sin(tau * (84 if door else 126) * t) + 0.27 * grit)
    return [track]


def camera():
    track = silence(0.35)
    for start, hz, length in ((0.008, 783, 0.082), (0.12, 1110, 0.125)):
        for i in range(round(length * RATE)):
            t = i / RATE
            edge = min(1, t / 0.004, (length - t) / 0.016)
            phase = tau * hz * t + 0.23 * sin(tau * 163 * t)
            signal = edge * exp(-t / 0.15) * (sin(phase) + 0.1 * sin(2 * phase))
            track[round(start * RATE) + i] += signal
            track[round((start + 0.049) * RATE) + i] += 0.12 * signal
    return [track]


def chime():
    track = silence(1.2)
    # Original two strikes with inharmonic upper partials and short street reflections.
    partials = ((1.00, 1.00, 0.36), (2.72, 0.30, 0.17), (4.08, 0.12, 0.09))
    for start, hz, gain in ((0.003, 587.33, 0.80), (0.31, 440.0, 0.68)):
        for i in range(round(start * RATE), len(track)):
            t = i / RATE - start
            for ratio, amp, decay in partials:
                track[i] += gain * amp * sin(tau * hz * ratio * t) * envelope(t, 0.004, decay)
    delay = round(0.068 * RATE)
    for i in range(delay, len(track)):
        track[i] += 0.17 * track[i - delay]
    return [track]


def encode(folder, name, channels, peak, loop=False):
    count = len(channels[0])
    gain = peak / max(max(map(abs, channel)) for channel in channels)
    pcm = array("h")
    # One-shots finish at silence; loop endpoints retain the crossfaded waveform.
    release = min(round(0.045 * RATE), count // 6)
    for i in range(count):
        taper = 1 if loop else min(1, (count - 1 - i) / release)
        for channel in channels:
            pcm.append(round(32767 * gain * taper * channel[i]))
    if sys.byteorder != "little":
        pcm.byteswap()
    with wave.open(str(folder / "cue.wav"), "wb") as wav:
        wav.setparams((len(channels), 2, RATE, 0, "NONE", "not compressed"))
        wav.writeframes(pcm.tobytes())
    target = folder / (name + ".mp3")
    subprocess.run([FFMPEG, "-y", "-v", "error", "-i", str(folder / "cue.wav"),
                    "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", "3",
                    "-write_xing", "1", str(target)], check=True)
    target.replace(OUTPUT / target.name)


def stereo_strike(channels, at, pan, level, modes, attack=0.001):
    """Excite damped resonances at a point between the two microphones."""
    start = round(at * RATE)
    gains = (level * sqrt(1 - pan), level * sqrt(pan))
    count = min(len(channels[0]) - start, round(7 * max(decay for _, _, decay in modes) * RATE))
    for i in range(count):
        t = i / RATE
        ring = sum(weight * sin(tau * hz * t) * exp(-t / decay) for hz, weight, decay in modes)
        value = (1 - exp(-t / attack)) * ring
        channels[0][start + i] += value * gains[0]
        channels[1][start + i] += value * gains[1]


def cafe_ambience():
    rng = Random(1320)
    left, right = silence(12.8), silence(12.8)
    room, steam = NoiseBand(80, 600), NoiseBand(900, 2600)
    for i in range(len(left)):
        t = i / RATE
        air = room.sample(rng.uniform(-1, 1)) * 0.42
        hiss = steam.sample(rng.uniform(-1, 1)) * envelope(t - 7.3, 0.22, 0.65)
        left[i] = air + 0.12 * hiss
        right[i] = air * 0.83 + 0.24 * hiss

    # Short overlapping vowel-shaped harmonic clusters, with no words or recorded voices.
    for side, pitch, formant in ((0.24, 108, 510), (0.72, 153, 680), (0.50, 124, 420)):
        at = rng.uniform(0, 0.5)
        while at < 12.8:
            hz = pitch * rng.uniform(0.90, 1.10)
            weights = [0.09 / n + 0.32 * exp(-((n * hz - formant) / 160) ** 2)
                       + 0.08 * exp(-((n * hz - 1120) / 220) ** 2) for n in range(1, 10)]
            length = rng.uniform(0.17, 0.46)
            start = round(at * RATE)
            for i in range(min(round(length * RATE), len(left) - start)):
                t = i / RATE
                phase = tau * hz * t + 0.9 * sin(tau * 2.2 * t)
                voice = sum(w * sin(n * phase) for n, w in enumerate(weights, 1))
                value = 0.17 * sin(pi * t / length) ** 2 * voice
                left[start + i] += value * sqrt(1 - side)
                right[start + i] += value * sqrt(side)
            at += length + rng.uniform(0.10, 0.76)
    for at, level in ((2.18, 0.12), (2.31, 0.05), (5.92, 0.08), (10.4, 0.10)):
        stereo_strike((left, right), at, rng.uniform(0.2, 0.8), level,
                      ((1350, 1, 0.036), (2217, 0.28, 0.019)), 0.002)
    return periodic_bed([left, right], 12)


def cafe_shutter():
    rng = Random(2211)
    left, right = silence(2.3), silence(2.3)
    friction = NoiseBand(240, 1600)
    for i in range(round(1.74 * RATE)):
        t = i / RATE
        scrape = friction.sample(rng.uniform(-1, 1)) * sin(pi * t / 1.74) * 0.6
        left[i], right[i] = scrape * 0.8, scrape
    at = 0.012
    while at < 1.72:
        speed = sin(pi * at / 1.74)
        hz = rng.uniform(190, 245)
        stereo_strike((left, right), at, rng.uniform(0.3, 0.7), rng.uniform(0.15, 0.33),
                      ((hz, 0.82, 0.026), (hz * 2.7, 0.62, 0.012), (1460, 0.20, 0.009)))
        at += 1 / (9 + 19 * speed)
    for at, pan, level in ((1.76, 0.47, 1.0), (1.824, 0.77, 0.16), (1.88, 0.25, 0.06)):
        stereo_strike((left, right), at, pan, level,
                      ((66, 1, 0.082), (142, 0.56, 0.050), (384, 0.33, 0.030)))
    return [left, right]


def warehouse_chiller():
    rng = Random(50150)
    left, right = silence(8.5), silence(8.5)
    vents = NoiseBand(110, 710), NoiseBand(95, 690)
    for i in range(len(left)):
        t = i / RATE
        phase = tau * 50 * t + 0.055 * sin(tau * t / 2)
        motor = 0.43 * sin(phase) + 0.21 * sin(2 * phase) + 0.10 * sin(3 * phase)
        ballast = 0.044 * sin(tau * 100 * t + 0.62)
        fan = 0.75 + 0.13 * cos(tau * t / 4)
        left[i] = motor + ballast + fan * vents[0].sample(rng.uniform(-1, 1))
        right[i] = 0.90 * motor + 1.1 * ballast + fan * vents[1].sample(rng.uniform(-1, 1))
    return periodic_bed([left, right], 8)


def warehouse_power_up():
    rng = Random(2850)
    left, right = silence(1.9), silence(1.9)
    vent = NoiseBand(120, 830)
    for i in range(len(left)):
        t = i / RATE
        age = max(0, t - 0.18)
        # Integrate the motor's exponential approach from 28 to 50 Hz.
        phase = tau * (50 * age - 22 * 0.28 * (1 - exp(-age / 0.28)))
        motor = (sin(phase) + 0.34 * sin(2 * phase)) * envelope(age, 0.30, 2.1)
        fan = vent.sample(rng.uniform(-1, 1)) * envelope(age, 0.35, 1.8)
        tail = min(1, (1.9 - t) / 0.45)
        left[i], right[i] = (motor * 0.52 + fan) * tail, (motor * 0.58 + fan * 0.81) * tail
    for at, level in ((0.005, 0.90), (0.029, 0.42), (0.12, 0.21), (0.21, 0.13), (0.37, 0.09)):
        stereo_strike((left, right), at, 0.39, level, ((510, 1, 0.012), (1780, 0.48, 0.006)))
    return [left, right]


def rain_umbrella():
    rng = Random(10405)
    channels = [silence(10.6), silence(10.6)]
    for density, level in ((39, 0.16), (7, 0.38)):
        at = 0
        while at < 10.6:
            hz = rng.uniform(245, 565)
            size = rng.uniform(0.42, 1)
            stereo_strike(channels, at, rng.uniform(0.01, 0.99), level * size,
                          ((hz, 1, 0.009 * size), (hz * 1.59, 0.60, 0.006),
                           (hz * 3.64, 0.42, 0.003)), 0.00055)
            at += rng.expovariate(density)
    return periodic_bed(channels, 10, diffuse=True)


def train_distant():
    rng = Random(2330)
    left, right = silence(7.5), silence(7.5)
    wash = NoiseBand(90, 880)
    for i in range(len(left)):
        t = i / RATE
        travel = t / 7.5
        distance = sin(pi * travel) ** 2
        pan = 0.12 + 0.76 * travel
        # The traction pitch falls as the train passes the listener.
        phase = tau * (120 * t - 1.8 * t * t)
        rail = 0.20 * sin(phase) + 0.08 * sin(2 * phase) + 0.035 * sin(3 * phase)
        bed = distance * (rail + 1.3 * wash.sample(rng.uniform(-1, 1)))
        left[i], right[i] = bed * sqrt(1 - pan), bed * sqrt(pan)
    at = 0.2
    while at < 7.35:
        for offset, strength in ((0, 0.50), (0.097, 0.36)):
            t = at + offset
            stereo_strike((left, right), t, 0.12 + 0.76 * t / 7.5,
                          strength * sin(pi * t / 7.5) ** 2,
                          ((79, 1, 0.047), (207, 0.65, 0.022), (417, 0.19, 0.012)))
        at += 0.43 + 0.055 * at / 7.5
    return [left, right]


def paranoia_pulse():
    track = silence(3.6 + 0.45)
    for i in range(len(track)):
        beat = (i / RATE) % 0.9
        pressure = 0.1 * sin(tau * 40 * beat) * sin(pi * beat / 0.9) ** 2
        value = pressure
        for offset, amp in ((0.04, 1), (0.235, 0.58)):
            t = max(0, beat - offset)
            phase = tau * (48 * t + 14 * 0.045 * (1 - exp(-t / 0.045)))
            value += amp * envelope(t, 0.008, 0.062) * (sin(phase) + 0.22 * sin(2 * phase))
        track[i] = value
    return periodic_bed([track], 3.6)


def encode_c2(folder):
    for name, synth, peak, loop in (
        ("cafe-ambience", cafe_ambience, 0.28, True),
        ("cafe-shutter", cafe_shutter, 0.44, False),
        ("warehouse-chiller", warehouse_chiller, 0.26, True),
        ("warehouse-power-up", warehouse_power_up, 0.42, False),
        ("rain-umbrella", rain_umbrella, 0.30, True),
        ("train-distant", train_distant, 0.38, False),
        ("paranoia-pulse", paranoia_pulse, 0.42, True),
    ):
        channels = synth()
        if loop:
            # The crossfade wraps the sound itself. Give the MP3 filter bank a
            # 2 ms smooth edge at digital zero on either side of the gapless cut.
            edge = round(0.002 * RATE)
            for i in range(edge):
                weight = 0.5 - 0.5 * cos(pi * i / edge)
                for channel in channels:
                    channel[i] *= weight
                    channel[-1 - i] *= weight
        encode(folder, name, channels, peak, loop)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=OUTPUT) as tmp:
        folder = Path(tmp)
        if "--c2" in sys.argv:
            encode_c2(folder)
            return
        if "--stamp" in sys.argv or "--warehouse" not in sys.argv:
            encode(folder, "paper-stamp", paper_stamp(), 0.46)
        if "--stamp" in sys.argv:
            return
        for variant in range(3):
            encode(folder, f"footstep-dry-{variant + 1}", concrete_step(variant), 0.30)
        encode(folder, "breaker-clunk", steel_switch(False), 0.48)
        encode(folder, "door-transition", steel_switch(True), 0.38)
        if "--warehouse" in sys.argv:
            return
        encode(folder, "rain-street", rain(), 0.25, loop=True)
        encode(folder, "drone-hum", rotors(), 0.24, loop=True)
        for variant, peak in enumerate((0.31, 0.28, 0.30)):
            encode(folder, f"footstep-wet-{variant + 1}", footstep(variant), peak)
        encode(folder, "latch-tick", latch(False), 0.30)
        encode(folder, "latch-open", latch(True), 0.43)
        encode(folder, "alert-camera", camera(), 0.28)
        encode(folder, "stage-chime", chime(), 0.26)
        encode(folder, "umbrella-open", umbrella_open(), 0.36)
        encode(folder, "token-clink", token_clink(), 0.42)
        encode_c2(folder)


if __name__ == "__main__":
    main()
