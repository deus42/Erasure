---
status: MVP
type: system-specification
tags: [time, curfew, schedules, pause]
canonical: true
---

# Time, Curfew, and Authored Schedules

## 1. Player fantasy and purpose

Time creates a legible operation deadline and changes how the same city can be crossed. Time is one of the two Level 0 player resources; Paranoia is the other (`GDR-TIME-005`). The evening runs 18:30–24:00 and is never recovered. Every meaningful decision costs one of the two: safety is bought with time, time is bought with risk. A choice that costs neither is a design defect.

The evening has four stages, and each stage change is an event the player sees, hears, and plans around (`GDR-TIME-006`). Street boundaries at 21:00, 21:30, 22:00, and 23:30 make the accelerated clock felt through public behavior, sound, shutters, and light, while menus and conversations never punish the player for reading. This implements `GDR-TIME-001`, `GDR-TIME-002`, and `GDR-TIME-004` through `GDR-TIME-009` and consumes the approved population/display presentation in `GDR-CIV-002`, the bounded GET-205 mission-stage population in `GDR-CIV-003` (its counts are history, superseded by `GDR-SET-009`), the Block 1 street in `GDR-SET-009`, `GDR-SOC-003`, and `GDR-ART-015`.

## 2. Player-visible verbs

The player can:

- read the evening timeline: the current stage, the countdown to the next boundary, and the 24:00 route close;
- read each stage moment's "what changed" chips and hear the street PA announcements;
- read every action's cost as the time it ends, for example `15 min → 21:57 · 3 min before curfew`;
- choose a way in by time: the public check during the Delivery window with the courier's protocol, or the service gap from 22:00 with Naila's camera map (`GDR-TIME-007`, `GDR-MIS-011`);
- wait at the safehouse in explicit 30-minute increments;
- rest at the safehouse for recovery at a declared 30-minute cost (`GDR-TIME-009`);
- research at the safehouse at a declared 30-minute cost (`GDR-RPG-011`);
- inspect known schedule facts from contacts and the dossier;
- pause the simulation through dialogue, menus, character/dossier screens, observation, debrief, and failure overlays.

The player cannot freely scrub time, wait in unsafe public space through a hidden command, or reverse the clock.

## 3. Starting state and prerequisites

- Level 0 begins at `18:30` inside the outdoor safehouse boundary.
- The evening has four stages: Evening `18:30–21:00`, Delivery window `21:00–22:00`, Curfew `22:00–23:30`, Last train `23:30–24:00`; `24:00` ends the route (`GDR-TIME-006`).
- Curfew begins at `22:00`.
- Midnight (`24:00`) is the hard operation deadline.
- Normal exploration advances world time at `30×` real time: one world minute every two real seconds.
- The safehouse exposes explicit Wait and Rest actions.
- Schedule-sensitive world contexts and NPC states are authored against the shared world clock.
- Idempotent street boundaries are fixed at `21:00`, `21:30`, `22:00`, and `23:30`.

## 4. Complete happy-path behavior

1. The opening presents the evening timeline with the current stage and the countdown to the next boundary, and tells the player that curfew begins at 22:00 and outbound validation must occur before midnight.
2. After Lira’s briefing, the player prepares with at least one of the two contacts (`GDR-MIS-011`); a first conversation costs 15 world minutes. The courier stays until 21:30 and Naila until 22:00 (`GDR-TIME-007`). At `18:45`, the transit shelter/public queue, delivery activity, and nearby restaurant edge make the public timing visibly inhabited.
3. If the player prefers the curfew route, they can return to or remain at the safehouse and advance time deliberately.
4. At 20:30 and 20:50 the street PA announces the Delivery window. At 21:00 its stage moment plays and the public gate check opens until 22:00, only with the courier's protocol. At 21:00 and 21:30, announcements, shutters, crowds, screens, and sound begin the authored wind-down; at 21:30 the courier leaves with his last delivery. After `21:30`, the same public corner visibly contrasts with its `18:45` state without changing geometry or camera. At 22:00 the Curfew stage moment plays: curfew schedules and lighting take effect, the café and the public gate close, Naila has gone, the service gap and camera terminal open to a player holding Naila's camera map, the patrol circuit tightens from 90 s to 60 s, Needle goes on patrol, and a protagonist outside the safehouse gains `+5` Paranoia once (`GDR-PAR-010`). At 23:30 the Last train stage moment plays: the stop queue leaves, nowhere remains to blend, and the last-train/deadline cadence makes the remaining margin legible.
5. The mission clock continues during active exploration and pauses whenever a declared pause owner is active. A committed action jumps the clock forward by its declared cost.
6. The player returns the medkits to Lira, whose debrief scene follows, and validates the outbound route at the safehouse before midnight (`GDR-MIS-009`, `GDR-MIS-012`).
7. The demo end card occurs while simulation is paused and does not consume mission time.

## 5. State model and transitions

`WorldClockState` contains:

- current authored minute;
- phase: `dusk | blue-hour | curfew`;
- `curfewActive`;
- `deadlineReached`;
- active pause-owner set;
- authored schedule-state identifiers;
- last processed schedule boundary.

The four stages live in the existing street-stage module; no second stage module exists (`docs/specs/block-1/F0-core-time-and-paranoia.md` §4): Evening is `evening`; Delivery window is `wind-down-first` and `wind-down-second`; Curfew is `curfew`; Last train is `last-train`.

| Boundary | State effect |
|---|---|
| 18:30 | New run begins in the Evening stage; dusk schedules active. |
| 20:00 | Blue-hour environment assets become authoritative after their complete set is ready; the prior dusk set crossfades out over 750 ms. No stage moment. |
| 21:00 | Delivery window begins with its stage moment; the public gate check opens. First PA/wind-down event and early shutter/crowd/sound changes fire once. |
| 21:30 | The courier leaves. Second street wind-down step and route/civilian schedule changes fire once. No stage moment. |
| 22:00 | Curfew begins with its stage moment; curfew schedules, announcement, and aligned lighting state fire once. The curfew-onset Paranoia event fires once if the protagonist is outside the safehouse. |
| 23:30 | Last train begins with its stage moment; last-train/deadline street cadence and final civilian/service schedule step fire once. |
| 24:00 | The route closes. Without the Lira hand-in the run fails as `failure.deadline`; with the hand-in but without validation it ends in the separate bittersweet ending, not a failure (`GDR-MIS-012`). |

Pause ownership is additive. Time and autonomous simulation resume only when all pause owners release their reason. A stage moment holds the `stage` pause owner from the crossing until it closes.

Boundary history is persisted and restored. Advancing across a boundary, pausing on it, or hydrating on either side cannot fire that boundary more than once for the same attempt state.

Stage moments, PA announcements, and George's stage lines detect boundaries by minute crossing (`GDR-TIME-006`): the interface remembers the last minute it saw and treats a boundary as crossed when `last < boundary ≤ current`, so a time jump inside an action never loses one. On New Game and Continue the last-seen minute equals the current minute, so nothing replays on load. Clock events, the save format, and `processedBoundaryIds` do not change.

## 6. Rules and tuning values

- Normal exploration rate: `30×` (`LEVEL0_TIME_SCALE = 30`).
- Time runs `18:30–24:00`, 330 world minutes, and is never recovered. Paranoia `0–100` rises with risk and falls only by spending time (`GDR-TIME-005`).
- Exchange rule (`GDR-TIME-005`): safety is bought with time, time is bought with risk. Every meaningful decision has both prices; a decision that costs neither time nor Paranoia is a design defect and is reported to the requester. The decision table (F0 §3):

| Decision | Fast and risky | Slow and safe |
|---|---|---|
| Talking to a contact | Talk in view: 15 min, `+5` | Lead them into shadow: 15 min plus the walk, `0` |
| Way in | Public: only 21:00–22:00, a 10-minute check in view of the post | Service: only after 22:00, outside during curfew `+5`, the drone |
| Patrol ahead | Pass now: `+2` per second in the restricted zone | Wait behind cover: minutes |
| Interception | Break away: 10 min, `+20` | Talk: 5 min, needs Steady Voice, once per evening |
| High Paranoia | Continue with the abilities locked | Safehouse rest: 30 min, `−15` |
| Preparation | One contact, then go | Both contacts and two research options: `+60` min and more abilities |

- Action costs jump the clock: a first contact conversation `15` world minutes and the public check `10` (`GDR-MIS-011`); research `30` (`GDR-RPG-011`); Rest `30` (`GDR-TIME-009`); each grounding action `10` (`GDR-PAR-006`); a forced breakaway `10` (`GDR-PAR-010`).
- Systems timetable (`GDR-TIME-007`). Stage availability is data, implemented as one table rather than per-file conditions:

| Who or what | Evening 18:30–21:00 | Delivery window 21:00–22:00 | Curfew 22:00–23:30 | Last train 23:30–24:00 |
|---|---|---|---|---|
| Lira, corner by the crossing | Present | Present | Present | Present |
| The courier, service entrance | Present | Until 21:30 | Gone | Gone |
| Naila, stop board | Present | Present | Gone | Gone |
| Café blending | Open | Open | Closed | Closed |
| Stop-queue blending | Open | Open | Open | Gone |
| HIDZU post: public check | Closed | Open, needs the courier's protocol | Closed | Closed |
| Service gap and camera terminal | Not visible | Not visible | Open, needs Naila's camera map | Open, needs Naila's camera map |
| Patrol: circuit of the yard | 90 s | 90 s | 60 s | 60 s |
| Needle drone | Absent | Absent | Present | Present |
| Safehouse: rest, research | Available | Available | Available | Available |

- A contact who leaves walks away in the world: the courier wheels his trolley around the corner; Naila walks to the stop and disappears behind it. Facts learned from them earlier remain (`GDR-TIME-007`).
- Stage moments play only at 21:00, 22:00, and 23:30; 20:00 and 21:30 have none, and 24:00 plays the ending instead (`GDR-TIME-006`). A moment pauses the simulation, sounds a chime, and shows a full-width banner with time, name, a Japanese line, and "what changed" chips. Input is ignored for the first 2.5 s, any key or a click then closes it, and it closes itself at 6 s. Esc only dismisses it and never opens the menu.
- If dialogue, a safehouse confirmation, the Character panel, the menu, or the Bible is open at the crossing, the moment waits and shows as soon as the last of them closes. Several boundaries crossed in one jump play in order, earliest first.
- Street PA announcements run 30 and 10 world minutes before each boundary and at it: 20:30, 20:50, 21:00, 21:30, 21:50, 22:00, 23:00, 23:20, 23:30, 23:50, in the game language plus Japanese (`GDR-TIME-006`). One time jump shows at most one announcement: the latest crossed, provided it is not earlier than the latest crossed boundary. Example: Rest from 21:45 to 22:15 crosses 21:50 and 22:00 and shows only 22:00.
- George's stage lines each hold for 10 world minutes or until a newer line; one time jump shows only the latest. From Shaken, George keeps only the first sentence (`GDR-PAR-011`).
- A tick accelerates through the last 10 world minutes (20 real seconds) before 21:00, 22:00, 23:30, and 24:00: the interval falls linearly from 1000 ms to 250 ms and the volume rises from 0.15 to 0.45; the chime cuts it off (`GDR-TIME-006`).
- Safehouse Wait step: `30` in-world minutes, confirmation required (`GDR-TIME-009`).
- Safehouse Rest: `30` in-world minutes, Paranoia `−15`, clamped at `0` (`GDR-TIME-009`).
- Each grounding action advances exactly `10` world minutes and removes `10` Paranoia once per attempt.
- Dialogue, menus, Character screen, dossier, observation, debrief, mission completion, mission failure, stage moments, and Restart Attempt confirmation pause both clock and autonomous simulation. Reading is free; a committed action's declared cost applies as a clock jump.
- Curfew onset while the protagonist is outside the safehouse adds `+5` Paranoia once (`GDR-PAR-010`); curfew adds no Paranoia over time.
- Curfew changes authored schedules and legal/social context; it does not make every outdoor tile instantly hostile.
- The midnight check evaluates the Lira hand-in and validation state at the boundary and selects `failure.deadline` or the bittersweet ending (`GDR-MIS-012`); George names the exact cause.
- Transition art uses aligned dusk, blue-hour, and curfew Cycles-baked asset sets from one immutable geometry/camera registration; it cannot swap building geometry or interaction anchors.
- Blue hour prefetches at 19:50 and curfew at 21:50. At the 20:00 and 22:00 phase boundaries, the prior complete set remains visible until the target set is complete, then crossfades over 750 ms.
- A direct wait/jump loads the actual target phase rather than replaying skipped art states. Restart Attempt or hydration rewind may request an earlier phase. Stale or failed loads never display partial layers, advance time, or alter schedule state.
- Route windows are the systems timetable of `GDR-TIME-007`; the four street boundaries are approved and fixed.
- Balance targets (`GDR-TIME-008`, resolving `OPEN-TIME-001`): the demo lasts about 20 minutes. A careful public run ends 23:00–23:15 with Paranoia 15–30 and a peak under 40; a careful service run ends 23:25–23:45 with Paranoia 25–40; a sloppy run (both contacts, both research options, chase, interception, breakaway, rest) ends 23:45–23:59 with a peak of 60–80; a second unsupported breakaway is capture. These four runs are automated reducer tests built from the frozen model `docs/specs/block-1/tools/balance_model.py`, which only the requester changes.

## 7. Inputs from other systems

- [[44 Safehouse, Save & Restart Attempt]] owns Wait, Rest, `OperationAttemptBaseline`, and transit-validation access.
- [[70 Stealth]] consumes public/blending context schedules and curfew state.
- [[42 Surveillance, Security & Civilian Behavior]] consumes schedule states without owning the clock.
- [[46 Facts, Dossier, Minimap & Terminals]] supplies deadline-relevant completion state and known timing facts.
- [[90 Dialogue]] and all overlays acquire and release pause ownership; dialogue shows each answer's time cost in the format of §9.
- [[92 Character, Covers, Abilities & Research]] owns research options and their 30-minute cost.
- [[45 HUD & Information Architecture]] owns the geometry of the evening timeline, countdown, stage moment, and PA strip; [[49 Audio]] owns the chime, tick, and heartbeat sounds.
- [[30 Art Direction (MVP)]] defines aligned visual states and motivated light behavior.

## 8. Effects on other systems

- The stage selects the open way in: the public check only during the Delivery window with the courier's protocol; the service gap and camera terminal only from 22:00 with Naila's camera map (`GDR-TIME-007`, `GDR-MIS-011`).
- Schedule boundaries activate or deactivate specific blending contexts, public activities, service access, contact availability, and surveillance behaviors exactly as the systems timetable states.
- The 22:00 boundary sends [[60 Paranoia]] the one curfew-onset event when the protagonist is outside the safehouse (`GDR-PAR-010`).
- Deadline proximity changes the current step, George's stage lines, PA announcements, and the countdown.
- Boundaries update route/civilian schedules and the spatial ambience at the Transit Road restaurant, Market Ring workshop, and safehouse-side apartment.
- Wait and Rest affect available mission time and are recorded in the deterministic world-clock event log; the outcome ledger retains only the final timing classification and deadline result.
- The final deadline determines the midnight outcome independently of Paranoia.

## 9. UI, world, audio, and George feedback

- The clock is spatial through a few repeated civic anchors with stable jobs: the transit/bus-shelter departures board owns service/time, the pedestrian verification display owns procedure/verdict/manual review, one Hidzu advisory screen owns sector-scoped notices, and visible public clocks plus the last-train cadence reinforce time. Anchors stay sparse: the city is never an oversized HUD, and the strongest reading is passing the same display twice.

- An evening timeline at the top centre replaces the corner clock (`GDR-TIME-006`, `GDR-UI-008`). Its four segments are proportional to their minutes (150, 60, 90, 30) and carry short labels: Evening, Deliveries, Curfew, Last train (UK: Вечір, Доставки, Комендантська, Потяг). Past stages are dim, the current stage amber, future stages grey, and 24:00 red; a white line marks now.
- A countdown sits right of the timeline: "{Next} in" and a large "{N} min". With more than 10 minutes to the next boundary it is amber and static; at 10 minutes or less it is amber and pulses once per second; in the Last train stage it is red and reads "Route closes in {N} min".
- HUD/UI amber marks only time, the current step, and action cost (`GDR-UI-007`). Environment amber remains confined to visible windows, entrances, and lamp falloff under `GDR-ART-012`; red is reserved for danger and the 24:00 route close, not the normal clock.
- Every action cost sits right of its answer or button, in amber, and says when the action ends (F0 §6):

| Case | EN | UK |
|---|---|---|
| More than 15 min to the next boundary | `{cost} min → {HH:MM}` | `{cost} хв → {HH:MM}` |
| 15 min or less | `{cost} min → {HH:MM} · {N} min before {next}` | `{cost} хв → {HH:MM} · {N} хв до {nextGen}` |
| Crosses the boundary | `{cost} min → {HH:MM} · after {next} starts` | `{cost} хв → {HH:MM} · після початку {nextGen}` |

| Boundary | `{next}` | `{nextGen}` |
|---|---|---|
| 21:00 | deliveries | доставок |
| 22:00 | curfew | комендантської |
| 23:30 | the last train | останнього потяга |
| 24:00 | reconciliation | звірки |

- Cost example: `15 min → 21:57 · 3 min before curfew` / `15 хв → 21:57 · 3 хв до комендантської`.
- A stage moment runs on real milliseconds from the crossing: at 0 the chime sounds, a dim layer `rgba(0,0,0,.66)` fades in over 300 ms, and the banner slides in over 300 ms (`translateY(12px) → 0`, opacity 0 → 1) with time, name, Japanese line, and chips together; from 0 to 2500 ms input is captured and ignored; at 2500 ms the hint "Any key — continue" fades in over 200 ms; at 6000 ms the moment closes itself; on close the banner and dim layer leave over 300 ms, the `stage` pause is released, and the PA announcement and George line for that boundary follow.
- PA announcements are blue, the voice of the system rather than a screen; cyan stays with George and city screens. The game-language line comes first and the Japanese line second, smaller, as on real boards.
- Safehouse Wait and Rest previews state the resulting time and recovery before confirmation.
- The world crossfades aligned authored lighting states over 750 ms without moving geometry, showing a partial set, or causing a visible pop.
- 21:00, 21:30, 22:00, and 23:30 each have one distinct readable street change; 22:00 remains the curfew transition.
- At `18:45`, the transit shelter/public queue and delivery edge are visibly populated within authored capacity. After `21:30`, the same-camera corner shows departures, thinning queue/service activity, and changed screens without changing environment geometry or baking people into the plate.
- History, superseded by `GDR-SET-009`: GET-205 v6 replaced random ambient allocation with the fixed three-person transit group and two seated café patrons at the reference-native plan anchors. The transit group follows the existing populated/wind-down/inactive schedule and alone may support `blend.public_queue`; café patrons are presentation-only, and the absent delivery group keeps `blend.delivery_activity` unavailable. GET-208/T10 owns broader group behavior and delivery-population acceptance. Environment-state transitions never bake, duplicate, or leave behind people.
- Block 1 stages a quiet evening with six to eight people in view, each with a place and a job (`GDR-SET-009`). Blending follows the systems timetable rather than the GET-205 schedule above: café blending until 22:00 and stop-queue blending until 23:30 (`GDR-TIME-007`). Exact counts per stage remain `OPEN-CIV-001`.
- George speaks the stage lines of §11 at their authored minutes and does not repeat every minute or create a false emergency when the player is safe.
- A paused screen visibly indicates that time is stopped when ambiguity would otherwise matter.

## 10. Failure, recovery, and Restart Attempt behavior

- Reaching midnight without returning the medkits to Lira causes `failure.deadline`. Medicine returned but validation missed is the separate bittersweet ending, not a failure (`GDR-MIS-012`).
- The midnight failure plays a short authored scene in which George names the exact cause; it never claims capture and offers "Restart from departure · HH:MM" (`GDR-MIS-012`, `GDR-SAFE-002`).
- Time spent after departure is discarded on Restart Attempt; `OperationAttemptBaseline` restores the exact departure time, preparation state, and boundary history.
- Safehouse Wait and Rest never bypass confirmation and never silently cross midnight. If the requested action would cross the deadline, the UI warns and requires confirmation or blocks it when completion is already impossible.
- Paused reading time cannot cause a schedule boundary, pursuit movement, or failure.

## 11. Content-authoring requirements

- Author schedule states for Lira, Naila, the courier Ban (`GDR-SET-010`), civilian groups, service activity, security, cameras, Needle availability, hiding/blending contexts, terminals, and public screens at all four boundaries, as data matching the systems timetable of §6. `blend.public_queue` uses the shelter's exact two seated plus one standing capacity and cannot remain active after its declared schedule closes. GET-205 displayed only that fixed transit group plus two seated café patrons (history, counts superseded by `GDR-SET-009`); it exposes explicit absent-population unavailability for `blend.delivery_activity` until GET-208 authors the delivery group.
- Author all four street moments and deadline warnings with equivalent English/Ukrainian semantics.
- Courier name: every text that names the courier uses one substitution set in one place: `{courier}` — EN "Ban", UK nominative "Бан"; `{courierGen}` — UK genitive "Бана" (`GDR-SET-010`). The courier is a man ("his", "він").
- Stage moment banners (`GDR-TIME-006`; F0 §5):

| Boundary | Name EN / UK | Japanese line |
|---|---|---|
| 21:00 | Delivery window / Вікно доставок | 配送受付を開始しました |
| 22:00 | Curfew / Комендантська година | 夜間外出制限のお知らせ |
| 23:30 | Last train / Останній потяг | 終電が発車します |

- Stage moment chips. Plain chips use the `--ui-line` border, blue chips `--ui-blue`, red chips `--ui-danger`:

| Boundary | EN | UK | Colour | Condition |
|---|---|---|---|---|
| 21:00 | Gate accepts deliveries until 22:00 | Пост приймає доставки до 22:00 | Blue | Always |
| 21:00 | Needs {courier}'s protocol | Потрібен протокол {courierGen} | Plain | Courier not consulted |
| 21:00 | {courier} leaves at 21:30 | {courier} піде о 21:30 | Plain | Courier not consulted |
| 22:00 | Café closes | Кафе зачиняється | Plain | Always |
| 22:00 | Public gate closed | Публічний пост зачинено | Plain | Always |
| 22:00 | Service door opens | Службові двері відкрито | Blue | Naila consulted |
| 22:00 | Service door opens · needs Naila | Службові двері відкрито · потрібна Найла | Plain | Naila not consulted |
| 22:00 | Needle drone on patrol | Дрон Needle патрулює | Red | Always |
| 22:00 | Outside now: +5 Paranoia | Ви надворі: +5 до параної | Blue | Protagonist outside the safehouse |
| 23:30 | Stop queue gone | Черги на зупинці немає | Plain | Always |
| 23:30 | Nowhere to blend | Ніде розчинитися | Plain | Always |
| 23:30 | Route closes at 24:00 | Маршрут закриється о 24:00 | Red | Always |

- Street PA announcements (`GDR-TIME-006`; F0 §6):

| Minute | EN | UK | JA |
|---|---|---|---|
| 20:30 | Public delivery processing opens at 21:00. | Публічний прийом доставок відкриється о 21:00. | 公共配送の受付は21時からです。 |
| 20:50 | Public delivery processing opens in 10 minutes. | Публічний прийом доставок відкриється за 10 хвилин. | 配送受付の開始まであと10分です。 |
| 21:00 | Public delivery processing is open until 22:00. | Публічний прийом доставок відкрито до 22:00. | 公共配送の受付を開始しました。受付は22時までです。 |
| 21:30 | Public delivery processing closes in 30 minutes. | Публічний прийом доставок закриється за 30 хвилин. | 配送受付の終了まであと30分です。 |
| 21:50 | Curfew begins in 10 minutes. Please complete your journey. Thank you for being verifiable. | Комендантська година почнеться за 10 хвилин. Будь ласка, завершіть поїздку. Дякуємо, що ви доступні для перевірки. | 夜間外出制限まであと10分です。移動を完了してください。 |
| 22:00 | Curfew is now in effect. | Комендантська година діє. | 夜間外出制限が始まりました。 |
| 23:00 | The final service departs in 30 minutes. | Останній потяг відправляється за 30 хвилин. | 終電の発車まであと30分です。 |
| 23:20 | The final service departs in 10 minutes. | Останній потяг відправляється за 10 хвилин. | 終電の発車まであと10分です。 |
| 23:30 | The final service is departing. Route reconciliation at midnight. | Останній потяг відправляється. Звірка маршрутів опівночі. | 終電が発車します。ルート照合は午前0時です。 |
| 23:50 | Route reconciliation in 10 minutes. | Звірка маршрутів за 10 хвилин. | ルート照合まであと10分です。 |

- George's stage lines (cyan, in the dock; F0 §6):

| Minute | Condition | EN | UK |
|---|---|---|---|
| 20:30 | Courier not consulted | Half an hour until deliveries open. {courier} is the one who knows how they work. | Пів години до відкриття доставок. Як вони влаштовані, знає {courier}. |
| 20:50 | Always | Ten minutes until the gate takes deliveries. | Десять хвилин — і пост почне приймати доставки. |
| 21:00 | Courier not consulted | The gate takes deliveries until ten. Without {courier}'s protocol, it takes nothing from us. | Пост приймає доставки до десятої. Без протоколу {courierGen} нас він не прийме. |
| 21:30 | Courier not consulted | {courier} just took his last delivery out. If we needed him, that was him leaving. | {courier} щойно вивіз останню доставку. Якщо він був нам потрібен — це він пішов. |
| 21:50 | Neither courier nor Naila consulted | Neither {courier} nor Naila. Without one of them, there is no way in tonight. | Ні {courierGen}, ні Найли. Без когось із них сьогодні всередину не потрапимо. |
| 21:50 | Otherwise | Ten minutes to curfew. The café is stacking chairs. | Десять хвилин до комендантської. Кафе вже складає стільці. |
| 22:00 | Protagonist outside the safehouse | We're outside after curfew. That's +5, and the drone is up. | Ми надворі після комендантської. Це +5, і дрон уже в небі. |
| 23:00 | Always | Thirty minutes to the last train. | Тридцять хвилин до останнього потяга. |
| 23:20 | Always | Ten minutes to the last train. After that the stop is a bench with cameras. | Десять хвилин до останнього потяга. Потім зупинка — це лавка з камерами. |
| 23:50 | Always | Ten minutes. The route closes at midnight, with or without us. | Десять хвилин. Маршрут закриється опівночі — з нами чи без нас. |

- When a time jump inside an action crosses 22:00 (before the jump earlier than 22:00, after it 22:02 or later), George's line after the moment is "Curfew started at 22:00 while we were busy." / "Комендантська почалася о 22:00, поки ми були зайняті." instead of the usual 22:00 line.
- Author distinct dusk, blue-hour, and curfew ambience and lighting layers aligned to the same layout and camera. Environment color comes from those authored states rather than a multiplicative full-city tint.
- GET-205 first authors identical-camera people-free environment layers plus separately rendered mission-stage actors: the fixed transit group, café patrons, public guard, and Needle. It records the transit context's active/occupied/closing/inactive states and the delivery context's absent-population state. GET-208/T10 later adds the delivery group, broader reactions/behavior, and complete populated-versus-wind-down acceptance plus the three display-role payloads.
- Author safehouse Wait/Rest copy with resulting time and recovery values.
- Author deterministic world-clock event IDs for waiting, resting, both grounding actions, 21:00, 21:30, 22:00, 23:30, and deadline crossing. `Level0OutcomeLedger` records only final primary timing and any `failure.deadline` result; it does not duplicate the full clock log.

## 12. Edge cases and prohibited shortcuts

- No background simulation while reading, choosing dialogue, selecting research, observing, or viewing a failure/debrief overlay.
- No real-world wall-clock dependence; all mission timing uses deterministic world-clock state.
- No curfew Paranoia beyond the single `+5` onset event outside the safehouse.
- No unannounced time skips, automatic operation launch, or forced curfew transition for dramatic convenience.
- No duplicate boundary event after pause, autosave, hydration, or Restart Attempt restoration.
- No stage moment, PA announcement, or George stage line lost because a time jump crossed its boundary inside an action; no more than one PA announcement and one George stage line per time jump.
- No menu opened by Esc during a stage moment; Esc only dismisses it.
- No decision that costs neither time nor Paranoia (`GDR-TIME-005`).
- No full sandbox calendar, shop hours, day rollover, fatigue, sleep cycle, hunger, or survival clock in Level 0.
- No supernatural night events, night-vision combat layer, or darkness that makes truthful camera geometry unreadable.

## 13. Removed behavior

Removed: accelerated full-day showcase, a briefing action that automatically jumps to curfew, daylight fixed only to setup, free-running simulation behind overlays, survival/fatigue recovery, shop calendars, missed-window day loops, general criminal-night difficulty, and passive curfew stress.

- Superseded by `GDR-TIME-009`: safehouse Rest removing `40` Paranoia (`GDR-TIME-003`).
- Superseded by `GDR-PAR-010`: the `GDR-PAR-004` rule that curfew causes no Paranoia change.
- Replaced by `GDR-TIME-006`: the corner clock readout (`HH:MM`, curfew state, and the deadline only when relevant) and boundary changes shown only as pop-up lines.
- Replaced by `GDR-MIS-012`: treating medicine returned to Lira but not validated by midnight as a failure, and a midnight failure overlay that lists unfinished requirements.
- Replaced by `GDR-UI-007`: HUD amber for objective urgency and curfew state; amber now marks only time, the current step, and action cost.

## 14. Post-MVP extensions

Post-MVP may add longer authored schedules, indoor schedule changes, additional days, travel windows, and more complex public activity. A full sandbox economy/calendar or survival simulation is not implied by this postponement.

## 15. Human-play acceptance examples

1. A first-time player begins at 18:30, reads the evening timeline and countdown, understands curfew and midnight without opening debug tools, and chooses a timing intentionally.
2. Dialogue is left open for several real minutes; world time, camera sweep, and drone position remain unchanged.
3. The player waits twice at the safehouse and sees exactly one hour advance with the correct schedule update.
4. Cross 21:00, 21:30, 22:00, and 23:30 around pause/save restoration; each public/activity/sound/light change fires exactly once without moving buildings or objectives.
5. Rest previews and applies 30 minutes and 15 Paranoia recovery exactly once.
6. A midnight without the Lira hand-in plays the failure scene with George naming the cause and Restart from departure restores the departure clock; a midnight with the hand-in but without validation plays the bittersweet ending.
7. Each stage moment at 21:00, 22:00, and 23:30 pauses the world, ignores input for 2.5 s, closes on any key or by itself at 6 s, and Esc never opens the menu. Rest from 21:45 to 22:15 plays the 22:00 moment once, then only the 22:00 PA announcement and George's "Curfew started at 22:00 while we were busy." line.
8. The courier wheels his trolley around the corner at 21:30 and Naila leaves at 22:00; facts learned from them earlier remain. At 22:00 the café closes, the public check is closed, and Needle is on patrol; at 23:30 the stop queue is gone.
9. Every action cost shows its arrival time, for example `15 min → 21:57 · 3 min before curfew`.
10. The four balance runs of `GDR-TIME-008` pass as automated reducer tests (F0 §9):

| Run | Events | Target end | Target Paranoia |
|---|---|---|---|
| Careful public | Lira → the courier in view → research Steady Voice → departure 20:30 → check 21:10 → locker (3 s in the zone) → back during curfew → Needle → Lira → validation | 23:00–23:15 | End 15–30, peak below 40 |
| Careful service | Lira → Naila in view → research Terminal Craft → wait → departure 21:45 → camera loop 22:10 → locker, pursuit, 4 s in the zone → hiding → Needle → Lira → validation | 23:25–23:45 | End 25–40 |
| Sloppy | Both contacts in view → two research options → check 21:50 → locker (6 s in the zone) → pursuit → interception → breakaway → hiding → Needle → rest → Lira → validation | 23:45–23:59 | Peak 60–80 |
| Reckless | As sloppy, plus a second pursuit with a breakaway attempt | Failure: captured | — |

11. During GET-205, compare the same public-corner camera across environment states and prove the exact three-person transit group and two-person café group remain runtime-owned, nonstacked, capacity-honest, and correctly wind down; `blend.public_queue` follows actual occupancy and `blend.delivery_activity` remains unavailable. During GET-208/T10 acceptance, repeat it with the authored delivery group and broader behavior while display roles remain stable.

## 16. Owning Linear ticket

- Primary infrastructure: `T3` (`GET-203`) — Level 0 runtime and shared outdoor-layout contract.
- Mission integration: `T10` (`GET-210`) and `T10A` (`GET-214`) — clock moments, route/civilian schedules, grounding time costs, audio, onboarding, and end-to-end acceptance.
- Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-V2a` (GET-219) — evening timeline, countdown, stage moments, PA strip, and minute-crossing detection; `B1-V2b` (GET-220) — George's stage lines in the dock and action cost in the safehouse; `B1-V4` (GET-225) — action cost in the dialogue window; `B1-A1` (deferred last, no registered key) — chime and tick; `B1-Y1` (GET-224) — exchange rule, action costs, systems timetable as data, and the balance tests; `B1-Y2` (approved spec only, no registered key) — the street by stage: contacts leaving, café shutters, light, stop queue, Needle, and the 90/60 s patrol; `B1-E1` (GET-230) — the 24:00 route close and its endings; `B1-C0` (approved cast spec under GET-217) — the courier's Japanese name.
- Canonical decisions: `GDR-TIME-001`, `GDR-TIME-002`, `GDR-TIME-004` through `GDR-TIME-009`, `GDR-MIS-006`, `GDR-MIS-009`, `GDR-MIS-011`, `GDR-MIS-012`, `GDR-PAR-006`, `GDR-PAR-010`, `GDR-SET-009`, and `GDR-AUD-002` in [[12 Game Design Decision Register]]. `GDR-TIME-003` and `GDR-PAR-004` are superseded (§13).
