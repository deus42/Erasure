# Slice E2 — Evening 2 (`Case 02: Two Signatures`) in Godot 4.7.2 Forward+ (Spec v2)

- **Date:** 2026-12-19 (v2 — revised after 3-family cross-model review by `GPT-6.3 Astra persistent` & `Claude Opus 5.5 xhigh`)
- **Owner:** Deus (Director & Player)
- **Baseline:** Local commit `b7e25e0a` (`Slice E1` — Full Evening 1 `Case 01: Lot 041`, kept `In Review` pending Deus live `./scripts/play-godot.sh`)
- **Canon Docs:** [docs/vision.md](../../vision.md) · [docs/concept/untagged.md](../../concept/untagged.md) · [Slice E1 Spec](../2026-12-18-slice-e1-full-evening-1-godot4.md)
- **Execution Standard (Deus 2026-12-19):** 1 fresh session per distinct task; **`GPT-6.3 Astra @ persistent`** for all 3D & Safe Vulkan QA tasks; **`Claude Opus 5.5 @ high`** for simulation, UI, audio, integration, critics & showcase; **`Gemini 4 Neon`** coordinates, generates portraits, and runs taste/grill gates.

---

## 1. Locked Design Decisions (Deus Interview + Cross-Model Review Fixes, 2026-12-19)

1. **Direct Institutional Consequence of Evening 1 (`Two Signatures`):**
   - Because Case 01 stripped HIDZU Warehouse of self-certification, every outbound release now requires **TWO human signatures**: the **Warehouse Storekeeper** PLUS a **Duty Auditor** (`Kenji Sato`) stationed behind the gate in the newly commissioned **HIDZU Audit Office**.
   - **The Human Case + Personal Trail (`Cold Iron · Crate 09`):** Under an emergency `COLD IRON` seal, HIDZU is exporting **Crate 09** before midnight — a sealed municipal registry-archive transfer containing the frozen file of an erased clinic patient/former registry clerk **plus** the original erasure batch code **`AUD-07`** that erased the Hero's own registry entry 14 months ago *(reserving the culprit's personal identity for Evenings 3–5 per `docs/vision.md:47`)*.
2. **Campaign Carryover & Strictly Isolated Per-Evening Saves (Fixes P0 Save Collision):**
   - **Separate Run Save Files:**
     - Evening 1 run save: `user://save_evening1.json` (`EveningContracts.DEFAULT_SAVE_PATH`)
     - Evening 2 run save: `user://save_evening2.json` (`EveningContracts.DEFAULT_SAVE_PATH_E2`)
     - CLI `--save-path <path>` overrides the active evening's save file for QA isolation; every save snapshot stamps `"evening_id": 1 | 2` (missing `evening_id` migrates cleanly as `1`).
   - **Persistent Campaign Store (`godot-app/scripts/campaign_store.gd`):**
     - Stored at `user://campaign_redacted.json` (overridable via `--campaign-path <path>` so existing E1 QA runs never touch player campaign state).
     - Written **permanently on first Evening 1 `Success`** (honoring `docs/vision.md` §2.6 *"a finished night is permanent"*), storing:
       * `evening1_completed: bool`
       * `ban_fate: String` — exact `EveningState` enum: **`"clean"` | `"logged"` | `"traced"`** (zero `"unused"` drift!)
       * `cold_iron_copied: bool`
       * `researched_abilities: Array[String]` (`steady_voice`, `terminal_craft`)
       * `last_evening: int` (`1` or `2` — tells `SceneRouter._ready()` which evening to resume on relaunch!)
       * `campaign_revision: int` (stamped into E2 departure snapshot)
   - **Carryover Effects in Evening 2:**
     - `ban_fate == "clean"` or `"logged"`: Ban kept his route and stands at the gate (`20:30–21:30`), sharing the night's two-signature courier schedule (`"logged"` adds a dry remark about his name still sitting in HIDZU's gate log).
     - `ban_fate == "traced"`: Ban lost his route and stands on an exposed-pavement spot near Kissa (`20:30–21:30`, strictly clear of late Lira's `(-6.50, -6.90)` doorway spot — zero sit animation needed), while a nervous **Relief Courier (`npc_relief_courier`)** stands at Ban's gate position `(4.56, -11.68)` (`20:30–21:30`).
     - `cold_iron_copied == true`: Hero starts Evening 2 with the `COLD IRON` manifest prefix, cutting `obj_crate_09` inspection from `10 min` to `0 min`!
     - `researched_abilities`: `steady_voice` / `terminal_craft` carry over; any unresearched one remains researchable in Evening 2's Safehouse (with Ban's Night 2 talk OR Sato's terrace talk unlocking `Steady Voice`, so even a traced-Ban run can research it!).
   - **Entry & E1 Regression Integrity:**
     - When `CampaignStore` is active (`campaign_enabled == true`), Evening 1's `Success` ending appends action #3 **`Continue to Evening 2`** (`["new_game", "stay", "evening2"]`). Isolated E1 logic/UI checks without `CampaignStore` keep `["new_game", "stay"]` unchanged; router E2E/playcheck assertions are explicitly updated to verify all 3 actions while preserving both original actions!
     - Pause menu (`Esc`) exposes **`Evening 1 · Lot 041`** and **`Evening 2 · Two Signatures`** switchers without ever overwriting the other evening's autosave or departure snapshot! Starting Evening 2 directly without a completed E1 campaign uses canonical defaults (`ban_fate = "clean"`, `cold_iron_copied = true`, starting abilities).
3. **Four Atmospheric 3D Spaces (Evolving Quarter + 1 New 3D Interior):**
   - **Scene 1 — Street (`corner_main.tscn`, Night 2 visual mode via `apply_evening_state`):**
     - New `TWO-SIGNATURE AUDIT` notices on booth & shelter.
     - **Duty Auditor Kenji Sato (`npc_auditor`, `auditor.glb`)** takes coffee at Kissa terrace `(-4.05, -8.25)` (`20:30–21:15`, early social read & `Audit Trail` / `Steady Voice` unlock!), then moves into the Audit Office at `21:15`.
     - **Ban** (`clean`/`logged` at gate `(4.56, -11.68)`, or `traced` standing cleanly clear of late Lira `(-6.50, -6.90)` near Kissa) + **`npc_relief_courier`** at `(4.56, -11.68)` when Ban is `traced`.
     - **`door_audit_office`** on exposed street-facing HIDZU frontage (Astra static candidate: pick `(8.35, -6.07)`, approach `(8.35, -5.10)`, verified `0` building/curb intersections, `>= 0.90 m` nav clearance, unobstructed pick across all 3 camera yaws!).
   - **Scene 2 — HIDZU Warehouse (`warehouse_main.tscn`, Night 2 visual mode):**
     - Lot 041 cooler displays amber **`AUDIT HOLD · 2 SIG`**.
     - **`obj_crate_09`** (`Cold Iron · Crate 09`) replaces the central Outbound pallet at `(0.60, 0.027)` with dual-signature seal tag; Storekeeper reveals he signed **Slot 1** under pressure and points to the **Audit Office** for **Slot 2**.
   - **Scene 3 — NEW 4th 3D Interior: `HIDZU Audit Office` (`audit_office_main.tscn`, `9 × 7 m`):**
     - Full `SceneRouter` room contract (`attach_services`, `activate_room`, `deactivate_room`, `dispatch_interaction`, `apply_evening_state`, `get_spatial_anchors`, `navigation_is_ready`, `hero`, `interaction`, `Camera`, serialized `Spawns/audit_entry`).
     - Cool steel-blue & frosted-glass interior, single-side south/east cutaway, Recast NavMesh `0/0/0/0`, `>= 60 FPS` native `2560×1440` Vulkan Forward+.
     - **Kenji Sato (`npc_auditor`)** behind glass desk (`21:15–23:30`); moves to lobby intercom when `audit_intercom_tripped == true` (navigation rebaked & collider moved with Storekeeper safeguards; `audit_intercom_tripped` resets to `false` on room exit!). At `>= 23:30`, Sato leaves and safe/ledger lock for night shift while `door_audit_to_street` ALWAYS stays usable!
     - Interactables: `npc_auditor`, `obj_audit_intercom`, `obj_stamp_safe` (pre-stamped Slot-2 slips dated `23:55`), `obj_audit_ledger` (Crate 09 erased-citizen contents + personal batch **`AUD-07`**), `door_audit_to_street` (always `5 min, 0` Paranoia).
   - **Scene 4 — Upstairs Safehouse (`safehouse_main.tscn`, Night 2 mode):**
     - Desk terminal LED lights when Case 02 reconciliation is ready (`has_prestamped_slip && inspected_crate_09 && inspected_audit_ledger`).
     - Research table adds **`Audit Trail`** (`20 min`, hardened — works at every Paranoia tier; unlocks from Night 2 Audit Notice OR Sato terrace talk; cuts Stamp Safe/Audit Ledger inspection to flat `10 min` even while Tense/On edge AND unlocks Path A Sato turn while Tense!).
4. **Curiosity Map (`?` / `✓`) Inside Strictly `<= 520 u` Zero-Scroll Phone (`J`):**
   - In Evening 2, Phone stays strictly `<= 520 u` at `1280×720 UK` by:
     * Replacing the 4-clue dot strip with **3 single-line clipped Curiosity Map rows** (`[?]` → `[✓]`): (1) Slot 2 signer (`Kenji Sato · pre-stamped 23:55`), (2) Crate 09 contents (`Erased-citizen files · 24:00`), (3) Personal erasure batch (`Batch AUD-07 · 14 months ago`).
     * Dropping the separate `PhoneTrace` row in E2 (Ban's Night 2 status lives right on his contact card).
     * Capping Phone contacts at **3 slots** (`Lira`, `Ban`, `Sato`) and keeping per-evening ability lists (`E1` shows its exact 5 abilities; `E2` shows 6 abilities in a compact 2×3 chip grid).
5. **Two Climax Paths + All 5 Evening 2 Endings (Unambiguous Precedence):**
   - **Path A — Confront & Turn Kenji Sato (`npc_auditor`, Audit Office `21:15–23:30`):**
     - Requires `has_prestamped_slip && inspected_crate_09` AND (**`Steady Voice` lit (`Calm`)** OR **`Audit Trail` researched (hardened)**). Costs `15 min`.
     - If met (`<= 24:00`): Sato refuses to validate Crate 09 and triggers a mandatory municipal audit → **`Success (Refused Signature)`**!
     - If attempted without `Steady Voice` (`Calm`) or `Audit Trail`: fails (`15 min`, `+20` Paranoia, Sato refuses to testify → Path B Safehouse Reconciliation stays open!).
   - **Path B — Case 02 Reconciliation Terminal (Safehouse Desk, Option B Phone-style, `2/2` + `2` decoys + optional `AUD-07` 3rd link):**
     - Unlocks once `has_prestamped_slip && inspected_crate_09 && inspected_audit_ledger`.
     - **Pair 1 (Rule vs Pre-Stamp):** `Audit Notice · Two live human signatures required` ↔ `Stamp Safe · Slot 2 pre-stamped for 23:55`.
     - **Pair 2 (Manifest vs Contents):** `Bay 04 · Cold Iron Crate 09 (decommissioned hardware)` ↔ `Audit Ledger · Erased-registry transfer (Clinic file #09)`.
     - **2 Decoys:** `Gate Window · 21:00–22:00` ↔ `Shift Schedule · 21:00–22:00`; `Bay · Receiving 04` ↔ `Loading Bay · 04`.
     - **Optional 3rd Personal Link (`AUD-07`):** `Hero Registry · UNTAGGED (erased 14 mo ago)` ↔ `Audit Batch AUD-07 · Off-registry erasure order`.
     - Expose costs `10 min`: `<= 24:00` → **`Success (Paperwork Exposure)`**; `> 24:00` → **`Bittersweet`**.
   - **All 5 Evening 2 Endings (strict precedence `BREAKDOWN > CAPTURE > SUCCESS > BITTERSWEET > MIDNIGHT`):**
     - **`Success`:** Path A (`Refused Signature`) or Path B (`Paperwork Exposure`) `<= 24:00` (branches on `AUD-07` linked + Ban fate).
     - **`Bittersweet`:** `24:00` arrives while holding `has_prestamped_slip` (or exposing after `24:00`) — Crate 09 delayed 24 h, sham stays unexposed.
     - **`Midnight`:** `24:00` arrives without halting Crate 09 — truck departs at midnight.
     - **`Capture`:** Second breakaway / failed confrontation in Audit Office or Warehouse → female Gate Guard (`Охоронниця`) processes custody.
     - **`Breakdown`:** Paranoia hits `100` → cuts cleanly to `street_bench`.

---

## 2. Action-Clock Cost Table & Deterministic Encounter Matrix (Evening 2)

- **Per-Evening `WAIT_WINDOWS`:** E1 keeps `[21:00, 21:30, 22:00]`; E2 uses **`[21:00, 21:15, 21:30, 22:00, 23:30, 24:00]`** (zero softlocks even after `23:30`!).
- **Action Costs (checked at action START; shown on every dialogue choice & hovered world tag):**
  - First contact talk (`Lira`, `Ban`/`Relief`, `Naila`, `Sato` on terrace `20:30–21:15`): `15 min`, `0` Paranoia.
  - Clue inspection: `5 min` (`0` repeat).
  - Wait until next window: jump to next milestone (`0` Paranoia if `Blend In` `< 22:00` or in Safehouse; `+10` outdoors).
  - Street Camera Terminal loop: `10 min` (`0` Naila/`Terminal Craft`, `+10` blind; `+15` if umbrella closed outdoors).
  - Enter Audit Office (`door_audit_office`, open **`21:15–23:30`**): `10 min` (`0` Paranoia if Ban `clean`/`logged` OR Sato terrace read), else `15 min` (`+15` blind).
  - Audit Office Intercom (`obj_audit_intercom`): `5 min` (`0` Naila/`Terminal Craft`, `+10` blind) — moves Sato away from glass desk for current visit.
  - Stamp Safe (`obj_stamp_safe`) / Audit Ledger (`obj_audit_ledger`): `10 min` (`Calm` or `Audit Trail`), `15 min` (`Tense`), `20 min` (`On edge`). Clean if `audit_intercom_tripped`; otherwise opens **`enc_audit_confrontation`**!
  - **`enc_audit_confrontation` (tier checked BEFORE `+30` shock; shared `confrontation_breakaways` per evening; `steady_voice_used` resets per evening):**
    1. `Steady Voice` (`Calm`, once per evening): `5 min`, `+15` Paranoia, backs off inside office (does NOT grab slip).
    2. `Blend In` (`Calm`): `5 min`, **`0` Paranoia** → exits cleanly to `SPAWN_STREET_FROM_AUDIT`.
    3. Break away: 1st time `10 min`, `+30` Paranoia → `SPAWN_STREET_FROM_AUDIT` (`Breakdown` if `>= 100`); 2nd time → **`Capture`** by female Gate Guard!
  - Exit Audit Office (`door_audit_to_street`): `5 min`, `0` Paranoia (always available, even `>= 23:30`).
  - Warehouse Entry (Gate `21:00–21:30` if Ban `clean`/`logged`, else Service Hatch `21:00–24:00`): same as E1 (`10`/`20 min`); `obj_crate_09` inspect = `0 min` if `cold_iron_copied`, else `10 min`.
  - Confront Kenji Sato (Path A, `21:15–23:30`): `15 min`.
  - Safehouse Rest / Research (`20 min`), Vending Coffee (`10 min`, once), Safehouse transitions (`5 min`), Case 02 Reconciliation Expose (`10 min`).
- **Verified Pacing Math:**
  - *Fast clean Path A:* Lira (`15`) + Sato terrace (`15`) + Naila (`15`) + Audit Office (`10`) + Intercom (`5`) + Stamp Safe (`10`) + Exit (`5`) + Hatch (`10`) + Crate 09 (`0`/`10`) + Exit (`5`) + Audit Office (`10`) + Confront Sato (`15`) = **`115–125 min`** (`22:25–22:35`).
  - *Thorough Path B + `AUD-07`:* **`165–185 min`** (`23:15–23:35`).
  - *Over-extended run:* **`215+ min`** (`24:00` → `Bittersweet` / `Midnight`).

---

## 3. Clean Architecture & Disjoint Ticket Plan (1 Fresh Session Per Task)

- **Shared Frozen Contracts (`godot-app/scripts/evening_contracts.gd` — frozen BEFORE Wave 1!):** Additive constants for Evening 2 scenes, spawns, interactables, `ABILITY_AUDIT_TRAIL`, `DEFAULT_SAVE_PATH_E2`, `DEFAULT_CAMPAIGN_PATH`.
- **State & Store Split (Zero Bloating, Zero E1 Drift):**
  - `godot-app/scripts/campaign_store.gd` (new): E1→E2 carryover & `last_evening` persistence (`--campaign-path`).
  - `godot-app/scripts/evening_state.gd`: shared typed `EveningState` parameterized by `evening_id: int` (`1 | 2`), per-evening wait windows, ability sets, Bittersweet condition, and E2 flags.
  - `godot-app/scripts/evening2_store.gd` (new, `extends DialogueStore`): owns ALL Case 02 dialogues, Curiosity Map read model, Path A Sato turn, `enc_audit_confrontation`, and separate `e2.*`/`recon2.*` copy registry (`output/e2-1/copy_manifest.json`) — keeping E1's `dialogue_store.gd` & copy manifest untouched!
  - `godot-app/scripts/reconciliation_store.gd`: parameterized by case table (`1` vs `2`).
  - `godot-app/scripts/save_store.gd`: per-evening save paths (`save_evening1.json` vs `save_evening2.json`) + `evening_id` snapshot tag + legacy migration.

| Order | Local ID | Owner (Fresh Chat) | Model & Effort | Exclusive Scope | Wave |
| --- | --- | --- | --- | --- | --- |
| **1** | **`E2-1`** | **Claude Opus 5.5** | `high` | `campaign_store.gd`, `evening_state.gd` (multi-evening), `evening2_store.gd`, `reconciliation_store.gd` (Case 02 table), `save_store.gd` (per-evening slots), `tools/check_evening2_logic.gd`, `output/e2-1/copy_manifest.json` + prove E1 logic `399/399` green. | **Wave 1** (parallel) |
| **2** | **`E2-2`** | **GPT-6.3 Astra** | **`persistent`** | `art/godot/export_cast_glb.py` (`--only auditor`, separate report dir, optimizer-off `.import`) + `auditor.glb`; Night 2 mode in `corner_main.tscn`/`warehouse_main.tscn`/`world_interaction.gd` (`door_audit_office`, Sato terrace, Ban `clean`/`logged`/`traced` + `npc_relief_courier`, Two-Signature signage, Warehouse `obj_crate_09` + audit hold); playable-scene `0/0/0/0` across all schedules + Safe Vulkan 1440p `>= 60 FPS` stills. | **Wave 1** (parallel, 0 overlap) |
| **—** | *(Neon)* | **Gemini 4 Neon** | `image-generator` | Generate & visually approve 3D-matched 256×256 Sumi-Ink Noir portrait for **Duty Auditor Kenji Sato** (`output/e2-4/portraits/auditor_raw.jpg`). | **Wave 1** (parallel) |
| **3** | **`E2-3`** | **GPT-6.3 Astra** | **`persistent`** | New 4th 3D Interior **`audit_office_main.tscn`** (`9×7 m`) + `scripts/audit_office_main.gd` + shaders: full `SceneRouter` room contract, frosted-glass Sato booth, intercom distraction with nav rebake, Stamp Safe, Audit Ledger, `>= 23:30` departure, `0/0/0/0` nav + Safe Vulkan 1440p `>= 60 FPS` stills (normal & distracted). | **Wave 2** (parallel) |
| **4** | **`E2-4`** | **Claude Opus 5.5** | `high` | Curiosity Map (`?`/`✓`) inside strictly `<= 520 u` Phone (`1280×720 UK`), Case 02 Reconciliation & Endings UI, E1 `Success` `Continue to Evening 2` (`campaign_enabled`), Pause Evening 1/2 launcher, `contact_auditor.png`, `audit_office` audio profile + 3 procedural E2 stems (`audit_office_hum`, `intercom_chime`, `stamp_thud` `<= -6 dBFS`) + `tools/check_evening2_ui_audio.gd` + E1 UI `537/537` green. | **Wave 2** (parallel, 0 overlap) |
| **5** | **`E2-5a`** | **Isolated 5-stage `pipe-write`** | `Astra→Opus→Neon` EN; `Fable→Opus` UK | Literary EN/UK copy pass over `output/e2-1/copy_manifest.json` → `output/e2-5a/copy_final.json` (`deus-voice` + `deus-anti-ai-roast`, `ти`/`ви` parity, zero kanji, zero raw Paranoia numbers). | **Wave 2** (parallel) |
| **6** | **`E2-5b`** | **Claude Opus 5.5** | `high` | Apply `copy_final.json` to `evening2_store.gd`, wire `scene_router.gd` across ALL 4 rooms + `CampaignStore` (`E1 ↔ E2` switch & relaunch) + `safehouse_main.gd` Case 02 ready LED + **3× full 4-room street-mediated round-trip leak check (`0` orphans/leaks/errors/warnings)** + update E1 E2E/playcheck `Success` 3-action assertions + verify all E1 & E2 headless suites green! | **Wave 3** |
| **7** | **`E2-6`** | **Astra `persistent` → 4 Critics (`Opus`) → Neon (`>= 9/10` + `grill-me`) → Opus Publish** | `persistent` / `high` / `Neon` | `tools/playcheck_e2.gd` on Safe **Vulkan Forward+** (VSync ON, `--save-path` & `--campaign-path` isolated, all 5 E2 endings + E1→E2 carryover + 4-room transitions, `>= 60 FPS` all 4 rooms, 90 s H.264 video + 1440p stills, `0` windows/errors/leaks/fence timeouts) → 4 AI Gamer critics `PASS` → `deus-anti-ai-code-slop CLEAN` → Neon `>= 9/10` + `grill-me-review READY` → live `https://redacted.exmachina/review/2026-12-19-slice-e2-evening2/`. | **Wave 4** |

---

## 4. Non-Negotiable Safety & Quality Gates

- **GPU Safety (macOS `WindowServer` Rule):** Strictly `--headless` for logic/collision/UI/audio; strictly Safe **Vulkan Forward+ (VSync ON)** for stills/video; NEVER `--rendering-driver metal --disable-vsync` in background.
- **Zero Regression & Permissions:** Existing E1 suites stay green (`the-getaway/` untouched); no commit or push without Deus approval; Linear `Done` only after Deus verifies the committed build.
