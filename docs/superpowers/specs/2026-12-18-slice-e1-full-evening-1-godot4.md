# Slice E1 — Full Evening 1 (`Case 01: Lot 041`) in Godot 4.7.2 Forward+ (Spec v2)

- **Date:** 2026-12-18 (v2.1 — final locked after 2 rounds of 3-family cross-model review by `GPT-6.3 Astra xhigh` & `Claude Opus 5.5 xhigh`)
- **Owner:** Deus (Director & Player)
- **Baseline:** Commit `3793e890` (`Slice E0` + Beauty Wave `E0-6..E0-9`, kept `In Review` pending Deus live `./scripts/play-godot.sh`)
- **Canon Docs (Updated 2026-12-18):** [docs/vision.md](../../vision.md) · [docs/concept/untagged.md](../../concept/untagged.md)

---

## 1. Locked Design Decisions (Deus Interview + Canon Alignment, 2026-12-18)

1. **Core Genre — Pure 3D Detective-RPG (*Disco Elysium / Gamedec*):**
   - Zero arcade vision cones, zero real-time patrol chases, zero `Needle` drone, zero real-time second timers (`0.8 s`, `15 s`, `8 s` retired).
   - Every obstacle is resolved through **world knowledge, route selection, physical preparation in 3D** (clear vinyl umbrella `1`, street camera terminal, warehouse breaker, Ban's borrowed name, service hatch), **binary abilities**, **Paranoia**, and **branching tactical encounter nodes**.
2. **Action-Driven Clock (`20:30 → 24:00`, `210 min` budget) & Zero-Softlock Rule:**
   - World clock never ticks during free 3D walking; it advances **only on deliberate player actions**.
   - Every time-costing choice/prompt shows its exact cost (`+10 хв` / `+10 min`) and qualitative stress indicator (`+напруга` / `−напруга`, **never raw Paranoia numbers**), plus an explicit amber boundary warning whenever taking that action crosses **`21:30`**, **`22:00`**, or **`24:00`**.
   - **Wait Affordance (eliminates `20:5x` softlocks):** `Wait until next window` is available at the Kissa terrace bench / bus shelter (`obj_wait_bench`) and inside the Safehouse (`obj_safehouse_rest` / wait). It jumps cleanly to the next open schedule milestone (`21:00` → `21:30` → `22:00`, never past `24:00`). Waiting outdoors costs **`0` Paranoia** if `Blend In` is lit before `22:00` (or indoors in Safehouse), otherwise **`+10` Paranoia** (loitering scrutiny).
3. **Three Atmospheric 3D Scenes (Persistent `SceneRouter`, Noir Fade + Audio Crossfade):**
   - **Scene 1 — Street (`corner_main.tscn`):** Existing Kissa 08 / HIDZU corner expanded with **Naila Putri**, **female HIDZU Gate Guard (`Охоронниця`)**, **Street Camera Terminal**, **Service Hatch**, **Safehouse Door**, **Vending Coffee**, **Wait Bench**, and live **22:00 curfew lighting/shutter shift** (Kissa drops corrugated shutters & dims; **Lira relocates to the lit Safehouse doorway** so handoff stays reachable until `24:00`).
   - **Scene 2 — HIDZU Warehouse (`warehouse_main.tscn`):** Cold fluorescent industrial receiving bay (`14 × 10 m`) with Storekeeper NPC, humming **Lot 041 Cooler**, west-wall **Breaker Panel**, east-wall **Cold Iron Manifest Desk**, **Interior Camera**, and green **Emergency Exit**.
   - **Scene 3 — Upstairs Safehouse (`safehouse_main.tscn`):** Warm tungsten sanctuary (`7 × 6 m`) above `Kissa 08` with animated rain-streaked glass window, muffled rain audio, **Rest Armchair**, **Research Table**, and **Reconciliation Terminal Desk**.
4. **Knowledge Over Flags & Route Tradeoff:**
   - **Service Hatch (`21:00–24:00`):** No Naila dialogue gate! Any player who discovers the hatch from `21:00` onward can enter directly.
   - **Why both routes matter:**
     - **Ban's Public Gate (`21:00–21:30` ONLY — matching existing E0 `clue_gate_scanner` and `ban.return.cooperating` copy!):** Fast, zero-stress entry (`10 min`, `0` Paranoia) and Storekeeper treats you as an authorized courier in the vestibule (free look around + zero-risk Cold Iron inspection); **tradeoff:** grabbing Lot 041 without neutralizing the interior/street cameras records **Ban's trace** unless wiped at `obj_cam_terminal`.
     - **Service Hatch (`21:00–24:00`):** Zero risk to Ban's name! **Without Naila:** forcing the unmarked latch costs **`20 min` + `+20` Paranoia** and you enter blind (`warehouse_breaker_tripped = false`). **With Naila (`15 min` talk):** latch code cuts entry to **`10 min` + `+5` Paranoia**, cuts camera terminal/breaker Paranoia to `0`, warns about Cold Iron, and unlocks `Terminal Craft` research.
5. **Paranoia, Binary Abilities & Mechanical Role of `Blend In` + Umbrella (`1`):**
   - **Dock HUD (Option A):** Quiet bottom-dock state pill (`Calm` / `Tense` / `On the edge` + 3 subtle segments; muted grey at `Calm`, warm amber at `Tense`, crimson at `On the edge`; **zero raw numbers on screen**). Abilities, timetable & trace badge live inside the **Phone (`J`)** within a strict **`<= 520 px` height, zero-scroll** budget.
   - **Tiers (starting Paranoia = `0`, `Calm`):** `0–34` **Calm**, `35–69` **Tense** (fragile abilities lock), `70–99` **On the edge** (trembling cooler hands `+10 min` + subtle low audio pulse), `100` **Breakdown** ending.
   - **Abilities (binary lit/locked, zero dice):**
     - Starting (fragile, lock at `Tense`): **`Read People`** (reads Lira's stakes in `0 min` instead of `+5 min`, spots Storekeeper/Guard tells), **`Negotiate`** (secures Ban's name without extra proof, eases Gate Guard check), **`Blend In`** (quiet outdoor Wait before `22:00` at `0` Paranoia + clean Warehouse Emergency Exit / confrontation slip-out at **`0` Paranoia**, `+5 min`, no box, no Ban trace).
     - Safehouse Research (`20 min` each): **`Steady Voice`** (fragile, unlocks 1 calm confrontation bluff — **tier checked BEFORE applying confrontation shock!**), **`Terminal Craft`** (hardened — stays lit at all tiers, clean `0`-Paranoia street camera loop/wipe & warehouse breaker).
   - **Clear Vinyl Umbrella (`1`, outdoors only):** Required when using `obj_cam_terminal` or crossing the un-looped HIDZU gate camera; open = `0` camera-exposure Paranoia, closed = **`+15` Paranoia** (`[CAM] UNTAGGED face logged`). Auto-folds indoors and in Safehouse.
6. **Compact Reconciliation Terminal (Option B — Phone Style):**
   - Single-block modal opened at `obj_safehouse_reconcile` (**NEVER** a tab inside Phone; displays locked state until `has_clinic_receipt == true`).
   - **Exact Entries (8 selectable cells = 4 rows × 2 columns: Left `Clinic Receipt [0..3]`, Right `HIDZU Extract [0..3]` + optional 5th `Cold Iron` pair when recognized/copied):**
     - **Pair 1 (Seal vs Destruction):** Clinic Receipt `Seal LOT-041-C · Intact (clinic handoff)` ↔ HIDZU Extract `Status LOT-041-C · Destruction certified by warehouse`.
     - **Pair 2 (Impossible Same-Minute Disposal):** Clinic Receipt `Received by clinic · <handoff time>` ↔ HIDZU Extract `Disposal certified · 20:10 (same minute as Bay 04 arrival)`.
     - **Decoy 1 (Agreeing):** `Cold chain · 2–8 °C` ↔ `Storage · 2–8 °C (nominal)`.
     - **Decoy 2 (Agreeing):** `Sector · Bay 04` ↔ `Dispatch · Bay 04`.
     - **Optional 3rd Link (when Cold Iron recognized/copied):** `Cold Iron manifest · off-registry` ↔ `Extract · warehouse self-certification`.
   - **Controls & Deterministic Feedback:** Mouse click any left/right cell, OR keyboard **`Up/Down`** (move within active column), **`Left/Right` / `Tab`** (switch Left Clinic ↔ Right HIDZU column), **`Enter` / `Space`** (select/pair cell) — zero collision with `1–4` dialogue hotkeys. Pairing two agreeing decoys emits `[CHECK] Match — not a discrepancy` (`0` penalty, clears selection); pairing two unrelated cells emits `[CHECK] Unrelated entries` (`0` penalty, clears selection). `Esc` clears active selection first; second `Esc` closes modal.
   - **Expose Action Gate:** **`Log discrepancy and expose`** stays **disabled** at `0/2` and `1/2` (clicking while disabled is a no-op with hint `Match 2 discrepancies to expose`); enables at **`2/2`**. Pressing it costs **`10 min`** (warned if `clock_minutes + 10 > 1440`; completing at `<= 1440` triggers **`Success`**, crossing `1440` triggers **`Bittersweet`**).
7. **All Five Canonical Endings, Precedence & Save/Restart Rules:**
   - **Endings:** `Success`, `Bittersweet`, `Midnight`, `Capture` (female Gate Guard `Охоронниця` processes custody; if caught inside by Storekeeper without escape, he locks the bay and calls her), `Breakdown` (always cuts cleanly to the street bench so the canonical §6 line *"You sit on the bench, and your legs won’t get you up."* matches visually).
   - **Strict Resolution Precedence:** `Breakdown` (`paranoia >= 100`) > `Capture` (second failed confrontation / unsupported cornering) > `Success` (reconciliation completed `<= 24:00`) > `Bittersweet` (`clock >= 24:00` & `has_clinic_receipt`) > `Midnight` (`clock >= 24:00` & not handed off; distinguishes cooler vs carried).
   - **Canonical Lines:** Every ending displays its verbatim EN/UK line from `docs/concept/untagged.md` §6 followed by **Ban's delivery outcome** (3 verbatim lines from §6) and playstyle summary (`traced_to_ban > confrontation > clean`).
   - **Save / Continue / Restart Contract:**
     - **Departure Snapshot (`Restart` baseline):** Fallback snapshot is initialized immediately at **`New Game` (`20:30`)**, then overwritten once at the true departure milestone (immediately AFTER accepting Lira's job OR immediately BEFORE the first `Ban`/`Naila`/gate/terminal/hatch interaction if Lira was skipped). `Restart` button dynamically shows the actual snapshot time (`Restart (HH:MM)`) and restores that baseline while preserving player meta-knowledge (`docs/vision.md` §2.6).
     - **Autosave (`user://save_evening1.json`, overridable via `--save-path <path>` for QA):** Saved on every scene transition, completed non-encounter interaction, and **immediately AFTER** a tactical encounter resolves (NEVER mid-encounter, preventing save-scumming). Reaching any ending **clears** the active run autosave.
     - **Ending Actions:** `Bittersweet`, `Midnight`, `Capture`, `Breakdown` offer **`Restart (HH:MM)`** and **`New Game`**; `Success` offers **`New Game`** and **`Stay in quarter`**.

---

## 2. Complete Action-Clock Cost Table & Surveillance Matrix

### 2.1 Action Costs (`20:30` = `1230` → `24:00` = `1440`, `210 min` total; windows checked at action START time)

| Action | Time Cost | Paranoia Delta (Internal, Hidden) | Notes / Window |
| --- | --- | --- | --- |
| First clue inspection (4 street clues) | `5 min` | `0` | Repeat inspection: `0 min` |
| First contact talk (`Lira`, `Ban`, `Naila`) | `15 min` | `0` | Repeat check-in: `0 min`; Lira stakes w/o `Read People`: `+5 min` |
| Wait until next window (`21:00`/`21:30`/`22:00`) | Jump to window | `0` (`Blend In` <22:00 or Safehouse) / `+10` outdoors | Eliminates any `20:5x` softlock |
| Street Camera Terminal — Loop cameras | `10 min` | `0` (Naila / `Terminal Craft`) / `+10` blind; `+15` if umbrella closed | Open `21:00–24:00`; persists for evening |
| Street Camera Terminal — Wipe Ban trace | `10 min` (`15` blind) | `0` (Naila / `Terminal Craft`) / `+15` blind; `+15` if umbrella closed | Also loops street cameras |
| Enter Warehouse — Ban's Gate (`npc_guard`) | `10 min` | `0` | **`21:00–21:30` ONLY** (`1260 <= clock < 1290`, Ban's shift window) |
| Enter Warehouse — Service Hatch | `10 min` (Naila) / `20 min` (blind) | `+5` (Naila) / `+20` (blind) | **`21:00–24:00`** (no Naila dialogue lock) |
| Warehouse Breaker Panel | `5 min` | `0` (Naila / `Terminal Craft`) / `+10` blind | Trips breaker: neutralizes interior cam + lures Storekeeper for current visit |
| Warehouse Lot 041 Cooler | `10` (`Calm`) / `15` (`Tense`) / `20` (`On edge`) | `0` (breaker tripped) / Encounter if not tripped | Yields `has_insulin_box` |
| Warehouse Cold Iron Desk (Study / Copy) | `0` (Naila) or `10` study / `+15` copy | `0` (breaker tripped or Ban pass) / Encounter if intruder & breaker not tripped | Unlocks 3rd reconciliation link + Lira debrief |
| Exit Warehouse (Gate / Hatch / Emergency) | `5 min` | `0` clean / `+15` unprepared emergency (`0` with `Blend In`) | Emergency Exit returns to street east alley |
| Street Vending Coffee (once per run) | `10 min` | `-20` | Street grounding (`−напруга`) |
| Enter / Exit Safehouse | `5 min` | `0` | Crossing `22:00` outdoors adds `+10` curfew Paranoia |
| Safehouse Rest / Research (`Steady Voice`, `Terminal Craft`) | `20 min` each | Rest `-30` (disabled at `0` or >`24:00`) | Research requires Ban protocol / Naila map |
| Handoff Lot 041 to Lira | `10 min` | `0` | Yields `has_clinic_receipt` (Lira at Safehouse door after `22:00`) |
| Safehouse Reconciliation & Expose | `10 min` | `0` | `<= 24:00` → `Success`; `> 24:00` → `Bittersweet` |

**Verified Pacing Budget:**
- *Fast clean run:* Lira (`15`) + Ban (`15`) + Gate (`10`) + Breaker (`5`) + Cooler (`10`) + Exit (`5`) + Handoff (`10`) + Safehouse (`5`) + Reconcile (`10`) = **`85 min`** (`21:55` finish).
- *Thorough run:* Lira (`15`) + Ban (`15`) + Naila (`15`) + 4 street clues (`20`) + Terminal loop (`10`) + Safehouse in/out (`10`) + 1 Research (`20`) + Service Hatch (`10`) + Breaker (`5`) + Cooler (`10`) + Cold Iron copy (`15`) + Exit (`5`) + Handoff (`10`) + Safehouse (`5`) + Reconcile (`10`) = **`175 min`** (`23:25` finish).
- *Over-extended / Mistake run (`Bittersweet` / `Midnight` reachable):* All 3 contacts (`45`) + 4 street clues (`20`) + Vending (`10`) + Safehouse in/out (`10`) + Both Researches (`40`) + Rest (`20`) + Terminal loop (`10`) + Service Hatch (`10`) + Breaker (`5`) + Cooler (`10`) + Cold Iron copy (`15`) + Exit (`5`) + Handoff (`10`) + Safehouse (`5`) = **`215 min`** (`24:05` → `Bittersweet`; skipping Handoff → `Midnight`).

### 2.2 Deterministic Surveillance & Tactical Encounter Matrix

| Interaction | Condition | Outcome |
| --- | --- | --- |
| `obj_cam_terminal` / un-looped Gate | `umbrella_open == false` & `!street_cameras_looped` | Logs `[CAM] UNTAGGED`, adds `+15` Paranoia |
| `obj_cooler_lot041` | `warehouse_breaker_tripped == true` | Clean extraction (`0` Ban trace, `0` confrontation) |
| `obj_cooler_lot041` | `warehouse_breaker_tripped == false` & `signed_in_as_ban == true` | Opens `enc_cooler_ban`: (1) Grab under camera (`ban_trace_recorded = !street_cameras_looped`, `+15` Paranoia), (2) `Steady Voice` bluff (checked BEFORE shock, requires `Calm`: clean grab, `+10 min`, `+10` Paranoia), (3) Back off (`+10` Paranoia) |
| `obj_cooler_lot041` or `obj_cold_iron` | `warehouse_breaker_tripped == false` & `signed_in_as_ban == false` | Opens `enc_warehouse_confrontation` (tier checked BEFORE `+30` shock!): (1) `Steady Voice` bluff (`Calm`, once: retreat `+5 min`, `+15` Paranoia), (2) `Blend In` slip out (`Calm`: street exit `+5 min`, **`0` Paranoia**, no box, no Ban trace), (3) Break away (1st time: street exit `+10 min`, `+30` Paranoia → `Breakdown` if `>=100`; 2nd time or no calm option: Storekeeper locks bay & calls female Gate Guard → **`Capture` ending**) |
| `ban_trace_recorded` wipe | `obj_cam_terminal` after `ban_trace_recorded == true` | Clears `ban_trace_recorded = false`, sets `street_cameras_looped = true`, updates Phone & Ban fate |

---

## 3. Physical 3D Geometry, Assets & Scene Router Contracts

### 3.1 Exposed-Pavement Placement Invariants (`E1-2` Derives Exact Coordinates from Live Mesh Probes)
*(Fixes Astra P0: never hardcode guessed coordinates inside `Building_MediumE`/`MediumF` or the `0.26 m` booth rear gap; `E1-2` derives every world anchor against real `corner.glb` triangles, NavMesh polygons, and raycast picks at all 3 camera yaws.)*

- **Hard Geometry Gate for EVERY New Street Anchor:** `0` triangle intersections with any building hull or raised curb lip, `>= 0.90 m` Recast NavMesh approach clearance, unobstructed camera raycast pick across all 3 camera yaws, `CROSS 1080/1080`, `BOARDING 31/31`, `CAFE 51/51`, `GROUND 1024/1024`, and `qa_collision_grid 0/0/0/0`.
- **`npc_guard` (female Gate Guard `Охоронниця`):** street-facing side of the HIDZU booth window; approach strictly on exposed flat sidewalk pavement clear of the raised curb, Ban, and `clue_gate_scanner`.
- **`obj_cam_terminal` (Street Camera Terminal) & `obj_service_hatch` (Service Hatch):** mounted on the **exposed street-facing outer facade** (west face of `Building_MediumE` / accessible HIDZU perimeter frontage facing open sidewalk, NEVER behind the `0.26 m` booth rear gap or inside `Building_MediumE`), with separate exposed-pavement approach markers verified reachable on NavMesh!
- **`npc_naila` (Naila Putri):** positioned **east of the bus shelter bench** and strictly outside all 31 boarding probes (`BOARDING 31/31` preserved, `0` bench overlap).
- **`obj_vending_coffee` (Vending Coffee):** street-facing front of Vending A strictly inside `filter_baking_aabb` (`Z <= 6.0`, inside the `6.5` nav boundary).
- **`door_safehouse` (Safehouse Door):** dedicated lit doorway mounted on the **exposed street-facing outer wall of Kissa 08** (approach strictly on exposed sidewalk outside `Building_hidzu_MediumE` & `Building_MediumF`, `>= 1.0 m` clear of Lira & planter; warm tungsten doorway lamp stays ON after `22:00`).
- **`obj_wait_bench` (Wait Bench):** existing Kissa terrace bench (approach inside verified café apron).
- **Dynamic Street Schedule (`E1-2` owns geometry/lighting):**
  - `21:30`: Ban hides + disables both collision capsule & `Interactable3D`.
  - `22:00`: Naila hides + disables collider/interactable; `kissa.gd` lowers physical corrugated metal shutters over Kissa glazing & dims café interior lights; **Lira relocates cleanly to the lit `door_safehouse` exposed-pavement apron** (her collider & `Interactable3D` move with her!).

### 3.2 Persistent `SceneRouter` & Input-Lock Safety (`E1-2` + `E1-1`)
- **Typed Interaction Outcome (fixes Astra P0 #2 deadlock):** `EveningContracts` defines `enum InteractionResult { MODAL, INSTANT, TRANSITION, DECLINED }`. `WorldInteraction` locks Hero movement ONLY when the router/HUD callback synchronously returns `MODAL` or `TRANSITION`; `INSTANT`, `DECLINED`, or null immediately unlocks via `end_interaction()`.
- **Bootstrap (`godot-app/scenes/game_root.tscn` + `godot-app/scripts/scene_router.gd`):**
  - `project.godot` `run/main_scene = "res://scenes/game_root.tscn"`, while `corner_main.tscn` remains directly bootable standalone for `qa_collision_grid.gd` compatibility.
  - `SceneRouter` owns the single persistent `EveningState`, `DialogueStore`, `SaveStore`, `CornerAudio`, `CornerHud`, and fade `ColorRect`.
  - **Serialized Room Swap:** lock input → fade out (`0.22 s`, instant in headless/reduced-motion) → disconnect room signals → `old_room.queue_free()` → wait 2 frames (so `august.gd` teardown & `NavigationServer3D` cleanup finish BEFORE mounting the next room!) → instantiate target room (`street` / `warehouse` / `safehouse`) → bounded nav readiness wait (`<= 300` physics frames assert) → place Hero at requested `spawn_id` + `hero.reset_physics_interpolation()` + `camera.set_view(..., snap=true)` → bind signals & single active `AudioListener3D` → fade in.
  - **Mandatory Lifecycle Proof:** `E1-2` verifies **3× `street → reload → street` router teardown leak check** (`0` leaked RIDs/ObjectDB, `1` active `AudioListener3D`, `0` errors); `E1-5b` and `E1-6` verify **3× full `street → warehouse → street → safehouse → street` round-trip leak check** once both interiors exist!

### 3.3 Interior Budgets & Local Asset Provisioning (`E1-3a`, `E1-3b`)
- **Cast GLBs & Exporter Ownership:** `E1-2` exclusively owns extending `art/godot/export_cast_glb.py` (which currently hardcodes Hero/Lira/Ban) to add **`naila`**, **`guard`** (female HIDZU security uniform + cap — matching UK «Охоронниця»), and **`storekeeper`** (warehouse jacket/vest) from local `tmp/3d-sources/mpfb/` (key reduction OFF, `<= 0.01 mm` floor contact), and exports `naila.glb` + `guard.glb`. `E1-3a` then invokes the exporter cleanly for `storekeeper.glb` without modifying the script.
  - *Note:* Because GLBs/KitBash textures are gitignored, 3D tickets (`E1-2`, `E1-3a`, `E1-3b`) execute **sequentially on the main checkout** (never colliding with each other, while Opus's script/UI tickets run in parallel on disjoint files!).
- **Room Specs & Budgets (Native `2560×1440` Vulkan Forward+, `>= 60 FPS` cadence):**
  - **`E1-3a` — `warehouse_main.tscn` (`14 × 10 m`):** KitBash3D textures (`MetalPanels`, `MetalStriated`, `Concrete`, `Tar`), cold fluorescent overhead fixtures + red cooler beacon, single-side south/east wall cutaway, 2 spawns (`warehouse_from_gate`, `warehouse_from_hatch`), Recast NavMesh (`0/0/0/0`), Storekeeper NPC (moves from cooler area to west breaker panel when `warehouse_breaker_tripped`), humming Lot 041 Cooler, Breaker Panel (blackout dims overhead lights + brief flicker on restore), Cold Iron Manifest Desk, Emergency Exit door.
  - **`E1-3b` — `safehouse_main.tscn` (`7 × 6 m`):** Warm tungsten desk lamp + dark wet window pane with procedural scrolling rain streaks overlooking distant Tokyo glow, single-side south cutaway, 1 spawn (`safehouse_entry`), Recast NavMesh (`0/0/0/0`), Rest Armchair (`obj_safehouse_rest`), Research Table (`obj_safehouse_research`), Reconciliation Terminal Desk (`obj_safehouse_reconcile`), Street Exit Door (`door_to_street`).

### 3.4 Frozen Copy & Signal Contract (`godot-app/scripts/evening_contracts.gd`)
- `EveningState` is the SOLE owner of `clock_minutes`, `paranoia`, `abilities`, `facts`, `flags`, `current_scene`, and `active_ending` (`DialogueStore` reads `clock_minutes` from `EveningState` — zero duplicate clock state!).
- `E1-1` exports a machine-readable **Copy Manifest** (`output/e1-1/copy_manifest.json`: key, speaker, `ти`/`ви` register, max char length, verbatim §6 locked keys) as the **single EN/UK string registry** across dialogues, clues, HUD, Reconciliation Terminal, and Endings so `E1-4` never invents untracked strings and **Wave 2 `pipe-write`** (`E1-5a`) polishes every line in parallel with zero rework!
- **Audio (`E1-4`):** `art/audio/build_e1_stems.py` deterministically synthesizes 5 new MP3 stems (`warehouse_chiller.mp3`, `safehouse_rain.mp3`, `shutter_close.mp3`, `breaker_trip.mp3`, `paranoia_pulse.mp3`) at 44.1 kHz (`<= -6 dBFS`). Distant train pass fires **deterministically when crossing `23:30`** (retiring the random 45–80 s timer).

---

## 4. Ordered Linear Ticket Plan & Parallel Waves (Team Split Locked)

| Order | Local ID | Owner (Fresh Chat) | Exclusive Owned Paths & Deliverable | Wave |
| --- | --- | --- | --- | --- |
| **1** | **`E1-1`** | **Claude Opus 5.5 `high`** | `scripts/evening_contracts.gd`, `scripts/evening_state.gd`, `scripts/reconciliation_store.gd`, `scripts/save_store.gd`, `scripts/dialogue_store.gd`, `tools/check_evening1_logic.gd`, `output/e1-1/copy_manifest.json`. Full Evening 1 simulation, cost table, Wait, surveillance/encounter matrix, 5 endings + headless integration playcheck proving all 5 New Game routes & Restart/Continue. | **Wave 1** (parallel) |
| **2** | **`E1-2`** | **GPT-6.3 Astra `xhigh`** | `project.godot`, `scenes/game_root.tscn`, `scripts/scene_router.gd`, `scenes/corner_main.tscn`, `scripts/{corner_main,august,kissa,fixtures,world_interaction,npc_controller}.gd`, `art/godot/export_cast_glb.py`, `assets/cast/{naila,guard}.glb`. Exposed-pavement street anchors (`0` hull/curb intersections, `BOARDING 31/31`, `CROSS 1080/1080`, `CAFE 51/51`), Naila & female Gate Guard, 22:00 Kissa shutters & Lira relocation, typed `InteractionResult` unlock fix, 3× `street → reload → street` router leak check + Safe Vulkan 1440p stills. | **Wave 1** (parallel, 0 overlap) |
| **—** | *(Neon)* | **Gemini 4 Neon (`image-generator`)** | Generate & visually approve 256×256 Sumi-Ink Noir portraits matching 3D Naila, female Gate Guard, and Storekeeper (`output/e1-4/portraits/`). | **Wave 1** (parallel) |
| **3** | **`E1-3a`** | **GPT-6.3 Astra `xhigh`** | `scenes/warehouse_main.tscn`, `scripts/warehouse_main.gd`, `shaders/warehouse_*.gdshader`, `assets/cast/storekeeper.glb`. Full 3D HIDZU Warehouse (`14×10 m`), Recast NavMesh `0/0/0/0`, Breaker blackout + Storekeeper reposition, Lot 041 Cooler, Cold Iron desk, Emergency Exit + Safe Vulkan 1440p stills (lit & blackout). | **Wave 2** (parallel) |
| **4** | **`E1-4`** | **Claude Opus 5.5 `high`** | `ui/{corner_hud,noir_theme,reconciliation_panel,ending_panel}.gd`, `ui/*.tscn`, `scripts/corner_audio.gd`, `art/audio/build_e1_stems.py`, `assets/audio/*`, `assets/portraits/contact_{naila,guard,storekeeper}.png`, `tools/check_evening1_ui_audio.gd`. Option A Paranoia dock pill, `<= 520 px` no-scroll Phone, Option B Reconciliation Terminal, 5 Ending cards, deterministic `23:30` train + E1 stems + headless UI/audio integration playcheck. | **Wave 2** (parallel, 0 overlap) |
| **5** | **`E1-5a`** | **Isolated `pipe-write` (EN: `Astra → Opus → Neon`; UK: `Fable → Opus`)** | Literary EN/UK copy pass over `output/e1-1/copy_manifest.json` → `output/e1-5a/copy_final.json` (verbatim §6 canonical lines, strict `ти`/`ви` parity, zero kanji, Brautigan–Vonnegut concrete detail, `ban.first.say1` female guard fix). | **Wave 2** (parallel) |
| **6** | **`E1-3b`** | **GPT-6.3 Astra `xhigh`** | `scenes/safehouse_main.tscn`, `scripts/safehouse_main.gd`, `shaders/rain_glass.gdshader`. Full 3D Upstairs Safehouse (`7×6 m`), warm tungsten mood, animated rain-streaked glass, Rest / Research / Reconciliation desk anchors, Recast NavMesh `0/0/0/0` + Safe Vulkan 1440p stills. | **Wave 3** (parallel) |
| **7** | **`E1-5b`** | **Claude Opus 5.5 `high`** | Apply `copy_final.json` to `dialogue_store.gd`, wire `game_root.tscn` / `scene_router.gd` room adapters (`street`/`warehouse`/`safehouse`) + HUD + audio + `SaveStore` end-to-end, verify router-aware headless integration playcheck across all 3 scenes & all 5 New Game routes (`--save-path` isolated). | **Wave 3** (after `E1-3a/b`, `E1-4`, `E1-5a`) |
| **8** | **`E1-6`** | **Astra `xhigh` (Safe Vulkan QA & 90 s Video) → 4 Critics (`Opus 5.5`) → Neon (`>= 9/10` Taste + `grill-me`) → Opus Publish** | `tools/playcheck_e1.gd` on Safe **Vulkan Forward+** (VSync ON, `--save-path` isolated, 5 New Game ending routes, Restart/Continue round trips, 3× scene transition leak check, 1440p stills of all 3 rooms + 22:00 curfew + blackout + Reconciliation + Endings, 90 s H.264 video, `0` windows/activations/errors/leaks/fence timeouts) → 4 specialized 3D AI Gamer critics `PASS` → Neon `deus-ui-taste-review >= 9/10` + `grill-me-review` → live showcase on `https://redacted.exmachina/review/2026-12-18-slice-e1-evening1/`. | **Wave 4** |

---

## 5. Non-Negotiable Safety & Quality Gates

- **GPU Safety (macOS `WindowServer` Rule, 2026-12-14):** All logic/collision/UI/audio integration playchecks run strictly `--headless`. NEVER run `--disable-vsync` Metal stress benchmarks in the background. All background visual captures & videos use **`--rendering-driver vulkan` (VSync ON)** with immediate kill on any `timeout waiting for fence` and `0` visible windows/activations.
- **No Unit Tests Policy (`AGENTS.md` §14):** Use headless integration playchecks (`tools/check_evening1_logic.gd`, `tools/check_evening1_ui_audio.gd`, `tools/playcheck_e1.gd`), 4 specialized 3D AI Gamer critics, cross-family review, `deus-ui-taste-review >= 9/10`, and `grill-me-review`.
- **Zero Legacy Touch & Permissions:** `the-getaway/` stays untouched; no commit or push without Deus approval; Slice E0 tickets remain `In Review`; Slice E1 tickets move to `In Review` on completion and `Done` only after Deus verifies the committed build.
