# Slice E1 — Full Evening 1 (`Case 01: Lot 041`) in Godot 4.7.2 Forward+

- **Status:** **ALL 8 Slice E1 Tickets (`E1-1` → `E1-6`) Completed & `In Review` — Full Playable Evening 1 Ready for Deus Live Playtest (`./scripts/play-godot.sh`) & Local Commit Approval.**
- **Locked Spec (v2.1):** [2026-12-18-slice-e1-full-evening-1-godot4.md](../superpowers/specs/2026-12-18-slice-e1-full-evening-1-godot4.md)
- **Parent Epic (Linear):** [GET-250 — Slice E1: Full Evening 1 (Case 01: Lot 041)](https://linear.app/the-getaway/issue/GET-250/slice-e1-epic-full-evening-1-case-01-lot-041-godot-472-pure-3d)
- **Baseline:** Local commit `3793e890` (`Slice E0` + Beauty Wave `E0-6..E0-9`, kept `In Review` pending Deus live `./scripts/play-godot.sh`)
- **Live Release Showcase:** [https://redacted.exmachina/review/2026-12-18-slice-e1-evening1/](https://redacted.exmachina/review/2026-12-18-slice-e1-evening1/)

## Ordered Linear Ticket Queue (`GET-250`)

| Order | Local ID | Linear | Owner (Fresh Chat) | Wave | Status |
| --- | --- | --- | --- | --- | --- |
| **1** | **`E1-1`** | [GET-251](https://linear.app/the-getaway/issue/GET-251/e1-1-evening-1-core-simulation-action-clock-paranoia-reconciliation) | Claude Opus 5.5 `high` | Wave 1 | **In Review** (`399/399` logic, `copy_manifest.json`) |
| **2** | **`E1-2`** | [GET-252](https://linear.app/the-getaway/issue/GET-252/e1-2-3d-street-expansion-naila-guard-hatch-safehouse-door-2200) | GPT-6.3 Astra `xhigh` | Wave 1 | **In Review** (`213/213`, `0/0/0/0`, `SceneRouter`, `naila`/`guard` GLBs, `22:00` shutters) |
| **3** | **`E1-3a`** | [GET-253](https://linear.app/the-getaway/issue/GET-253/e1-3a-3d-hidzu-warehouse-interior-navmesh-storekeeper-lot-041-cooler) | GPT-6.3 Astra `xhigh` | Wave 2 | **In Review** (`120.1 FPS` 1440p, `27,788` `0/0/0/0`, `storekeeper.glb`, blackout) |
| **4** | **`E1-4`** | [GET-254](https://linear.app/the-getaway/issue/GET-254/e1-4-evening-1-hud-paranoia-dock-pill-reconciliation-terminal-5) | Claude Opus 5.5 `high` | Wave 2 | **In Review** (`537/537` UI/audio, Paranoia pill, Option B Reconciliation, 5 Endings, 5 stems) |
| **5** | **`E1-5a`** | [GET-255](https://linear.app/the-getaway/issue/GET-255/e1-5a-literary-enuk-copy-pass-via-isolated-pipe-write-all-evening-1) | Isolated 5-stage `pipe-write` | Wave 2 | **In Review** (`SHIP_BILINGUAL`: `Astra→Opus→Neon` EN + `Fable→Opus` UK, `395+3` keys) |
| **6** | **`E1-3b`** | [GET-256](https://linear.app/the-getaway/issue/GET-256/e1-3b-3d-upstairs-safehouse-interior-warm-tungsten-sanctuary-rain) | GPT-6.3 Astra `xhigh` | Wave 3 | **In Review** (`120.0 FPS` 1440p, `12,989` `0/0/0/0`, warm tungsten + `rain_glass.gdshader`) |
| **7** | **`E1-5b`** | [GET-257](https://linear.app/the-getaway/issue/GET-257/e1-5b-end-to-end-3-scene-integration-wiring-final-copy-apply-and-3x) | Claude Opus 5.5 `high` | Wave 3 | **In Review** (`593/593` E2E router, `3×` full 3-room leak check `0` orphans/leaks, `4,145/4,145` total) |
| **8** | **`E1-6`** | [GET-258](https://linear.app/the-getaway/issue/GET-258/e1-6-safe-vulkan-master-qa-5-endings-90s-video-4-ai-critics-taste-910) | Astra + 4 Critics + Neon + Opus | Wave 4 | **In Review** (`4/4` critics `PASS`, `9.7/10 SHIP`, `CLEAN`, `63.9/120.1/120.0 FPS`, 90 s video) |

## Session Checkpoint Log

### 2026-12-18 — Spec v2.1 Locked After 2-Round 3-Family Review, Canon Updated & Full Slice E1 Delivered (`In Review`)
- **Spec & Canon Alignment:** Conducted 2-round visual A/B interview (`html_render` mockup), updated `docs/vision.md` & `docs/concept/untagged.md` to Pure 3D Detective-RPG canon, passed 2 rounds of independent cross-family review (`GPT-6.3 Astra xhigh` + `Claude Opus 5.5 xhigh`), froze `godot-app/scripts/evening_contracts.gd`, and created `GET-250` (`GET-251..GET-258`).
- **3 Atmospheric 3D Rooms + 6 Rigged Cast Actors:**
  - Street (`corner_main.tscn`): Naila Putri (`naila.glb`), female HIDZU Gate Guard (`guard.glb`), accessible Street Camera Terminal & Service Hatch, warm Safehouse Door, Vending Coffee, Wait Bench, `21:30` Ban departure, `22:00` Kissa corrugated shutters & Lira doorway relocation, `CROSS 1080/1080`, `BOARDING 31/31`, `CAFE 51/51`, `0/0/0/0` collisions.
  - HIDZU Warehouse (`warehouse_main.tscn`, `14×10 m`): cold fluorescent industrial bay, Storekeeper (`storekeeper.glb`), frosted `041 | 4.1 °C` Lot 041 Cooler, Breaker Panel crimson blackout + Storekeeper reposition, Cold Iron desk, green Emergency Exit, `27,788` samples `0/0/0/0`.
  - Upstairs Safehouse (`safehouse_main.tscn`, `7×6 m`): warm tungsten sanctuary, animated `rain_glass.gdshader` overlooking Tokyo bokeh, Rest armchair, Research table, Reconciliation desk terminal, `12,989` samples `0/0/0/0`.
- **Full Evening 1 Systems, UI, 5-Stage `pipe-write` & Audio:**
  - Action-driven clock (`20:30–24:00`), zero-softlock Wait, Paranoia (`Calm/Tense/On the edge/Breakdown`, zero numbers on screen, Option A dock pill), binary abilities (`Read People`, `Negotiate`, `Blend In`, `Steady Voice`, `Terminal Craft`), Umbrella camera rule, Ban trace & wipe, Option B compact Phone-style Reconciliation Terminal (`2/2` + 2 decoys + Cold Iron), all 5 canonical endings (`Success`, `Bittersweet`, `Midnight`, `Capture`, `Breakdown` street-bench cut), cross-session auto-resume `SaveStore` (`--save-path` isolated), 5/5 3D-matched Sumi-Ink Noir portraits, 17 procedural 44.1 kHz MP3 stems (`<= -6.30 dBFS`) with deterministic `23:30` train pass, and 5-stage isolated bilingual `pipe-write` (`Astra→Opus→Neon` EN + `Fable→Opus` UK).
- **Final Verification & Quality Gates (`E1-6`):**
  - **Headless E2E / Logic / UI / Audio / E0 Regression:** **`4,145 / 4,145`** (`593 + 399 + 537 + 2,616`), `3×` full 3-room round trips (`objects 5,484`, `nodes 1,281`, `0` orphans, `0` leaks, `0` errors, `0` warnings).
  - **Safe Vulkan Forward+ (VSync ON, native `2560×1440`, scale `1.0`, `0` Metal runs):** `6,201/6,201` master QA + `2,625/2,625` P1-refresh checks, `15,957 + 13,423` monitor samples (`0` visible windows, `0` activations, `0` errors, `0` warnings, `0` leaks, `0` fence timeouts), **Street `63.92 FPS` (`15.64 ms` mean / `15.77 ms` p95, SSIM `0.9822`)**, **Warehouse `120.06 FPS`**, **Safehouse `120.01 FPS`**, `98.33%` clear viewport, 90 s H.264 1080p/720p gameplay video, `./scripts/play-godot.sh --check` exit `0`.
  - **4/4 Specialized 3D AI Gamer Critics:** Audio `PASS`, City Layout `PASS` (after Street `58.07→63.92 FPS` fix), Cast & Motion `PASS` (after 3D-matched `contact_naila.png` repaint), Gameplay & HUD `PASS` (after hovered world-tag cost/warning pills, cross-session save auto-resume, and `<= 0.5 px` centered Ending Cards).
  - **`deus-anti-ai-code-slop`:** **`CLEAN`** (`60` files, `0` flags) · **Neon `deus-ui-taste-review`:** **`9.7 / 10 (SHIP)`** · **Neon `grill-me-review`:** **`READY FOR OWNER PLAYTEST`**.
- **Honest Verification Limits:** live 3D audio mix awaits Deus's `./scripts/play-godot.sh` playtest (background QA used Dummy driver); walking street p95 tail is `17.95 ms` (`62.05 FPS` avg); 90 s MP4 is silent and recorded before the 3-line Ending Card centering fix (live build & refreshed stills `09`/`10` are centered); Safari prefers Chrome/direct download for `200`-served MP4s.
- **Next:** Deus plays `./scripts/play-godot.sh` & reviews `https://redacted.exmachina/review/2026-12-18-slice-e1-evening1/` → approves local git commit/tag (no push without Deus's OK) & `Done` transition for Slice E0/E1 tickets → decides Evening 2 (`Slice E2`) or 3D Hero Asset Upgrade!
