# Untagged · Level 0 audio

The nine Foley cues and two music stems are original procedural audio for the HIDZU
evening. The generators use oscillators, filtered seeded noise, envelopes and
reflections. They use no recordings, sample libraries, third-party music or
external sound assets. There are no third-party audio asset licences or attribution
requirements for these cues.

| File | Duration | Source layers |
| --- | ---: | --- |
| `rain-street.mp3` | 14 s | Stereo rain on stone, close droplets, a distant passing vehicle and low street hum. |
| `drone-hum.mp3` | 4 s | Four detuned rotors, air wash and a quiet motor whine. Mono for spatial placement. |
| `footstep-wet-1.mp3` | 0.180 s | Muted heel, sole contact and shallow splash. |
| `footstep-wet-2.mp3` | 0.190 s | Lower heel, later toe contact and a separate splash pattern. |
| `footstep-wet-3.mp3` | 0.175 s | Lighter heel, quicker toe contact and a separate splash pattern. |
| `latch-tick.mp3` | 0.120 s | Two short steel tumbler impacts. |
| `latch-open.mp3` | 0.450 s | Release click, heavy clunk, rebound and vented air. |
| `alert-camera.mp3` | 0.350 s | Two rising electronic tones and a short reflection. |
| `stage-chime.mp3` | 1.200 s | Two bell strikes with decaying metal partials and a street reflection. |
| `music-night.mp3` | 48 s | Detuned, low-pass pad strings, soft bass and a sparse electric piano with stereo echoes over Dm9, B♭maj9, Gm9 and A7sus4(♭9). |
| `music-tension.mp3` | 24 s | Muted bass pulses under a bowed D/A pedal. E♭ swells against D near the turnaround. |

Rebuild from the repository root with Python 3 and Homebrew FFmpeg with libmp3lame.

```sh
python3 art/sprites/untagged-devices/build_audio.py
python3 art/sprites/untagged-devices/build_music.py
```

The generator writes 44.1 kHz PCM to temporary WAV files and encodes the MP3s
with gapless playback metadata. For rain and drone, loop the complete decoded
buffer. The one-second rain crossfade and 300 ms rotor crossfade are already
baked in. The seven Foley one-shots are mono with tapered releases.

Both music stems are 44.1 kHz stereo, encoded with libmp3lame at 128 kbps CBR.
The score runs at 70 BPM in 4/4. The two seven-bar phrases of the night theme
share a downbeat with the seven-bar tension stem. Note releases and stereo echoes
wrap into the next pass. A damped four-line feedback reverb runs across the join
with a 500 ms crossfade and a 1 ms edge taper before encoding. Loop the full
decoded buffers. The runtime keeps them on the same clock when tension enters
mid-phrase and ducks the score while a panel pauses movement.
