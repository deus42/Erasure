# Slice C — Living District (`C1 → C2 → C3` → `demo-0.4`)

Status: Active — Wave C1 accepted by Deus & committed locally on `main`; Wave C2 in flight
Baseline: `demo-0.3` (`ebaf62bd` + review-host switch `29d1af7a`, local `main`, no push)
Spec: [docs/superpowers/specs/2026-12-08-slice-c-living-district-design.md](../superpowers/specs/2026-12-08-slice-c-living-district-design.md)

## Decisions

| Date | Decision | Source |
| --- | --- | --- |
| 2026-12-07 | Selected Direction B (**Depth of Night 1**: living café, walking pedestrians, full soundscape, systemic world reactions) across **3 playable waves** with gates on `https://redacted.exmachina/`. | Deus (Round 1) |
| 2026-12-08 | Locked **Living Street & Café**: two-state café terrace (seated guest, warm window, steam until `22:00` → physical shutters & lights off at `22:00`); 2–3 umbrella pedestrians on sidewalks & crosswalk dispersing `21:45–22:00`; silent behavioral witnesses (zero dialogue buttons, zero non-observation labels, registry tags in `O` only); physical walking departures for Ban (`21:30`), Naila & commuter (`22:00`) + subtle contact idle gestures. | Deus (Round 2) |
| 2026-12-08 | Locked **Full Soundscape**: 100% procedural synthesis (`Python + FFmpeg`, zero third-party licenses); noticeable cinematic Paranoia acoustics (muffled world + strong low pulse on `On the edge`); priority spatial & weather layers (warm café → shutter drop → silence, warehouse chiller → relay silence in blackout, rain on umbrella, awning muffling, `23:30` distant train); **3 volume sliders (`Master`, `Music`, `World & FX`)** in menu. | Deus (Round 3) |
| 2026-12-08 | Locked **Systemic Reactions & Wave Plan**: visual, audio, and pedestrian reactions without altering stealth timings; café terrace combines `Shift` cover + one-time in-world pause (`+5 min`, `−5` Paranoia before `22:00`, no modal dialogue); 3 sliders shown **only in pause menu (`Esc`)** keeping the opening `REDACTED` title screen clean; wave order `C1 → C2 → C3 → demo-0.4`. Approved launch in a fresh execution thread («запускай звісно в новому чаті»). | Deus (Round 4 & sign-off) |

## Checklist

- [x] **C1 — Living Street, Two-State Café, Walking Locals & Live Departures** *(accepted by Deus 2026-12-08; review: `output/review/2026-12-08-slice-c1/index.html`)*
  - [x] 2D art assets: seated café guest (`cafe-guest.png`, `168 px` seated, `8` frames), pixel-locked closed-shutter café overlay (`cafe-shutters-{1x,2x}.png` via `art/environment/build_cafe_shutters.mjs`), and 2 umbrella pedestrian sheets (`passerby-a.png`, `passerby-b.png`, `12` frames each, `0` magenta / `0` rim; `c1-art-check.png`).
  - [x] Physical safehouse entrance door (`safehouse-door-{1x,2x}.png` via `art/environment/build_safehouse_door.mjs`, pixel-locked `dx=0, dy=0`) replacing the unmarked pavement spot at `(358, 464)` left of the shifted vending machine `(428, 500)`, with permanent doorway sconce + cyan intercom LED (stays lit through curfew), clickable door hitbox, always-visible `"Сховок"` / `"Safehouse"` lintel sign, and `"E · Увійти у сховок"` / `"E · Enter safehouse"` doorstep prompt.
  - [x] Two-state café terrace (`20:30–22:00` warm window, pooled coffee steam, seated guest at `(592, 525)` → `21:50` standing umbrella walk departure, `22:00` physical shutters + pre-composited `cafe-awning`/`cafe-tree` occluder crossfade & full warm light drop).
  - [x] Café terrace `Shift` cover (verified before and after `22:00`, defeated by unobstructed close observer `< 4.5` units) + one-time in-world short pause (`+5 min`, `−5` Paranoia before `21:55`, zero modal, dry `[BIO]`/`[БІО]` phone bot logs, v3 autosave `Continue` compatible, stale paranoia-event feedback bug fixed in `level0RuntimeSlice.ts`).
  - [x] 3 umbrella pedestrians (`streetLife.ts`, 13,076 sampled route points inside `AUGUST_STREETS` & clear of footprints/apron/mouths) active `20:30–21:45`, smooth edge wind-down `21:45–22:00`, `0` at `>= 22:00`; zero talk hitboxes, zero non-observation street labels, muted Observation (`O`) registry tags (`Passerby · verified` / `Перехожий · верифіковано`, `Patron · verified` / `Відвідувач · верифіковано`).
  - [x] Physical walking departures for Ban (`21:30`), Naila & commuter (`22:00`), and café guest (`21:50`), deferred across active dialogue and first-consultation checkpoint write + subtle idle micro-gestures on contacts.
  - [x] Verification & Gate C1: `yarn lint` & `yarn build` green; `6/6` `playcheck.mjs` routes (`1920×1080 EN` public/service/public-wipe/public-trace + `1280×720 DPR 2 UK` public + `1180×760 UK` service; `0` console/page errors, `0.000 px` camera overrun, `0` HUD hex, `0` kanji, `0` native `title`, `0` WebGL remounts); matched `demo-0.3 → C1` pairs + door before/after; silent H.264 `playthrough-uk.mp4` (`1280×720`, `25 fps`, `yuv420p`, `0` audio streams, `112.6 s`, clean decode); `deus-ui-taste-review` (`9.7/10` SHIP); `grill-me-review` (`READY`); published live to `https://redacted.exmachina/review/2026-12-08-slice-c1/` and accepted by Deus.
- [ ] **C2 — Full Procedural Soundscape, Cinematic Paranoia & Pause Mixer** *(in flight)*
  - [ ] Procedural audio pack (`build_audio.py`): stereo café ambience, `22:00` metal shutter drop, warehouse chiller & power-up, rain-on-umbrella loop, distant `23:30` train pass, Paranoia low pulse.
  - [ ] 3-bus WebAudio mixer (`master`, `music`, `worldFx`) persisted in `localStorage` + clean `visibilitychange` & `Restart`/`Menu` disposal.
  - [ ] Spatial zones (`thresholdAmbience.ts`): café fade/shutter silence, warehouse chiller blackout silence, umbrella rain texture, awning/shelter muffling, `23:30` train pass.
  - [ ] Cinematic Paranoia acoustics (`Tense` / `On the edge` world low-pass + strong pulse, clean release after rest/grounding, legible stealth alerts).
  - [ ] Pause-only 3-slider audio controls in `Level0MainMenu.{tsx,css}` (zero sliders on opening `REDACTED` title screen, `0` hard-coded hex colors).
  - [ ] Verification & Gate C2 on `https://redacted.exmachina/`.
- [ ] **C3 — Systemic Quarter Reactions & `demo-0.4` Release Gate** *(after C2 accepted)*
  - [ ] Camera loop/wipe display light glitch + one-shot dry PA resync line + Case feed sync.
  - [ ] Warehouse breaker blackout dims exterior HIDZU receiving bay light + power-return flicker.
  - [ ] Alert / emergency-exit spill triggers pedestrian scatter to cover/exit + accelerated red gate beacon; traced Ban shifts gate beacon to manual-audit cadence.
  - [ ] `On the edge` (`70+`) triggers nearby pedestrian glance-backs (`prefers-reduced-motion` compliant).
  - [ ] Final 6-route + 5-ending verification, `deus-ui-taste-review` (`>= 9/10`), `grill-me-review`, fresh UK video, `docs/game.md` + `AGENTS.md` + Vault writeback, `demo-0.4` local tag after Deus sign-off (no push).

## Known Issues & Open Items

- None blocking after Wave C1 acceptance. Procedural audio layers and pause-menu sliders ship in Wave C2; systemic world reactions ship in Wave C3.

## Progress Log

### 2026-12-08

- Completed 4-round deep visual interview with Deus locking all 15 decisions for **Slice C — Living District (`C1 → C2 → C3` → `demo-0.4`)**.
- Created canonical spec (`docs/superpowers/specs/2026-12-08-slice-c-living-district-design.md`), milestone checklist (`docs/milestones/slice-c-living-district.md`), and Wave C1 execution brief (`output/handoff/2026-12-08-slice-c1-session-brief.md`); launched fresh execution thread for Wave C1.
- Completed Wave C1 implementation & verification (uncommitted, awaiting Deus acceptance): Antigravity generated pixel-locked café shutters (`cafe-shutters-{1x,2x}.png`), seated café guest (`cafe-guest.png`), and 2 umbrella pedestrian sheets (`passerby-a.png`, `passerby-b.png`); Claude Opus 5.5 authored 8 EN/UK strings in `dialogueCopy.ts`; Codex (`gpt-6.2-astra xhigh`) built pure `streetLife.ts`, terrace pause/cover, physical deferred departures, scene wiring, `6/6` `playcheck.mjs` passes (`0.000 px` overrun, `0` errors), matched before/after JPEGs, silent H.264 `playthrough-uk.mp4`, and `output/review/2026-12-08-slice-c1/index.html`; Antigravity fixed stale `feedbackParanoiaEventIds` on terrace actions in `level0RuntimeSlice.ts`, passed `deus-ui-taste-review` (`9.5/10`) and `grill-me-review` (`READY`), and published live to `https://redacted.exmachina/review/2026-12-08-slice-c1/`.
- Follow-up after Deus's live playtest (2026-12-08): replaced the unmarked pavement safehouse spot with a pixel-locked physical 2D Tokyo apartment entrance door (`safehouse-door-{1x,2x}.png`, `dx=0, dy=0`) left of the vending machine (`(358, 464)`, vending machine shifted cleanly to `(428, 500)`, `2.093` units apart), added always-on doorway light + threshold sheen + cyan intercom LED, clickable door hitbox, always-visible `"Сховок"` / `"Safehouse"` door lintel sign, and clear `"E · Увійти у сховок"` / `"E · Enter safehouse"` prompt; re-verified `yarn lint`, `yarn build`, `6/6` `playcheck.mjs` routes (`0.000 px` overrun, `0` errors), refreshed 8 screenshots + silent H.264 `playthrough-uk.mp4` (`112.6 s`), scored `9.7/10` (`deus-ui-taste-review`), and republished live to `https://redacted.exmachina/review/2026-12-08-slice-c1/`.
