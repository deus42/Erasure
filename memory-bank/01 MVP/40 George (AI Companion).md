---
status: MVP
type: companion
canonical: true
---

# George (AI Companion)

## 1. Player fantasy and purpose

George is a private, persistent AI companion who helps the protagonist think under surveillance. His canonical embodiment is the recovered non-human orb the player recognizes across the world and HUD. He should feel present, useful, fallible in the honest sense of lacking information, and emotionally familiar—not like a quest tooltip, generic holographic person, omniscient narrator, free-text chatbot, or autonomous agent.

His fantasy is shared cognition, not delegated play. The protagonist still notices, chooses, moves, speaks, and acts. George helps organize what the protagonist has already perceived or learned, calls attention to a verified contradiction, and gives uncertainty a clear voice. His most important line is sometimes “I do not know,” because the player must be able to trust everything else he says.

His idiom is precise, honest, and a little dry (`GDR-DLG-004`): “I know where the camera looked. I don't know what it inferred.” He comments after a scene, in his cyan lane, and stays silent inside another character's scene.

## 2. Player-visible verbs

Ask an authored contextual question; request current objective; review verified facts; compare known route risks; ask why an action is blocked; acknowledge curfew/deadline warning; read George's stage line after a stage boundary; open the dossier through `What do I know?`; inspect George's current observation.

The player can also ignore George. Prompts are optional support and cannot become mandatory dialogue gates, hidden tutorials, or the only way to understand a critical action.

## 3. Starting state and prerequisites

George is available from the safehouse opening. The player perceives him through the George lane of the four-lane dock (`GDR-UI-008`) and a floating near-character AR orb. The orb form is approved and not provisional. His exact hardware/origin and exposure model remain `OPEN-NAR-009`; that open item may not change the orb identity or be used to invent an implant, cloud service, broader network access, human face, bust, or body.

## 4. Complete happy-path behavior

George introduces immediate controls, the Miami/father/Cold Iron goal, and Lira without explaining the whole setting or claiming that Hidzu Corporation already suspects the protagonist. He summarizes facts after the scenes with Lira, Naila, and the courier, never inside them; distinguishes known and unknown camera risk; speaks the stage lines of `GDR-TIME-006` as boundaries approach and pass; explains terminal/hiding failures; interprets the optional manifest only after recognition; supports return/transit; reads the departure plan back before confirmation; names the exact cause in a failure scene; and gives the one George line of the demo end card (`GDR-MIS-012`).

Example: after Naila identifies the connected terminal, George may say that the known terminal controls the logistics approach group and that OpSec still matters. Without that fact, he may identify a physically discovered terminal and admit that its network relationship is unknown. After a traced loop, he may explain the successful local effect and the recorded trace; he cannot pretend the failure did not happen or recommend a route he has not learned.

## 5. State model and transitions

George presentation states:

- `quiet` — avatar present, no urgent line and no hidden gameplay meaning;
- `context` — one authored observation/prompt tied to current beat;
- `warning` — curfew, deadline, network escalation, or invalid action;
- `insufficient` — explicitly lacks verified information;
- `debrief` — summarizes outcome ledger facts.

World state never changes merely because George changes presentation state.

The lane shows one line. A stage line from `GDR-TIME-006` takes priority; otherwise the current feedback line shows. A stage line holds for 10 world minutes or until a newer line. If one time jump crosses several stage-line times, only the latest line shows. At Shaken and above George's stage lines keep only their first sentence; no other George line is shortened (`GDR-PAR-011`).

All five states preserve the same orb silhouette and visual grammar. `quiet` uses the least motion and intensity; `context` adds one restrained core/ring emphasis; `warning` is sharper but never strobes or becomes a danger marker; `insufficient` visibly settles or dims without implying secret information; `debrief` returns to a calm, legible presentation. State treatment never turns George into a portrait, body, emoji, or unrelated icon.

| Knowledge class | George wording contract | Permitted action |
|---|---|---|
| Verified fact | State the fact and provenance plainly. | Focus the relevant known dossier/minimap item. |
| Visible current state | Describe what the player and systems currently expose. | Explain a blocker or current risk. |
| Bounded inference | Label it as inference and name the supporting facts. | Compare known possibilities without certainty. |
| Insufficient evidence | Say what is unknown and what observation/contact might clarify it. | No reveal, marker, modifier, or action. |

## 6. Rules and tuning values

- One persistent HUD observation at a time.
- One small set of authored prompts per mission/state context.
- George's colour is cyan `#6bd1ea`; cyan belongs only to George and city screens (`GDR-UI-007`).
- George comments after a scene, in his lane. He never speaks inside another character's scene; terminals and the locker use an object panel without him (`GDR-DLG-004`, `GDR-DLG-005`).
- After a scene George may state exact numbers, including Paranoia changes such as `That's +5`. He never states the Paranoia value (`GDR-DLG-004`, `GDR-PAR-011`).
- At Shaken and above George's stage lines (`GDR-TIME-006`) keep only their first sentence; no other George line is shortened (`GDR-PAR-011`).
- In a failure scene (midnight, capture, breakdown) George names the exact cause. The demo end card carries one George line (`GDR-MIS-012`).
- The canonical orb keeps a dark circular body, cyan concentric core, four axial markers, central point, and restrained angular/framing marks. Refinement may improve material, edge quality, restrained glow, depth, or motion without replacing this grammar.
- World and HUD forms use the same orb identity. The HUD may render it larger and crisper; the world form may use restrained transparency and hover motion.
- No unrestricted free text.
- No action execution, targeting, hacking, movement, or state mutation.
- No undiscovered device/location/fact reveal.
- Compare risk only from known facts and current visible state.
- Every unavailable or insufficient response states why useful information is missing. Absence or silence never encodes hidden gameplay information.
- Emit at most one authored Paranoia warning per attempt on first entry into Uneasy, Shaken, and Breaking.
- Before departure, read the actual departure time, consulted/skipped contacts, cover, held abilities, completed research, named Paranoia tier, and `OperationAttemptBaseline` restoration meaning; never substitute planned values for real state.
- Level 0 gives George no personal want, deletion/freedom request, or secret agenda.
- Dialogue and major overlays may suppress the floating avatar. Inside another character's scene George stays silent (`GDR-DLG-004`).

## 7. Inputs from other systems

Current objective; cover; held/lit/locked abilities; research state; fact ledger; `ColdIronEvidenceState`; known locations/devices; world time and stage-line crossings; whether the protagonist is in the safehouse; which contacts were consulted; surveillance state/source/last-known position; blocked-action reason; named Paranoia tier and latest source; tier-announcement history; departure-readback model; outcome ledger and failure cause; language.

George consumes read models, not mutable domain objects. Each authored response declares which facts and state fields justify it, which unknowns suppress it, and whether the response is valid during ordinary play, Observation, safehouse planning, a warning, or debrief.

## 8. Effects on other systems

George can focus an existing dossier section or known minimap item and add authored explanation. He does not create facts, objective state, recovery, surveillance effects, or success modifiers.

Selecting a prompt can record that the response was viewed for UX continuity, but this presentation history cannot complete an objective, grant an ability, alter time, lower Paranoia, or become evidence that the protagonist learned an otherwise unknown fact.

## 9. UI, world, audio, and George feedback

- HUD lane: the header `George` in cyan with the surveillance state (a dot and a short word in blue, red in pursuit); the canonical orb at 46 pixels of the 1920×1080 reference in cyan and its current presentation state; one concise line with a cyan rule at its left; and the buttons `What do I know?` (opens the dossier) and `Observe` (key `O`). During pursuit the orb pulses. Compact mode hides the buttons (`GDR-UI-008`).
- World: the same private AR orb near the protagonist at 30 CSS pixels at any zoom, rendered at device pixel ratio with a soft cyan glow, positioned without obscuring feet, interactions, cameras, or hiding contexts. It floats 0 → −5 → 0 CSS pixels over 3000 ms; under reduced motion it does not float (`GDR-UI-009`).
- Audio: subtle presence/prompt/warning cues; no voice acting required.
- Visual intensity follows semantic state, not ambient animation noise.

## 10. Failure, recovery, and Restart Attempt behavior

When evidence is insufficient George says why. When an action is impossible he reports the authoritative blocker. In a failure scene he names the exact cause; the restart button reads `Restart from departure · HH:MM` (`GDR-MIS-012`, `GDR-SAFE-002`). Restart Attempt restores the George context and threshold-announcement history captured in `OperationAttemptBaseline` and clears later warnings/history.

If George content is missing or invalid, the safe behavior is a bounded unavailable response plus ordinary game controls—not an invented fallback answer. Failure, Restart Attempt, and incompatible-save surfaces remain usable without George. He may explain what Restart Attempt restores, but cannot trigger it.

## 11. Content-authoring requirements

Each `GeorgePrompt` needs ID, available states, required facts, prohibited unknowns, player-facing question, answer, fact/inference confidence, permitted UI context, localization, cooldown/suppression behavior, and Plot Bible anchor.

George visual authoring uses the recovered `GeorgeOrbLogo` geometry from pre-rewrite commit `49a4da7` as the identity source. Production assets may redraw it cleanly for world and HUD use, but must retain the approved silhouette and marks, record source/provenance, and include side-by-side proof against the recovered form. The current human-bust source and derivative remain historical evidence only and are not valid production fallback.

The minimum Level 0 inventory covers: opening controls and Miami purpose; Lira; each contact's acquired facts; unknown versus known camera risk; connected terminal; traced camera work; invalid hiding/blending; first Suspicious; last-known position; Needle dispatch/approach/verification; Pursuit; recovery; manifest present/recognized/copied/missed; one line for first entry into each Uneasy/Shaken/Breaking tier; ability locks; research availability/completion; the stage lines below; exact departure readback; curfew/deadline warnings; medkit return; transit validation; the exact cause of each failure; the demo end-card line; and debrief. Each state needs a no-spam rule and an equivalent English/Ukrainian meaning.

George's lines follow the voice of `GDR-DLG-004`. Wherever the courier appears, lines use `{courier}`: `Ban` in English and `Бан` in Ukrainian, genitive `{courierGen}` `Бана` (`GDR-SET-010`). The courier is a man (`his`, `він`).

Stage lines (`GDR-TIME-006`):

| Time | Condition | EN | UK |
|---|---|---|---|
| 20:30 | Courier not consulted | Half an hour until deliveries open. {courier} is the one who knows how they work. | Пів години до відкриття доставок. Як вони влаштовані, знає {courier}. |
| 20:50 | Always | Ten minutes until the gate takes deliveries. | Десять хвилин — і пост почне приймати доставки. |
| 21:00 | Courier not consulted | The gate takes deliveries until ten. Without {courier}'s protocol, it takes nothing from us. | Пост приймає доставки до десятої. Без протоколу {courierGen} нас він не прийме. |
| 21:30 | Courier not consulted | {courier} just took his last delivery out. If we needed him, that was him leaving. | {courier} щойно вивіз останню доставку. Якщо він був нам потрібен — це він пішов. |
| 21:50 | Neither courier nor Naila consulted | Neither {courier} nor Naila. Without one of them, there is no way in tonight. | Ні {courierGen}, ні Найли. Без когось із них сьогодні всередину не потрапимо. |
| 21:50 | Otherwise | Ten minutes to curfew. The café is stacking chairs. | Десять хвилин до комендантської. Кафе вже складає стільці. |
| 22:00 | Protagonist not in the safehouse | We're outside after curfew. That's +5, and the drone is up. | Ми надворі після комендантської. Це +5, і дрон уже в небі. |
| 23:00 | Always | Thirty minutes to the last train. | Тридцять хвилин до останнього потяга. |
| 23:20 | Always | Ten minutes to the last train. After that the stop is a bench with cameras. | Десять хвилин до останнього потяга. Потім зупинка — це лавка з камерами. |
| 23:50 | Always | Ten minutes. The route closes at midnight, with or without us. | Десять хвилин. Маршрут закриється опівночі — з нами чи без нас. |

If a time jump inside an action (conversation, waiting, rest, research) crosses 22:00—before the jump earlier than 22:00, after it 22:02 or later—George's line after the stage moment is `Curfew started at 22:00 while we were busy.` / `Комендантська почалася о 22:00, поки ми були зайняті.` instead of the usual 22:00 line.

## 12. Edge cases and prohibited shortcuts

No generic mission-summary answer to every prompt; no meaningful silence; no personal deletion/freedom arc; no personality meter; no adaptive imitation of player tone; no karma/faction judgment; no ambient spam; no spoilers; no claim that George saw an event absent from the ledger; no floating-avatar collision or public NPC reaction; no human face, portrait bust, body, party-member silhouette, or alternate assistant logo replacing the orb; no George line inside another character's scene or inside the terminal/locker object panel; no statement of the Paranoia value; no more than one stage line per time jump; no stage line longer than its first sentence at Shaken and above, and no shortening of any other George line.

## 13. Removed behavior

Free-text chat; personality mirroring; reputation/karma commentary; dynamic-event promotion; autonomous world actions; generic reassurance as Paranoia recovery; top-console or objectives-card-only presentation; the generated human-bust AR replacement. George as a participant inside dialogue scenes, removed by `GDR-DLG-004`: he comments only after a scene. One George line per each of the four street-clock moments, replaced by the conditional stage lines of `GDR-TIME-006`.

## 14. Post-MVP extensions

Deeper relationship arc, hardware compromise, authored George-centered quests, more contextual prompts, and campaign memory—after origin/privacy rules are approved.

Future compromise can make George's channel risky only through explicit evidence and authored rules; it cannot retroactively make his Level 0 information dishonest or turn Level 0 silence into a hidden signal. Free-text conversation, cloud orchestration, autonomous action, and personality imitation are not implied extensions.

## 15. Human-play acceptance examples

- George correctly answers what is known about a discovered camera and refuses to reveal an unknown one.
- He explains why hiding is invalid while directly observed.
- He warns about the deadline without pausing or moving the player.
- He explains each missing-information case, speaks once at each 40/70/90 Paranoia threshold, and reads the real departure state before confirmation.
- During Lira's scene George says nothing; after it closes he comments in his lane.
- At 21:50 with neither contact consulted, George's line is `Neither {courier} nor Naila. Without one of them, there is no way in tonight.` With a contact consulted it is the café line instead.
- Rest in the safehouse from 21:45 to 22:15: after the Curfew moment George says `Curfew started at 22:00 while we were busy.`, and only that one stage line shows.
- At Shaken, the 23:20 line shows only `Ten minutes to the last train.`
- In each failure scene George names the exact cause; the restart button shows the saved departure time.
- During pursuit the HUD orb pulses and the lane's surveillance state reads `Pursuit` in red.
- His manifest interpretation differs correctly between recognized and missed evidence.
- Both HUD and AR forms remain readable without duplicating the same sentence unnecessarily.
- Side-by-side comparison against the recovered pre-rewrite orb confirms the same silhouette and core marks in the world and HUD; no human-face/bust presentation appears on any Level 0 surface or fallback.
- Ignoring every optional George prompt leaves the operation completable and understandable through world, HUD, dialogue, and dossier feedback.
- The same prompt in English and Ukrainian cites the same facts, preserves the same confidence class, and produces no state difference.

## 16. Owning Linear ticket

`T6` (`GET-206`) owns George AR art; `T9` (`GET-209`) and `T9A` (`GET-213`) own prompt/state/UI and departure/failure legibility; `T10` (`GET-210`) and `T10A` (`GET-214`) own authored responses and onboarding use.

Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-V2a` (GET-219) the hand-off from a stage moment to George's line (`GDR-TIME-006`); `B1-V2b` (GET-220) the George lane, HUD orb, stage-line selection, and the Shaken rule (`GDR-UI-008`, `GDR-PAR-011`); `B1-V3` (GET-222) the world orb (`GDR-UI-009`); `B1-V4` (GET-225) George's silence inside scenes and the object panel without him (`GDR-DLG-004`, `GDR-DLG-005`); `B1-V5` (GET-229) and `B1-E1` (GET-230) the failure-cause and end-card lines (`GDR-MIS-012`); `B1-C0` (approved cast spec under GET-217) the courier's name in George's lines (`GDR-SET-008`).
