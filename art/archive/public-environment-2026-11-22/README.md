# Archived environment renders

Moved on 2026-11-22 to exclude obsolete renders from the Demo 0.1 distribution. Vite copies the public directory into every build. The playable HIDZU scene loads its world and eight architecture layers from `the-getaway/public/environment/hidzu-wet/`.

| Directory here | Original path | Evidence |
| --- | --- | --- |
| `level0/` | `the-getaway/public/environment/level0/` | Earlier scene and art modules construct URLs here. New Game registers only `HidzuEpisodeScene`. Its start-position helper returns coordinates and loads no images. |
| `hidzu-episode/` | `the-getaway/public/environment/hidzu-episode/` | The episode event names and character texture keys still use this prefix. Their loaders resolve character assets under `/characters/`. |
| `hidzu-accepted/` | `the-getaway/public/environment/hidzu-accepted/` | The episode retains this version identifier. Its active manifest and plates resolve under `/environment/hidzu-wet/`. |

Each directory preserves its original structure. The legacy `get205ProductionRuntime.test.ts` checks the former public manifest and asset paths. Historical art tools also refer to the original locations, including the W1 builder's protected-file inventory. Use this archive when reproducing those workflows.

The [T5 handoff](../../../output/handoff/2026-11-22-claude-to-codex-T5.md) records the New Game requests, archive checksums and build measurements.
