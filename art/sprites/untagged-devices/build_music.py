"""Render the two original HIDZU score stems. Requires Python 3 and FFmpeg/libmp3lame."""

from array import array
from math import cos, exp, pi, sin, sqrt, tau
from pathlib import Path
from random import Random
import subprocess
import sys
from tempfile import TemporaryDirectory
import wave

from build_audio import FFMPEG, OUTPUT, RATE, periodic_bed, silence


# Fourteen bars at 70 BPM: two seven-bar phrases, each exactly 24 seconds.
BEAT = 60 / 70
BAR = 4 * BEAT
TABLE_SIZE = 8192
PAD_WAVE = tuple(
    sin(p) + .32 * sin(2 * p + .4) + .18 * sin(3 * p) + .09 * sin(4 * p + .7)
    + .055 * sin(5 * p) + .028 * sin(7 * p)
    for p in (tau * i / TABLE_SIZE for i in range(TABLE_SIZE))
)


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def stereo(seconds):
    return [silence(seconds), silence(seconds)]


def write_voice(bus, at, samples, pan):
    """Fold note releases and pickups through the downbeat before room processing."""
    left, right = bus
    pos = round(at * RATE) % len(left)
    gain_l, gain_r = sqrt((1 - pan) / 2), sqrt((1 + pan) / 2)
    for value in samples:
        left[pos] += value * gain_l
        right[pos] += value * gain_r
        pos += 1
        if pos == len(left):
            pos = 0


def arch(t, duration):
    """Raised-cosine rise from silence to sustain."""
    return .5 - .5 * cos(pi * min(1, max(0, t / duration)))


def pad_string(note, seconds, cents, phase, shade):
    # One mellow, band-limited oscillator per string. Staggered stereo
    # doubles beat against each other; a slow two-pole filter warms each voice.
    step = hz(note) * 2 ** (cents / 1200) * TABLE_SIZE / RATE
    pos = phase * TABLE_SIZE
    first = second = 0.0
    release = 1.65
    for i in range(round((seconds + release) * RATE)):
        t = i / RATE
        if i % 64 == 0:
            drift = 1 + .00055 * sin(tau * t / 3.7 + phase * tau)
            cutoff = shade + 260 * sin(tau * t / 7.6 + phase * tau)
            coeff = 1 - exp(-tau * cutoff / RATE)
        pos += step * drift
        if pos >= TABLE_SIZE:
            pos -= TABLE_SIZE
        # The table has only seven partials, so linear interpolation suffices.
        index = int(pos)
        val = PAD_WAVE[index] + (pos - index) * (PAD_WAVE[(index + 1) % TABLE_SIZE] - PAD_WAVE[index])
        first += coeff * (val - first)
        second += coeff * (first - second)
        env = arch(t, 1.25) * arch(seconds + release - t, release)
        yield .10 * env * second


def bass(note, seconds):
    freq = tau * hz(note)
    release = .78
    for i in range(round((seconds + release) * RATE)):
        t = i / RATE
        env = arch(t, .28) * arch(seconds + release - t, release)
        p = freq * t
        yield .37 * env * (sin(p) + .24 * sin(2 * p + .3) + .085 * sin(3 * p))


def felt_keys(note, hold, touch):
    # A tine and tonebar share a strike. The upper partials die before the body;
    # lifting the key damps the remaining fundamental into the room.
    freq = tau * hz(note)
    for i in range(round((hold + 1.25) * RATE)):
        t = i / RATE
        p = freq * t
        hammer = .63 * touch * exp(-t / .23)
        body = sin(p + hammer * sin(2 * p + .25)) + .21 * exp(-t / .9) * sin(2.002 * p)
        tine = .12 * touch * exp(-t / .36) * sin(3.98 * p + .7)
        env = (1 - exp(-t / .014)) * exp(-t / 2.8) * arch(hold + 1.25 - t, 1.25)
        yield .68 * touch * env * (body + tine)


def night():
    bus = stereo(48)
    rng = Random(411)
    # Dm9, Bbmaj9, Gm9, Asus4(b9). The return phrase inverts the pad
    # and withholds its highest voice until the answer from the keys.
    changes = [
        (0, 2, 38, (53, 57, 60, 64)), (2, 2, 34, (53, 57, 60, 62)),
        (4, 2, 31, (53, 57, 58, 62)), (6, 1, 33, (52, 55, 58, 62)),
        (7, 2, 38, (53, 57, 60, 64)), (9, 2, 34, (50, 53, 57, 60)),
        (11, 2, 31, (50, 53, 58, 69)), (13, 1, 33, (52, 55, 58, 62)),
    ]
    for bar, bars, root, chord in changes:
        write_voice(bus, bar * BAR, bass(root, bars * BAR), 0)
        for voice, note in enumerate(chord):
            spread = (-.28, .20, -.16, .24)[voice]
            for side in (-1, 1):
                start = bar * BAR - .35 + .065 * voice + rng.uniform(-.045, .045)
                voice_samples = pad_string(note, bars * BAR - .18, side * rng.uniform(2, 5),
                                           rng.random(), 950 + 70 * voice)
                write_voice(bus, start, voice_samples, spread + side * .44)

    # A three-note question, a lower reply, then a lifted answer in the second
    # phrase. Beat offsets include the laid-back attacks and the rests.
    keys = stereo(48)
    for beat, note, hold, touch in (
        (2.58, 69, 1.6, .73), (4.10, 65, 1.0, .56), (5.93, 64, 1.9, .57),
        (10.54, 60, 2.0, .60), (13.08, 62, 2.4, .69),
        (18.58, 65, 1.3, .66), (20.08, 62, 1.4, .53), (22.80, 57, 1.8, .56),
        (27.09, 64, .8, .38), (30.58, 69, 1.6, .68), (32.10, 72, 1.1, .58),
        (33.94, 76, 2.2, .54), (39.10, 74, 2.2, .58), (43.56, 69, 1.6, .57),
        (46.08, 65, 2.1, .66), (49.56, 62, 1.3, .58), (53.09, 64, 1.8, .53),
    ):
        write_voice(keys, beat * BEAT, felt_keys(note, hold * BEAT, touch), rng.uniform(-.28, .24))
    # Three staggered tape reflections. Each pass loses top end and swaps side.
    for channel in range(2):
        for delay, level, source in ((0, 1, channel), (.52, .23, 1 - channel),
                                     (.99, .12, channel), (1.51, .055, 1 - channel)):
            offset = round(delay * RATE)
            smooth = 0.0
            for i, val in enumerate(keys[source]):
                smooth += .24 * (val - smooth)
                bus[channel][(i + offset) % len(keys[source])] += level * (smooth if offset else val)
    return bus


def tension():
    bus = stereo(24.6)
    for i in range(len(bus[0])):
        t = i / RATE
        beat = (t % 24) / BEAT
        # The double bass bows a D/A pedal. A distant Eb leans against D
        # towards the turnaround, then recedes before the next phrase.
        sway = .5 - .5 * cos(tau * t / 24)
        friction = sin(pi * max(0, (beat - 19) / 9)) ** 2
        for channel, detune in enumerate((-.0008, .0008)):
            p = tau * t * hz(50)
            bow = sin(p + .13 * sin(tau * t / 6)) + .16 * sin(2 * p)
            fifth = sin(tau * t * hz(57) * (1 + detune))
            rub = sin(tau * t * hz(51) * (1 - detune))
            env = .32 + .68 * sway
            bus[channel][i] = .23 * env * (bow + .44 * fifth + .24 * friction * rub)
    bus = periodic_bed(bus, 24)
    # Heartbeat-like felt thumps in the same metre as the keys, with an
    # occasional quieter offbeat and room for footsteps between attacks.
    def thump(amp):
        smooth = 0.0
        for i in range(round(1.4 * RATE)):
            t = i / RATE
            phase = tau * (hz(45) * t + .42 * (1 - exp(-t / .12)))
            raw = sin(phase) + .27 * sin(2 * phase)
            smooth += .037 * (raw - smooth)
            yield amp * (1 - exp(-t / .09)) * exp(-t / .33) * arch(1.4 - t, .30) * smooth

    for beat in (0, 2.55, 4, 8, 10.55, 12, 16, 19, 20, 24, 26.55):
        write_voice(bus, (beat + .075) * BEAT, thump(.40 if beat % 4 == 0 else .23), 0)
    return bus


def room(bus, seconds):
    """Damped four-line feedback delay network, pre-rolled through the wrap."""
    lines = [silence(delay) for delay in (.0671, .0839, .1031, .1277)]
    cursors = [0] * 4
    damp = [0.0] * 4
    result = stereo(seconds + .5)
    count = len(bus[0])
    for i in range(-2 * RATE, len(result[0])):
        pos = i % count
        left, right = bus[0][pos], bus[1][pos]
        for k in range(4):
            damp[k] += .26 * (lines[k][cursors[k]] - damp[k])
        a, b, c, d = damp
        scatter = (a+b+c+d, a-b+c-d, a+b-c-d, a-b-c+d)
        for k, injection in enumerate((left, right, left, -right)):
            lines[k][cursors[k]] = injection + .36 * scatter[k]
            cursors[k] = (cursors[k] + 1) % len(lines[k])
        if i >= 0:
            result[0][i] = left + .095 * (a + b - d)
            result[1][i] = right + .095 * (a - c - d)
    return periodic_bed(result, seconds)


def encode(folder, name, bus, peak):
    # Keep the MP3 encoder's zero padding close to the surrounding waveform.
    # Both stems keep the same downbeat. A 1 ms cosine taper is short enough
    # to preserve the sustained energy either side of the room's crossfade.
    edge = round(.001 * RATE)
    for channel in bus:
        for i in range(edge):
            weight = arch(i, edge)
            channel[i] *= weight
            channel[-1 - i] *= weight
    means = [sum(channel) / len(channel) for channel in bus]
    highest = max(max(abs(max(ch) - mean), abs(min(ch) - mean)) for ch, mean in zip(bus, means))
    scale = 32767 * peak / highest
    pcm = array('h')
    for left, right in zip(*bus):
        pcm.extend((round((left - means[0]) * scale), round((right - means[1]) * scale)))
    if sys.byteorder != 'little':
        pcm.byteswap()
    wav = folder / 'score.wav'
    with wave.open(str(wav), 'wb') as out:
        out.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
        out.writeframes(pcm.tobytes())
    target = folder / (name + '.mp3')
    subprocess.run([FFMPEG, '-y', '-v', 'error', '-i', str(wav), '-map_metadata', '-1',
                    '-c:a', 'libmp3lame', '-b:a', '128k', '-write_xing', '1', str(target)], check=True)
    target.replace(OUTPUT / target.name)


if __name__ == '__main__':
    with TemporaryDirectory(dir=Path(__file__).resolve().parent) as tmp:
        for name, compose, duration, peak in (('music-night', night, 48, .51),
                                               ('music-tension', tension, 24, .30)):
            encode(Path(tmp), name, room(compose(), duration), peak)
