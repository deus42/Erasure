"""Synthesize the three Slice E2 (Evening 2) Audit Office stems for the Godot app.

Deterministic (fixed seeds), 44.1 kHz stereo MP3, peak-normalized under
-6 dBFS. Reuses the E1 stem encoder (`art/audio/build_e1_stems.py`) and the
Level 0 Foley primitives without running either script's main.

    python3 art/audio/build_e2_stems.py            # write godot-app/assets/audio/*.mp3
    python3 art/audio/build_e2_stems.py --check    # decode and report peaks only

Stems:
    audit_office_hum.mp3  loop      fluorescent ballast hum + air handling, rain muffled behind glass
    intercom_chime.mp3    one-shot  lobby intercom: short buzz, then a two-tone chime
    stamp_click.mp3       one-shot  heavy brass ink stamp: spring lift, clack, ring
"""

from math import cos, exp, pi, sin, tau
from pathlib import Path
from random import Random
import runpy
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
E1 = runpy.run_path(str(ROOT / "art/audio/build_e1_stems.py"))
FOLEY = E1["FOLEY"]
OUTPUT = E1["OUTPUT"]

RATE = E1["RATE"]
PEAK_CEILING_DBFS = E1["PEAK_CEILING_DBFS"]
silence = FOLEY["silence"]
NoiseBand = FOLEY["NoiseBand"]
envelope = FOLEY["envelope"]
periodic_bed = FOLEY["periodic_bed"]
stereo_strike = FOLEY["stereo_strike"]
encode = E1["encode"]
decoded_peak_dbfs = E1["decoded_peak_dbfs"]
smooth_loop_edges = E1["smooth_loop_edges"]


def audit_office_hum():
    """A small office at night: 100 Hz ballast buzz with its odd harmonics, a
    faint high whine, an air vent, and the street rain far away behind frosted
    glass (lowpassed, slow gusts)."""
    rng = Random(2115)
    seconds = 12
    left, right = silence(seconds + 1), silence(seconds + 1)
    vent_l, vent_r = NoiseBand(60, 420), NoiseBand(70, 400)
    rain_l, rain_r = NoiseBand(90, 520), NoiseBand(100, 480)
    for i in range(len(left)):
        t = i / RATE
        # Ballast: 100 Hz fundamental, odd harmonics, a slow beat between tubes.
        beat = 1 + 0.08 * sin(tau * t / 3.7)
        buzz = (0.20 * sin(tau * 100 * t) + 0.08 * sin(tau * 300 * t + 0.4)
                + 0.035 * sin(tau * 500 * t + 1.1) + 0.012 * sin(tau * 9700 * t)) * beat
        shared = rng.uniform(-1, 1)
        vent_level = 0.36 + 0.03 * sin(tau * t / 6.1)
        gust = 0.55 + 0.12 * sin(tau * t / 4.3) + 0.07 * cos(tau * t / 2.3)
        left[i] = (buzz * 0.92 + vent_level * vent_l.sample(0.6 * shared + 0.4 * rng.uniform(-1, 1))
                   + gust * rain_l.sample(0.7 * shared + 0.3 * rng.uniform(-1, 1)) * 0.8)
        right[i] = (buzz * 0.84 + vent_level * vent_r.sample(0.6 * shared + 0.4 * rng.uniform(-1, 1))
                    + gust * rain_r.sample(0.7 * shared + 0.3 * rng.uniform(-1, 1)) * 0.8)
    # A few soft drops on the far window, dulled by the glass.
    at = 0.0
    while True:
        at += rng.expovariate(1.4)
        if at >= len(left) / RATE - 0.3:
            break
        hz = rng.uniform(900, 1500)
        stereo_strike((left, right), at, rng.uniform(0.55, 0.9), 0.025,
                      ((hz, 1, 0.006), (hz * 1.5, 0.3, 0.003)), 0.0008)
    return periodic_bed([left, right], seconds, diffuse=True)


def _bell(channels, at, hz, level, pan, decay):
    """A small electronic chime: a sine with two soft inharmonic partials."""
    stereo_strike(channels, at, pan, level,
                  ((hz, 1.0, decay), (hz * 2.0, 0.22, decay * 0.45), (hz * 2.76, 0.08, decay * 0.25)), 0.002)


def intercom_chime():
    """Corridor intercom: a short buzzer through a small speaker, then a crisp
    two-tone chime (high, then a fourth lower) with a little lobby reflection."""
    rng = Random(2130)
    seconds = 2.4
    left, right = silence(seconds), silence(seconds)
    speaker = NoiseBand(380, 3200)
    buzz_end = 0.20
    for i in range(round(buzz_end * RATE)):
        t = i / RATE
        gate = min(1.0, t / 0.004) * min(1.0, (buzz_end - t) / 0.02)
        # 220 Hz square-ish buzz, band-limited through the speaker cone.
        square = sum(sin(tau * 220 * k * t) / k for k in (1, 3, 5, 7, 9))
        value = speaker.sample(square * 0.5 + rng.uniform(-0.15, 0.15)) * gate * 0.55
        left[i] += value
        right[i] += value * 0.92
    for delay, gain in ((0.0, 1.0), (0.043, 0.22), (0.091, 0.11)):
        _bell((left, right), 0.30 + delay, 1318.5, 0.42 * gain, 0.48 + delay, 0.42)
        _bell((left, right), 0.78 + delay, 987.8, 0.46 * gain, 0.52 - delay, 0.55)
    return [left, right]


def stamp_click():
    """Heavy brass ink stamp: the spring lifts with a dry tick, the die lands on
    the slip with a felt-damped thud and a short brass ring, the handle settles."""
    rng = Random(2355)
    seconds = 1.1
    left, right = silence(seconds), silence(seconds)
    # Spring lift: a dry tick and a short coil rattle.
    stereo_strike((left, right), 0.02, 0.46, 0.18, ((3600, 1, 0.003), (5200, 0.5, 0.002)), 0.0003)
    coil = NoiseBand(2200, 7000)
    for i in range(round(0.02 * RATE), round(0.07 * RATE)):
        t = i / RATE - 0.02
        value = coil.sample(rng.uniform(-1, 1)) * exp(-t / 0.012) * 0.10
        left[i] += value
        right[i] += value * 0.9
    # Impact at 0.16 s: low body thud + paper/felt noise burst.
    hit = 0.16
    felt = NoiseBand(70, 1400)
    for i in range(round(hit * RATE), len(left)):
        t = i / RATE - hit
        thud = (0.85 * sin(tau * 92 * t) + 0.35 * sin(tau * 61 * t)) * envelope(t, 0.0012, 0.055)
        burst = felt.sample(rng.uniform(-1, 1)) * envelope(t, 0.0006, 0.018) * 0.9
        left[i] += thud + burst
        right[i] += thud * 0.94 + burst * 0.88
    # Brass die and handle ringing briefly.
    stereo_strike((left, right), hit + 0.001, 0.5, 0.30,
                  ((1187, 1, 0.050), (2931, 0.55, 0.030), (4106, 0.30, 0.018), (612, 0.4, 0.07)), 0.0004)
    # The handle settles back on its spring.
    stereo_strike((left, right), hit + 0.24, 0.42, 0.06, ((2400, 1, 0.006), (3900, 0.4, 0.003)), 0.0004)
    return [left, right]


STEMS = (
    # name, synth, linear peak, loop
    ("audit_office_hum", audit_office_hum, 0.32, True),
    ("intercom_chime", intercom_chime, 0.40, False),
    ("stamp_click", stamp_click, 0.42, False),
)


def report():
    ok = True
    for name, *_ in STEMS:
        path = OUTPUT / f"{name}.mp3"
        if not path.exists():
            print(f"MISSING {path}")
            ok = False
            continue
        peak, rate = decoded_peak_dbfs(path)
        good = peak <= PEAK_CEILING_DBFS and rate == RATE
        ok = ok and good
        print(f"{'OK  ' if good else 'FAIL'} {name}.mp3  peak {peak:.2f} dBFS  {rate} Hz")
    return ok


def main():
    if "--check" not in sys.argv:
        OUTPUT.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            for name, synth, peak, loop in STEMS:
                channels = synth()
                if loop:
                    smooth_loop_edges(channels)
                encode(folder, name, channels, peak, loop)
    sys.exit(0 if report() else 1)


if __name__ == "__main__":
    main()
