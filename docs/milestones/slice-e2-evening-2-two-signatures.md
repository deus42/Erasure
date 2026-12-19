# Slice E2 — Evening 2 (`Case 02: Two Signatures`) in Godot 4.7.2 Forward+

- **Status:** **ALL 7 TICKETS (`E2-1..E2-6` + Epic `GET-259`) `In Review` — Live Showcase Published (`https://erasure.exmachina/review/2026-12-19-slice-e2-evening2/`)** pending Deus live `./scripts/play-godot.sh` playtest (Slice E2 committed locally at `b54e268c` on top of `b7e25e0a`, no push).
- **Locked Spec (v2):** [2026-12-19-slice-e2-evening-2-two-signatures-godot4.md](../superpowers/specs/2026-12-19-slice-e2-evening-2-two-signatures-godot4.md)
- **Parent Epic (Linear):** [GET-259 — Slice E2: Evening 2 (Case 02: Two Signatures)](https://linear.app/the-getaway/issue/GET-259/slice-e2-epic-evening-2-case-02-two-signatures-4th-3d-interior) (`In Review`)
- **Baseline:** Local commit `b7e25e0a` (`Slice E1` — Full Evening 1 `Case 01: Lot 041`, kept `In Review` pending Deus live `./scripts/play-godot.sh`)
- **Execution Standard (Deus 2026-12-19):** `GPT-6.3 Astra @ persistent` for all 3D/Vulkan tickets; `Claude Opus 5.5 @ high` for simulation/UI/audio/wiring/critics/showcase; 1 fresh session per distinct task.

## Ordered Linear Ticket Queue (`GET-259`)

| Order | Local ID | Linear | Owner (Fresh Session) | Wave | Status |
| --- | --- | --- | --- | --- | --- |
| **1** | **`E2-1`** | [GET-260](https://linear.app/the-getaway/issue/GET-260/e2-1-campaignstore-multi-evening-state-evening2store-case-02) | Claude Opus 5.5 `high` | Wave 1 | **In Review** (`472/472` E2 + `399/399` E1 + `537/537` UI + `2,616/2,616` E0) |
| **2** | **`E2-2`** | [GET-261](https://linear.app/the-getaway/issue/GET-261/e2-2-auditor-glb-street-and-warehouse-night-2-evolution-two-signature) | GPT-6.3 Astra `persistent` | Wave 1 | **In Review** (`0/0/0/0` over 1.35M samples, `3,423/3,423` picks, Vulkan `60.80 / 63.85 / 117.29 FPS`, Sato 3D=Portrait 1:1) |
| **3** | **`E2-3`** | [GET-262](https://linear.app/the-getaway/issue/GET-262/e2-3-new-4th-3d-interior-hidzu-audit-office-9x7-m-sato-booth-intercom) | GPT-6.3 Astra `persistent` | Wave 2 | **In Review** (`8,799/8,799` checks, `0/0/0/0` nav, Vulkan `109.94 / 109.00 / 119.96 FPS`, 0 leaks) |
| **4** | **`E2-4`** | [GET-263](https://linear.app/the-getaway/issue/GET-263/e2-4-curiosity-map-phone-520-u-case-02-reconciliation-e1e2-switcher) | Claude Opus 5.5 `high` | Wave 2 | **In Review** (`778/778` -> `997/997` E2 UI/audio, Phone `<= 507 u` UK `720p`, 3 MP3 `<= -7.67 dBFS`) |
| **5** | **`E2-5a`** | [GET-264](https://linear.app/the-getaway/issue/GET-264/e2-5a-literary-enuk-copy-pass-via-isolated-5-stage-pipe-write-all) | Isolated 5-stage `pipe-write` | Wave 2 | **In Review** (`SHIP_BILINGUAL`, `303/303` EN+UK, `0` overflows/calques) |
| **6** | **`E2-5b`** | [GET-265](https://linear.app/the-getaway/issue/GET-265/e2-5b-4-room-scenerouter-campaignstore-wiring-final-copy-apply-and-3x) | Claude Opus 5.5 `high` | Wave 3 | **In Review** (`6,224/6,224` -> `7,035/7,035` across 8 suites, 3× 4-room round trips `0` leaks/orphans, `1` listener) |
| **7** | **`E2-6`** | [GET-266](https://linear.app/the-getaway/issue/GET-266/e2-6-safe-vulkan-master-qa-4-rooms-5-e2-endings-90s-video-4-critics) | Astra `persistent` + 4 Critics + Neon + Opus | Wave 4 | **In Review** (`4/4` Critics `PASS`, `CLEAN`, `9.6/10 SHIP`, `READY`, live showcase `33/33 HTTP 200` + `206`) |

## Session Checkpoint Log

### 2026-12-19 — Erasure

- Godot uses `Erasure` for the application name and user directory. The Evening 1 slot remains `user://save_evening1.json`.

- E2 is committed locally at `b54e268c`. After the rename, `scripts/play-godot.sh --check` passed, `check_evening2_logic.gd` passed 472/472 headlessly, and the E2 showcase and web demo both returned HTTP/2 200.
- E1 and E2 remain in review for the owner playtest. Non-linear time and the paranoia pulse are planned for E3 (`GET-267`).

### 2026-12-19 — Slice E2 Complete (`In Review`) & Live Showcase Published
- **Safe Vulkan Master QA (`E2-6 Part 1`, `Astra persistent`):** Native 2560×1440 Forward+ (VSync ON, live HUD): Street `62.40–62.44 FPS`, Warehouse `118.82–119.96 FPS`, HIDZU Audit Office `109.39–109.54 FPS`, Safehouse `119.96–120.07 FPS`; 14 live stills + bonus `21:15` warning still + 90 s H.264/AAC 1080p/720p gameplay film (`-20.9 LUFS`, `-2.8 dBTP`); `41,544` + `790` (`42,334` total) monitored PID samples with `0` windows/activations/errors/warnings/leaks/fence timeouts.
- **4 AI Gamer Critics + Single P1 Polish Pass (`Opus 5.5 high`):** Critics 1–3 (`City Layout`, `Cast & Motion`, `Audio`) passed on Round 1; Critic 4 (`Gameplay & HUD`) flagged 2 P1s (UK Phone `531 u` > `520 u` + clipped 66 px timetable caption; toast carryover across evening switches) + 4 P2s. All 6 closed in 1 polish pass (`Phone <= 507 u` across all 8 states, full-width caption `0` clips across 6 windows UK/EN/3 viewports, `clear_toasts()`, `Stop Crate 09 by midnight`, post-ending `Stay` status, `21:30` gate-shift pill, `Exit` door verb), re-verified via **`7,035/7,035`** headless checks across 8 suites + `1,124/1,124` master rehearsal + `101/101` live Vulkan Phone still `04`, and Critic 4 Round 2 returned **`PASS`** (`4/4 PASS`).
- **Director & Static Gates:** `deus-anti-ai-code-slop` = **`CLEAN`** (`30` files / `+9,100` src LOC); Neon **`deus-ui-taste-review` = `9.6/10 SHIP`** & **`grill-me-review` = `READY`** (`output/e2-6/neon-taste-and-grill.md`); `./scripts/play-godot.sh --check` = `OK`.
- **Live Showcase (`Opus 5.5 high`):** Published at `https://erasure.exmachina/review/2026-12-19-slice-e2-evening2/` (`33/33` files `HTTP/2 200` + matching `Content-Length`, both MP4s `HTTP/2 206` byte-range seek verified; `the-getaway/`, `/`, `/version.json`, and prior 32 pages untouched).
- **Pending Owner Acceptance:** Live `./scripts/play-godot.sh` playtest by Deus before any local commit, tag, push, or Linear `Done`.

### 2026-12-19 — E2-5b Complete (`6,224/6,224` Across 7 Suites) & Wave 4 (`E2-6`) Launched
- **`E2-5b` (`GET-265`, `In Review`):** Applied all 303 approved `SHIP_BILINGUAL` strings from `output/e2-5a/copy_final.json` (+ `campaign.pause.evening1/2` & `e2.toast.case_ready`, aligned to house `·` style with no period), wired 4-room `SceneRouter` + `CampaignStore` (`E1 <-> E2` switching, `last_evening` relaunch, isolated saves, `audit_intercom_tripped` reset on exit) and Safehouse Case 02 LED. Headless proof: `6,224/6,224` across 7 suites (`827/827` new `check_evening2_e2e.gd`, 3× 4-room round trips steady at `5,740` objects / `1,354` nodes / `1,331` resources / `0` orphans / `1` listener, all 5 E2 endings, `clean/logged/traced` carryover; `0` errors/warnings/leaks).
- **`E2-6` (`GET-266`, `In Progress`):** Starting `deus-anti-ai-code-slop` + Safe Vulkan Master QA (`Astra persistent`), followed by 4 AI Gamer critics, Neon `deus-ui-taste-review >= 9/10`, `grill-me-review`, and live showcase publish.

### 2026-12-19 — E2-3 Complete (`8,799/8,799`, Vulkan `109.94/109.00/119.96 FPS`) & Wave 3 (`E2-5b`) Launched
- **`E2-3` (`GET-262`, `In Review`):** Built new 4th 3D interior `audit_office_main.tscn` (`9×7 m`) + `audit_office_main.gd` + `audit_slate.gdshader`. Verified `8,799/8,799` checks (`0/0/0/0` nav across 58,425 samples, `2,857` picks, `0.001049 mm` max sole grounding, `0` orphans/leaks) and native 1440p Vulkan Forward+ `109.94 / 109.00 / 119.96 FPS` (`0` windows/activations/errors/leaks/fence timeouts). Neon visually inspected all 3 stills (normal desk under green banker's lamp, distracted intercom relocation, shuttered after-hours with glowing `EXIT` door).
- **`E2-5b` (`GET-265`, `In Progress`):** Launched fresh `Claude Opus 5.5 high` session to apply `output/e2-5a/copy_final.json`, wire 4-room `SceneRouter` + `CampaignStore` + `safehouse_main.gd` Case 02 LED, and verify 3× full 4-room round trips + all 5 E2 endings + E1↔E2 carryover.

### 2026-12-19 — E2-2 Complete (`In Review`, Vulkan `60.80/63.85/117.29 FPS`) & E2-3 Launched (`Astra persistent`)
- **`E2-2` (`GET-261`, `In Review`):** Built `auditor.glb` (`0.000618 mm` imported grounding, 4 loops, 0 import warnings) + Street & Warehouse Night 2 evolution (`door_audit_office`, Sato terrace, Ban `clean/logged/traced` + `npc_relief_courier`, Two-Signature Audit signage, `COLD IRON / 09` dual-sealed crate, `AUDIT HOLD · 2 SIG` cooler banner). Headless: `0/0/0/0` across `1,357,206` movement samples, `3,423/3,423` picks, E1 `593/593` green. Vulkan 1440p VSync ON: `60.80 / 63.85 / 117.29 FPS` (`0` windows/errors/leaks/fence timeouts). Neon visually inspected all 3 stills and confirmed 1:1 3D↔portrait match for Kenji Sato (charcoal suit, steel-blue collar, dark tie, wire-rim glasses).
- **`E2-3` (`GET-262`, `In Progress`):** Launched fresh `GPT-6.3 Astra @ persistent` session to build the new 4th 3D interior (`HIDZU Audit Office`, `9×7 m`).

### 2026-12-19 — E2-5a Complete (`SHIP_BILINGUAL`, 5-Stage Isolated `pipe-write`)
- **`E2-5a` (`GET-264`, `In Review`):** Completed all 5 isolated zero-history stages (`Astra 6.3 xhigh` → `Opus 5.5 xhigh` → `Neon 4 xhigh` `SHIP_EN` → `Fable 5.2 xhigh` → `Opus 5.5 xhigh` `SHIP_BILINGUAL`) over all `303` Evening 2 entries. Final bilingual copy at `output/e2-5a/copy_final.json` (`0` overflows, `0` CJK/raw Paranoia numbers/forbidden names, female `Охоронниця`, `AUD-07` batch-only canon, repo-consistent UK terminology `Ящик 09`/`Офіс аудиту`/`графа 1-2`/`книга аудиту`). Awaiting `E2-2` (`Astra persistent`) to unlock `E2-3` (4th interior Audit Office) and then `E2-5b` (copy apply + 4-room `SceneRouter`).

### 2026-12-19 — E2-4 Complete (`778/778`, Phone `468.0 u` UK) & E2-5a Stage 2/5 Running
- **`E2-4` (`GET-263`, `In Review`):** Built Curiosity Map inside Phone (`468.0 u` UK / `447.0 u` EN at `1280×720`, well under `520 u` budget, vector tick glyph, zero scroll/clip/overlap), Case 02 Reconciliation UI with optional `AUD-07` pair, all 5 Evening 2 endings + E1 `Continue to Evening 2` CTA (centered `<= 0.5 px`), Pause E1/E2 switcher, 9 E2 world action cost/warning tags, `contact_auditor.png` (`256×256`), and 3 procedural 44.1 kHz MP3 stems (`audit_office_hum` `-9.95 dBFS`, `intercom_chime` `-7.95 dBFS`, `stamp_click` `-7.67 dBFS`). Headless proof: `778/778` new + all 4 prior suites green (`0` errors/warnings/leaks).
- **`E2-5a` (`GET-264`):** Stage 1/5 EN Writer (`Astra 6.3 xhigh`) completed `303/303` keys cleanly; Stage 2/5 EN Editor (`Opus 5.5 xhigh`) in progress.

### 2026-12-19 — E2-1 Complete (`472/472`), Auditor Portrait Staged & Wave 2 (`E2-4` + `E2-5a`) Launched
- **`E2-1` (`GET-260`, `In Review`):** Built `CampaignStore`, multi-evening `EveningState`, `Evening2Store`, Case 02 `ReconciliationStore`, isolated per-evening `SaveStore`, and `output/e2-1/copy_manifest.json` (`303` keys). Headless proof: `472/472` E2 logic (all 5 E2 endings from New Game, Ban `clean/logged/traced` carryover, `Cold Iron` 0/10 min cost, isolated E1/E2 saves, `23:30` indoor exit, Curiosity Map, 0 kanji/numbers/leaks) + `399/399` E1 logic + `537/537` E1 UI/audio + `2,616/2,616` E0 checks (`0` errors/warnings).
- **Auditor Portrait:** Sumi-Ink Noir portrait of Duty Auditor Kenji Sato verified 1:1 against `contact_lira.png` and staged at `output/e2-4/portraits/auditor_raw.jpg`.
- **Wave 2 Launched:** Disjoint fresh sessions started for `E2-4` (HUD/Curiosity Map/Case 02 UI/Endings/Portrait/3 Audio Stems, `Opus 5.5 high`) and `E2-5a` Stage 1/5 (EN Writer, `Astra 6.3 xhigh`) while `E2-2` (`Astra 6.3 persistent`) finishes 3D Street & Warehouse Night 2 evolution.

### 2026-12-19 — Slice E1 Committed (`b7e25e0a`), Slice E2 Spec v2 Locked & Wave 1 Launched
- Committed Slice E1 locally at `b7e25e0a` (77 files, 1.53 MB, human-only history, no push, `the-getaway/` untouched).
- Conducted visual A/B interview for Evening 2 (`Two Signatures`), passed 3-family cross-model review (`GPT-6.3 Astra persistent` + `Claude Opus 5.5 xhigh`), closed all P0/P1s in Spec v2, froze additive Evening 2 constants in `godot-app/scripts/evening_contracts.gd`, created Linear Epic `GET-259` + `GET-260..GET-266`, and launched Wave 1 (`E2-1`, `E2-2`, and Auditor portrait) in parallel fresh sessions.
