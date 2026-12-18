"""Synthesize the five Slice E1 (Evening 1) stems for the Godot app.

Deterministic (fixed seeds), 44.1 kHz stereo MP3, peak-normalized well under
-6 dBFS so the MP3 encoder's overshoot can never clip. Reuses the Level 0
Foley primitives (`art/sprites/untagged-devices/build_audio.py`) without
running that script's main or touching the legacy web output folder.

    python3 art/audio/build_e1_stems.py            # write godot-app/assets/audio/*.mp3
    python3 art/audio/build_e1_stems.py --check    # decode and report peaks only

Stems:
    warehouse_chiller.mp3  loop    Lot 041 cooler compressor + fluorescent ballast
    safehouse_rain.mp3     loop    rain heard through the upstairs window glass
    shutter_close.mp3      one-shot  Kissa 08 corrugated shutter drop at 22:00
    breaker_trip.mp3       one-shot  breaker clunk + compressor winding down
    paranoia_pulse.mp3     loop    low heartbeat pressure for On the edge
"""

from array import array
from math import cos, exp, pi, sin, sqrt, tau
from pathlib import Path
from random import Random
import re
import runpy
import subprocess
import sys
from tempfile import TemporaryDirectory
import wave

ROOT = Path(__file__).resolve().parents[2]
FOLEY = runpy.run_path(str(ROOT / "art/sprites/untagged-devices/build_audio.py"))
OUTPUT = ROOT / "godot-app/assets/audio"
FFMPEG = "/opt/homebrew/bin/ffmpeg"

RATE = FOLEY["RATE"]
silence = FOLEY["silence"]
NoiseBand = FOLEY["NoiseBand"]
envelope = FOLEY["envelope"]
periodic_bed = FOLEY["periodic_bed"]
stereo_strike = FOLEY["stereo_strike"]

# Linear sample peak before encoding. 0.40 = -7.96 dBFS; MP3 overshoot stays
# far below the -6 dBFS ceiling the check enforces.
PEAK_CEILING_DBFS = -6.0
assert RATE == 44100


def safehouse_rain():
    """Street rain through glass: the wash lowpassed and narrow, a few close
    drops ticking on the pane, no traffic swish."""
    rng = Random(2206)
    seconds = 12
    left, right = silence(seconds + 1), silence(seconds + 1)
    wash_l, wash_r = NoiseBand(140, 900), NoiseBand(150, 860)
    room = NoiseBand(40, 180)
    for i in range(len(left)):
        t = i / RATE
        shared = rng.uniform(-1, 1)
        gust = 0.72 + 0.10 * sin(tau * t / 5.3) + 0.06 * cos(tau * t / 2.9)
        body = room.sample(shared) * 0.55
        left[i] = body + gust * wash_l.sample(0.7 * shared + 0.3 * rng.uniform(-1, 1))
        right[i] = body + gust * wash_r.sample(0.7 * shared + 0.3 * rng.uniform(-1, 1))
    # Drops striking the window: short glassy taps, sparse and soft.
    at = 0.0
    while True:
        at += rng.expovariate(3.2)
        if at >= len(left) / RATE - 0.2:
            break
        hz = rng.uniform(1900, 3400)
        size = rng.uniform(0.35, 1.0)
        stereo_strike((left, right), at, rng.uniform(0.25, 0.75), 0.05 * size,
                      ((hz, 1, 0.0035 * size), (hz * 1.47, 0.4, 0.002)), 0.0004)
    return periodic_bed([left, right], seconds, diffuse=True)


def shutter_close():
    """Corrugated metal shutter: the Foley scrape-and-slam, widened slightly."""
    return FOLEY["cafe_shutter"]()


def breaker_trip():
    """Breaker handle clunk, then the cooler compressor spinning down to silence."""
    rng = Random(2131)
    seconds = 2.6
    left, right = silence(seconds), silence(seconds)
    clunk = FOLEY["steel_switch"](False)[0]
    for i, value in enumerate(clunk):
        left[i] += value * 0.92
        right[i] += value * 0.78
    vent = NoiseBand(110, 700)
    start = 0.06
    for i in range(round(start * RATE), len(left)):
        t = i / RATE - start
        # The 50 Hz motor decays exponentially towards 12 Hz while losing level.
        hz_phase = tau * (12 * t + 38 * 0.55 * (1 - exp(-t / 0.55)))
        level = exp(-t / 0.62)
        motor = (0.46 * sin(hz_phase) + 0.18 * sin(2 * hz_phase)) * level
        fan = vent.sample(rng.uniform(-1, 1)) * exp(-t / 0.4) * 0.6
        tail = min(1.0, (seconds - start - t) / 0.4)
        left[i] += (motor + fan) * tail
        right[i] += (motor * 0.9 + fan * 0.85) * tail
    # Fluorescent tubes tick off one by one.
    for at, pan, level in ((0.11, 0.30, 0.22), (0.19, 0.68, 0.16), (0.31, 0.45, 0.11)):
        stereo_strike((left, right), at, pan, level, ((1240, 1, 0.006), (3100, 0.45, 0.003)))
    return [left, right]


def warehouse_chiller():
    return FOLEY["warehouse_chiller"]()


def paranoia_pulse():
    mono = FOLEY["paranoia_pulse"]()[0]
    right = array("f", mono)
    return [mono, right]


STEMS = (
    # name, synth, linear peak, loop
    ("warehouse_chiller", warehouse_chiller, 0.36, True),
    ("safehouse_rain", safehouse_rain, 0.34, True),
    ("shutter_close", shutter_close, 0.40, False),
    ("breaker_trip", breaker_trip, 0.40, False),
    ("paranoia_pulse", paranoia_pulse, 0.38, True),
)


def smooth_loop_edges(channels):
    edge = round(0.002 * RATE)
    for i in range(edge):
        weight = 0.5 - 0.5 * cos(pi * i / edge)
        for channel in channels:
            channel[i] *= weight
            channel[-1 - i] *= weight


def encode(folder, name, channels, peak, loop):
    count = len(channels[0])
    gain = peak / max(max(map(abs, channel)) for channel in channels)
    pcm = array("h")
    release = min(round(0.045 * RATE), count // 6)
    for i in range(count):
        taper = 1 if loop else min(1, (count - 1 - i) / release)
        for channel in channels:
            pcm.append(round(32767 * gain * taper * channel[i]))
    if sys.byteorder != "little":
        pcm.byteswap()
    wav_path = folder / f"{name}.wav"
    with wave.open(str(wav_path), "wb") as wav:
        wav.setparams((len(channels), 2, RATE, 0, "NONE", "not compressed"))
        wav.writeframes(pcm.tobytes())
    target = OUTPUT / f"{name}.mp3"
    subprocess.run([FFMPEG, "-y", "-v", "error", "-i", str(wav_path),
                    "-map_metadata", "-1", "-ar", str(RATE), "-c:a", "libmp3lame", "-q:a", "3",
                    "-write_xing", "1", str(target)], check=True)
    return target


def decoded_peak_dbfs(path):
    """Sample peak of the decoded MP3, as ffmpeg's astats reports it."""
    out = subprocess.run([FFMPEG, "-v", "info", "-i", str(path), "-af", "astats=measure_perchannel=none",
                          "-f", "null", "-"], capture_output=True, text=True, check=True).stderr
    match = re.search(r"Overall\.Peak level dB:\s*(-?[\d.]+|-inf)", out) or re.search(r"Peak level dB:\s*(-?[\d.]+|-inf)", out)
    rate = re.search(r"Audio: mp3.*?, (\d+) Hz", out)
    peak = float(match.group(1)) if match and match.group(1) != "-inf" else float("-inf")
    return peak, int(rate.group(1)) if rate else 0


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
