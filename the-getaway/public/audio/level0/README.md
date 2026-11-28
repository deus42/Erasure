# Untagged · Level 0 audio

These nine cues are original procedural sounds for the HIDZU evening. The generator
constructs every waveform from oscillators, filtered seeded noise, envelopes and
short reflections. It uses no recordings, sample libraries, third-party music or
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

Rebuild from the repository root with Python 3 and Homebrew FFmpeg with libmp3lame.

```sh
python3 art/sprites/untagged-devices/build_audio.py
```

The generator writes 44.1 kHz PCM to temporary WAV files and encodes the MP3s
with gapless playback metadata. For rain and drone, loop the complete decoded
buffer. The one-second rain crossfade and 300 ms rotor crossfade are already
baked in. Every other cue is a mono one-shot with a tapered release.
