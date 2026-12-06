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


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=OUTPUT) as tmp:
        folder = Path(tmp)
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


if __name__ == "__main__":
    main()
