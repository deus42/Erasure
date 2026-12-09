# REDACTED — Evening 1 Manual

*Current playable rules, controls, timings, and endings for Evening 1 (Case 01: Lot 041). Game spirit and references live in [docs/vision.md](vision.md); Case 01 story anchors live in [docs/concept/untagged.md](concept/untagged.md).*

## The job

You play an erased citizen in HIDZU-controlled Tokyo, 2036. Cameras display `UNTAGGED` (Case screen gloss: `UNTAGGED · Unregistered` / `UNTAGGED · Без запису`). An unnamed local automated bot on your pocket **Phone** (UK: **Телефон**) emits short tagged system logs (`[LOG]`, `[CLOCK]`, `[SYS]`, `[CAM]`, `[BIO]`, `[CHECK]`) and opens via `G` or by clicking the bottom-left lock-screen slip. New Game starts straight on the street at **20:30**.

1. **Accept Lira’s request.** Courier Ban Kenta (`brant` in save data) can lend you his name at the public delivery gate. Naila Putri knows the service route and logistics cameras. You can consult either or both. Ban leaves at `21:30`; Naila and the transit-stop commuter leave at `22:00` (deferred while mid-conversation).
2. **Record restart point.** Your first consultation with Ban or Naila—or approaching the gate, service entrance, or street camera terminal if you skipped both—snapshots the full run state (`time`, `position`, `Paranoia`, `contacts`, `abilities`, `facts`, and `map knowledge`) as the restart baseline.
3. **Enter the HIDZU Warehouse (Receiving Section).** Two street entrances lead into the separate warehouse interior:
   - **Public loading bay** (before `22:00`, signed in under Ban’s name at the gate).
   - **Service hatch** behind the guard booth (`21:00–24:00`; currently requires consulting Naila first — legacy flag tracked in [docs/vision.md](vision.md) §7 Q4).
4. **Recover Lot 041 inside the warehouse.**
   - A storekeeper patrols the floor on a `30 s` loop alongside one sweeping interior camera (`range 8.0`, `18 s` sweep). Use shelving racks for `Shift` cover or trip the west-wall **Breaker** (`E`/click: `8 s` blackout, `15 s` cooldown; disables the interior camera, dims exterior HIDZU receiving-bay facade light if you exit during blackout with a brief power-return flicker on restore, and lures the storekeeper to investigate with `?`).
   - Open the **Lot 041 cooler** directly in-world while `Clear` and unobserved (`E`/click). Your Paranoia tier when starting sets the latch duration.
   - Optionally inspect the east-wall **Cold Iron manifest desk** (instant recognition with Naila’s warning, or `5 min` to study; copying costs `5 min`).
   - Leave through the green **Emergency Exit** into the alley (exiting while observed or suspicious alerts the street patrol to search its near post for `8 s` and pulses alert cones for `30 s`) or return through the bay/service doors.
5. **Return and expose before midnight.**
   - Hand the sealed insulin case to Lira while `Clear` and unobserved to receive her paper clinic receipt.
   - Enter the upstairs **Safehouse** (`1` Rest, `2` Research, `3` Desk terminal · Reconcile Lot 041) and complete the **deductive reconciliation board**: match two discrepancy pairs (`1 of 2`, `2 of 2`) between Lira’s receipt and HIDZU’s shuffled extract, ignoring two agreeing decoy rows (`Cold chain · 2–8 °C`, `Dispatch · Bay 04`), plus an optional third Cold Iron link once the manifest is recognized or copied (copying adds Cold Iron to Lira’s debrief).
   - Press **Log discrepancy and expose** before `24:00`.

## Controls and tactical tools

- **Move and interact:** `WASD`, arrow keys, or direct ground click (smooth corner-sliding; no A* pathfinding). Clicking an NPC or interactable walks up and interacts on arrival; `E` interacts when close. Hardware devices (street camera terminal, warehouse breaker, Lot 041 cooler) activate directly in-world without modal wrappers.
- **`Shift` (toggle) — Sneak and Cover:** Slower walk (`2.0` vs `3.4`, with quieter footstep audio; guards do not hear footsteps). Cuts guard sight range from `6.4` to `4.8`, or `3.2` when **In cover** behind booths, kiosks, shelters, fences, café tables, or warehouse racks; multiplies concern buildup rate by `0.75` and enables alert recovery in cover.
- **`1` — Clear Umbrella (outdoors only):** Slows walking speed to `0.82×` and blocks the two overhead street logistics cameras from reading your face/tag while walking; auto-folds indoors, at the cooler/terminal, and in the safehouse. Living guards and the patrol drone **Needle** still see through it.
- **Overlays, audio, and accessibility:** `O` pauses for **Observation** (camera wiring, patrol timings, civic displays, manual pan/zoom); `J` or `C` opens **Case** (status, Paranoia, abilities, district schematic, timetable, facts, Civic Feed); `G` opens the **Phone** log; `H` toggles dialogue history; `1–9` picks dialogue answers; `M` toggles mute; `Esc` clears reconciliation selection, closes overlays, or opens the pause menu (which adds persisted `Master`, `Music`, and `World & FX` volume sliders; the opening `REDACTED` title screen stays slider-free). Procedural acoustics track the café (fading to a `22:00` shutter drop), warehouse chiller (cutting to silence during blackout and spinning back up on restore), open-umbrella rain patter and awning/shelter muffling, the `23:30` distant train pass, and high-Paranoia world muffling with a low pulse (leaving stealth alerts crisp on a dedicated unfiltered bus). Hotkeys match both `event.key` and `event.code` (EN/UK layout parity). Visual animations and weather effects respect `prefers-reduced-motion`.

## Time, access and pressure

The clock holds at **20:30** until you accept Lira’s job, then runs at **10×** during live exploration (`21` real minutes across the `210` world minutes to midnight, excluding pauses and action time costs). Windows open at the start minute and close when the end minute arrives (e.g., `21:00–22:00` is active from `21:00` through `21:59`).

| Time | What changes |
| --- | --- |
| **20:30** | Lira, Ban, Naila, the corner café (lit window, steam, seated guest), walking locals under umbrellas, stop queue, and the lit safehouse entrance door left of the vending machine are open. Lira’s briefing and each first contact talk cost `15 min` (`+10` Paranoia if directly observed). |
| **21:00** | Delivery gate, service hatch, and street camera terminal open. Signing in as Ban costs `10 min` while `Clear`; his pass holds across empty-handed crossings until you leave restricted ground with the box, or step off restricted ground after `22:00`. |
| **21:30** | Ban walks off the street (deferred while mid-conversation; an already learned protocol still works). Walking locals begin clearing off-frame at `21:45`; the seated café guest walks off at `21:50`. |
| **22:00** | Curfew starts. Naila and the transit-stop commuter walk off; the public gate and stop queue close; the corner café lowers physical shutters and goes dark (while the safehouse doorway stays warmly lit). The unarmed patrol drone **Needle** begins patrolling. Being outside the safehouse at `22:00` adds `+10` Paranoia. Service hatch and street terminal stay open. |
| **23:30** | Last-train announcement plays. |
| **24:00** | Ledger closes and the evening resolves. |

## Surveillance, cameras, and detection

- **Zones:** Public streets are lawful. The **loading apron** behind the gate barrier is restricted ground. Inside the warehouse, the floor is restricted except the **receiving vestibule** while signed in as Ban and empty-handed.
- **Cameras (3 total):**
  - **2 overhead street logistics cameras** (gate entry + sweeping loading apron on a `26 s` cycle): looped together for `15 s` once per attempt via the **street camera terminal** behind the guard booth while `Clear` and unobserved (`2 s` with Naila’s clue or `Terminal Craft`; `3.5 s` and `+5` Paranoia without).
  - **1 warehouse interior camera** (`range 8.0`, `18 s` sweep): shut off for `8 s` by flipping the **warehouse breaker** (also paused if a street camera loop is active).
- **Street patrol:** Repeats every `26 s` all evening. Each time it turns away from the service entrance, the service mouth has a `9 s` blind interval.
- **Recovery spots (alert cooldown):** Hold `Shift` in cover, stand inside the service-alley recess (out of the patrol’s line of sight or beyond its `6.4` sight range), or **blend in the transit-stop queue** (requires `Blend In` lit, unobserved, before `22:00`; breaks if seen).
- **Tampering and Ban’s trace:** `0.8` continuous seconds of a live camera seeing you open the cooler, carry the case, or use a terminal records tampering. Under Ban’s name, footage links the theft to his gate entry (identity pill turns red; Phone bot logs the choice; the HIDZU gate beacon shifts to a distinct double-pulse manual-audit cadence; a one-shot PA audit notice and matching Case Civic Feed entry appear). Break sight and hold at the street camera terminal (`Clear`, no guard watching) to **wipe** the footage (`2.5 s` with Naila’s clue or `Terminal Craft`; `4.5 s`, `5 min`, and `+12` Paranoia without). A wipe also loops the street cameras for `10 s` and stays available even after a normal loop. Completing a camera loop or footage wipe briefly glitches the street civic displays and guard-booth signage, emits a one-shot dry PA resync line, and updates the Case Civic Feed.
- **Systemic quarter reactions (presentation-only, zero stealth timing changes):** Under street alert (`Suspicious` / `Pursuit`) or an emergency-exit alert spill, active walking umbrella pedestrians hurry toward the nearest street exit edge and the red HIDZU gate beacon accelerates its pulse cadence (returning calmly once clear before `21:45`). At `On the edge` (`70+` Paranoia), nearby walking pedestrians briefly glance back toward the hero as they pass (respects `prefers-reduced-motion`).

| Detection state | Trigger | Effect and recovery |
| --- | --- | --- |
| **Clear** (`0`) | Default; lawful public walking or valid empty-handed Ban pass. | Walking untagged on restricted ground inside a live camera cone builds concern over `~4.45 s` (`~5.9 s` sneaking) with no exposure Paranoia during buildup. A guard spotting a breach builds concern over `2 s` (`~2.7 s` sneaking) and immediately ticks `+6` exposure Paranoia per completed second. Needle ignores you while Clear. |
| **Suspicious** (`1–65`, starts at `35`) | Concern fills, `0.8 s` camera tampering capture, or observed/alert emergency exit. | Patrol investigates last-known position; Needle dispatches after `22:00`; active confirmed exposure (guard, Needle, recorded tampering, or an untagged sighting by a live camera on restricted ground) adds `+6` Paranoia per completed second. Break sight and hold a recovery spot until search (`8 s`) + `3 s` recovery clears. |
| **Pursuit** (`> 65`, starts at `80`) | `1.25 s` confirmed exposure while Suspicious (including a live camera spotting an untagged figure on restricted ground), `1.4 s` close guard sight on untagged figure in restricted ground, or `2 s` Needle verification lock (`+15` Paranoia). | Adds `+22` Paranoia on start; active confirmed exposure continues ticking `+6` Paranoia per completed second; security searches last-known positions. Break sight and hold a recovery spot: after search expires (`8 s`), drops to Suspicious (`65`) after `4 s`, then Clear after `3 s`. First clean escape from pursuit relieves `10` Paranoia. |
| **Interception** | Guard reaches you during Pursuit. | Adds `+30` Paranoia and opens a short confrontation (see **Capture** below). |

## Paranoia, abilities, and recovery

Starting abilities (all **fragile**, lock at `Tense` `35+`): **Read People**, **Negotiate**, **Blend In**. Researchable in safehouse (`20 min` each while `Clear` and unobserved): **Steady Voice** from Ban’s protocol (**fragile**, locks at `35+`) and **Terminal Craft** from Naila’s map (**hardened**, stays lit at every tier). Reading Lira’s stakes while `Read People` is locked costs `5 min`.

| Paranoia | Tier | Cooler latch and effect |
| --- | --- | --- |
| `0–34` | **Calm · Спокій** | `3.5 s` latch. All held abilities lit; `Steady Voice` can bluff interception. |
| `35–69` | **Tense · Напруга** | `4.0 s` latch. Fragile abilities and calm bluff lock. |
| `70–99` | **On the edge · На межі** | `5.5 s` latch (trembling). Nearby bystanders/contacts glance back. Another `+30` shock ends the night. |
| `100` | **Breakdown · Зрив** | Plays the Breakdown ending. |

- **Safehouse Rest:** `20 min` while `Clear` and unobserved, relieves up to `30` Paranoia (disabled at `0` Paranoia or if crossing `24:00`).
- **Street grounding (once each per attempt):** Vending coffee and shrine each cost `10 min` and relieve up to `20` Paranoia; **Café terrace pause** (in-world, no modal dialogue) costs `5 min` and relieves up to `5` Paranoia while `Clear` and unobserved before `21:55` (`Shift` cover at the terrace tables stays available before and after `22:00`).

## Endings and replay

| Ending | Trigger and choices |
| --- | --- |
| **Success** | Log the Lot 041 discrepancy before `24:00`. End demo or stay in the quarter. Lira debrief priority: copied Cold Iron manifest > chase/interception > clean run. |
| **Bittersweet** | Midnight arrives after handoff to Lira, before reconciliation. Clinic gets its insulin. Restart from departure or end demo. |
| **Midnight** | Box is still in the Lot 041 cooler or still in your hands at `24:00`. Phone bot distinguishes the two. |
| **Capture** | At interception, a lit `Steady Voice` buys one `5 min` review. An unsupported breakaway costs `10 min` and `+30` Paranoia; a second breakaway ends in custody (incident report available). |
| **Breakdown** | Paranoia reaches `100`, including during interception. |

Every ending closes on its line from [docs/concept/untagged.md](concept/untagged.md) §6, then reports Ban’s next delivery (lost only if theft footage still points to his gate entry). Inside **Success** and **Bittersweet**, the Phone bot logs a playstyle summary (`traced_to_ban > chase > clean`) and prints whether any living human eyes witnessed the hero (excluding camera-only and Needle-only sightings). **Restart** restores the departure baseline; **Continue** resumes a version 3 autosave.
