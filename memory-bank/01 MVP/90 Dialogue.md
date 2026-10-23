---
status: MVP
type: system-specification
tags: [dialogue, gates, contacts, localization]
canonical: true
---

# Dialogue and Deterministic Gates

## 1. Player fantasy and purpose

Dialogue is practical RPG play. The protagonist reads people, exposes what their build and knowledge allow, accepts costs, and changes how the operation can be understood or completed. Conversations are authored dramatic scenes, not vending machines for exposition, trust points, or generic bonuses.

The voice is Brautigan/Vonnegut adapted to Tokyo HIDZU civic absurdity (`GDR-DLG-004`). People sound like people, and the city sounds politely frightening. The window is a conversation, not a rulebook (`GDR-DLG-005`).

## 2. Player-visible verbs

The player can:

- begin a conversation through explicit interaction;
- read the speaker’s portrait, gesture line, and exact spoken line, and open recent dialogue history when needed;
- select the exact line the protagonist will say from 3–4 numbered answers with keys 1–9;
- read a check chip before an answer and its cost to the right, and inspect the gate verdict and its exact reason before choosing;
- see locked choices and the concrete capability or fact they require;
- learn facts, clarify routes, spend time, accept consequences, and fail forward;
- leave a conversation when the authored scene allows it;
- revisit contacts when their authored state permits it.

## 3. Starting state and prerequisites

- Lira is the primary Level 0 contact: a Filipina nurse of the unregistered clinic (`GDR-SET-008`).
- Naila and the courier are the two preparation contacts; at least one is required (`GDR-MIS-011`). Naila is an Indonesian former technical intern who cabled HIDZU cameras and lost her status when the programme ended. The courier is Ban Kenta, a Japanese insider (`GDR-SET-010`).
- Contact availability is data (`GDR-TIME-007`): Lira all evening; the courier until 21:30; Naila until 22:00. A contact who leaves walks away in the world; facts learned earlier remain.
- Each conversation node has a stable ID, speaker, localized line, available choices, conditions, effects, and next-node behavior.
- `CoverIdentity`, held/lit ability state, `FactLedger`, `WorldClockState`, mission state, and relevant outcome history are available to the resolver.
- Dialogue begins only through explicit interaction in range with a currently available contact.
- Dialogue acquires a full simulation pause before the first line appears.

## 4. Complete happy-path behavior

1. The player explicitly speaks with Lira outside the safehouse.
2. Lira explains the confiscated medical supplies, the Hidzu Corporation logistics site, the midnight deadline, and the promised outbound passage.
3. The player’s exact choices can clarify the situation, expose cover-, ability-, or fact-specific understanding, and set practical tone without awarding currency or generic relationship points.
4. The player talks to Naila, the courier, or both. Naila provides camera/terminal topology and her camera map, the only key that reveals the service gap from 22:00. The courier provides delivery/service behavior and his delivery protocol, the only key to the public check, 21:00–22:00 (`GDR-MIS-011`). A first conversation with a contact costs 15 world minutes; a contact conversation while the protagonist is directly observed adds +5 Paranoia (`GDR-PAR-010`).
5. During or after infiltration, authored interactions present the gate verdict with its exact reason before every gated choice and reuse the identical verdict after commitment.
6. On return, Lira's debrief scene reads the actual outcome ledger: contacts consulted, timing, camera handling, pursuit, Paranoia, medkits, and optional evidence. Her line varies by outcome—clean, chase, or Cold Iron copy—and validation at the safehouse follows the scene (`GDR-MIS-012`).
7. The debrief changes future-facing facts and Miami handoff state without loading Level 1.

## 5. State model and transitions

Each conversation is an authored graph:

`Unavailable → Available → Active → Resolved | Suspended`

- `Unavailable`: prerequisites or the schedule of `GDR-TIME-007` do not permit interaction; the world prompt explains why when the contact is otherwise visible.
- `Available`: explicit interaction may open the scene.
- `Active`: simulation is paused; only declared dialogue inputs are accepted.
- `Resolved`: effects are committed atomically and the appropriate return/revisit state is set.
- `Suspended`: used only when an authored external failure or scene transition interrupts safely; reopening resumes from a declared node rather than replaying committed effects.

Each choice resolves in this order:

1. evaluate availability and locked reason;
2. resolve and present the gate verdict with its reason if present;
3. choose success or fail-forward effect;
4. apply facts, objective changes, time, Paranoia, and outcome entries atomically;
5. advance to the authored next node;
6. announce material changes.

## 6. Rules and tuning values

- Gates never roll random dice.
- A gate passes when the player holds the designated lit ability or the designated fact, or accepts its declared costed path (`GDR-RPG-009`); the presentation is met/not-met with the exact reason, never arithmetic.
- Preview and result use the same gate verdict and list each available or missing ability, fact, and declared costed path with its exact reason. No total or modifier exists.
- A designated fact may reveal a choice, satisfy one specific path, or guarantee one specific recognition. Facts are never universal currency.
- The selected UI choice is the protagonist’s exact spoken line, not an abstract intent label that produces surprising dialogue.
- Every authored choice in the reached dialogue node remains visible when locked and states the exact missing ability, locking tier, fact, or cost. Undiscovered content belongs to a later unreached node; it is not hidden as a locked choice in the current node.
- Every nonterminal failed gate changes the situation through its declared time, Paranoia, access, position, objective-precision, or surveillance effect and communicates that worse-but-real path. Only the final failed capture-escape choice may end the attempt.
- Optional exposition grants no ability, undeclared fact, credits, inventory, or relationship score.
- Dialogue pauses time, cameras, drone, NPC schedules, movement, and pursuit.
- A first conversation with a contact (accepting Lira's offer, consulting Ban or Naila) costs 15 world minutes; it adds +5 Paranoia only if the protagonist is directly observed at that moment (`GDR-MIS-013`, `GDR-PAR-010`). Ability checks at Ban and Naila no longer change this cost and stay as information; Lira's optional question keeps its Read People path. Dialogue is never a Paranoia-recovery source.
- Abilities strengthen a route (Steady Voice, Terminal Craft) but never replace a contact's route key (`GDR-MIS-011`).
- Interception offers two answers (`GDR-DLG-005`). Breaking away costs 10 world minutes and +20 Paranoia (`GDR-PAR-010`); talking costs 5 world minutes, needs Steady Voice, and works once per evening (`GDR-ESC-003`).
- Characters speak rules as their own habits. Exact numbers appear only on chips and in George's lines after a scene (`GDR-DLG-004`). The gate guard says “Stopping looks like thinking,” not “Remain in the pedestrian lane for three live seconds.”
- English and Ukrainian must produce equivalent state transitions and effects.
- The Level 0 gate catalog and its ability/fact/costed-path mapping are catalogued in [[13 Level 0 Content and State Matrix]] under `OPEN-ABL-001`. Every fragile ability, including Steady Voice and Spot Patterns, locks at Uneasy (`GDR-PAR-011`); the rest of the catalog's recorded recommendations may drive reversible authored trials, but remain non-final until accepted.

## 7. Inputs from other systems

- [[92 Character, Covers, Abilities & Research]] supplies the held abilities and the current Paranoia tier.
- [[46 Facts, Dossier, Minimap & Terminals]] supplies mission state and the Fact Ledger.
- [[80 Day-Night Cycle]] supplies contact availability (`GDR-TIME-007`) and pause ownership.
- [[40 George (AI Companion)]] consumes verified outcomes but does not resolve dialogue.
- [[35 Narrative Alignment]] and [[03 Lore/Plot Bible]] constrain character voice, setting, and disclosed knowledge; the Plot Bible §11 tone guide carries `GDR-DLG-004`.
- [[13 Level 0 Content and State Matrix]] owns the dialogue-node and gate catalogs.

## 8. Effects on other systems

Dialogue may:

- add an authored fact with acquisition provenance;
- refine an objective or minimap marker;
- open or clarify a route without making it the only valid path;
- advance world time through an explicitly authored consequence while the scene itself remains paused, including the 15 world minutes of a first contact conversation;
- change Paranoia through a clearly communicated event, such as +5 for a contact conversation under direct observation, except that dialogue is never a Paranoia-recovery source;
- change contact availability and debrief response;
- set route, evidence, or future Miami outcome fields;
- initiate a deterministic interception result.

Dialogue may not directly move the protagonist, operate a terminal, loop a camera, alter unknown surveillance, or fabricate off-screen success.

## 9. UI, world, audio, and George feedback

- Dialogue uses a large anchored overlay while keeping the paused world visible.
- By default the window shows a portrait, a gesture line, the spoken line, and 3–4 numbered answers selected with keys 1–9. History, closed answers, and explanations appear only when needed (`GDR-DLG-005`).
- Prior lines remain accessible on request without exposing internal node IDs or condition syntax.
- A check is a small chip before its answer: the ability or fact, lit, or locked with its reason (`GDR-DLG-005`). The chip carries the gate verdict with its exact reason — the designated ability and its lit/locked state, the designated fact, or the declared cost — identically before and after resolution.
- A cost sits right of its answer, only where one exists: time in amber with its arrival time, Paranoia in blue (`GDR-DLG-005`). Time costs use the action-cost format of [[45 HUD & Information Architecture]], for example `15 min → 21:57 · 3 min before curfew`.
- Interception shows two answers (`GDR-DLG-005`).
- Material outcomes receive concise feedback: fact learned, route clarified, time spent, Paranoia change, objective update, or consequence recorded.
- Portraits and world sprites must represent the same identity.
- Audio uses restrained open/choice/locked/outcome cues; no voice acting is required.
- George never speaks inside another character's scene. After the conversation closes, he comments in his lane and may interpret only the verified fact or consequence that was just acquired (`GDR-DLG-004`).
- Terminals and the locker use a separate object panel without George (`GDR-DLG-005`); they are not dialogue scenes.

## 10. Failure, recovery, and Restart Attempt behavior

- Failed gates execute authored fail-forward effects immediately and explain them.
- A conversation cannot leave the player with no mission path unless it is an explicit failure/capture outcome.
- Interrupted dialogue releases pause ownership safely and cannot duplicate committed effects on reopen.
- Restart Attempt restores the exact departure-era conversation states, facts, and contact visits from `OperationAttemptBaseline`; post-departure conversation outcomes are discarded.
- New Game clears all dialogue state.
- Missing localization, portrait, or node targets fail validation and use a development-safe diagnostic fallback; production may not silently skip a required line.

## 11. Content-authoring requirements

- Author the complete Lira briefing, medkit return, route-sensitive debrief, and passage handoff.
- Author the Naila and courier conversations, each with its route key and at least one practical fact, clear behavior when one is skipped, and the contact walking away when the schedule ends (`GDR-MIS-011`, `GDR-TIME-007`).
- Author interception dialogue/gate options that match the protagonist’s grounded civilian competence, with exactly two answers.
- Author Lira's debrief lines for the clean, chase, and Cold Iron copy outcomes (`GDR-MIS-012`).
- Write every scene in the voice of `GDR-DLG-004`: short dry sentences; one strange concrete detail per scene, in the gesture line; humor as survival and never stronger than the stakes; a distinct idiom per character. The 2025 details (coyote tin, barking bag, three-skies lenses) are not reused. Approved tone samples are in `docs/slice-bible.md` §8; gesture lines for Naila and the courier still await requester review there.
- Author dialogue variants for every `ColdIronEvidenceState`, pursuit, Paranoia, camera history, contacts consulted, and deadline pressure. Recognition and explicit five-minute copying remain separate actions.
- Validate that every nonfatal gate node has a reachable, concrete fail-forward effect and that preview/result verdicts are identical.
- Every node and choice needs English and Ukrainian text, portrait/speaker metadata, conditions, effects, and human-readable locked copy.
- Record all factual effects in the stable Fact Ledger rather than burying knowledge in dialogue-history strings.

| Speaker | Idiom (`GDR-DLG-004`) |
|---|---|
| Lira | Dry, tired, holds the moral line. Receipts and paper cranes. “They took the clinic’s medicine and gave us a receipt. HIDZU calls that compliance.” |
| Naila | Sees systems, not people. “Their cameras don't look for faces. They look for people who look like they're thinking.” |
| Ban, the courier | Deliveries and deadlines. “Between nine and ten they let in anything with a slip. After ten they don't let in the rain.” |
| HIDZU | Polite, calm, frightening. “Have a verified evening.” |
| George | Precise and honest, a little dry. “I know where the camera looked. I don't know what it inferred.” |

## 12. Edge cases and prohibited shortcuts

- No procedural dialogue generator, runtime tone mixer, LLM dialogue orchestration, or random response assembly.
- No free-text player input.
- No generic trust meter, persuasion currency, reputation reward, or XP for exhausting branches.
- No hidden RNG, hidden requirements, misleading intent labels, or success copy when the committed state differs.
- No generic failure that merely changes prose, no dialogue-based Paranoia relief, and no nonterminal wall.
- No contact can grant an arbitrary stealth/combat buff unrelated to the fact they provided.
- No mandatory Naila/Ban errand chain; one preparation contact is enough.
- No character reciting a game rule in mechanical terms; exact numbers stay on chips and in George's lines after a scene. No George line inside another character's scene (`GDR-DLG-004`).
- No reuse of the 2025 details, and no humor stronger than the stakes (`GDR-DLG-004`).
- No more than two answers in interception, and no George or dialogue scene inside the terminal/locker object panel (`GDR-DLG-005`).
- No dialogue can progress while another pause-owning modal creates ambiguous input ownership.

## 13. Removed behavior

Removed: Ghost/Wire/Force selection in dialogue, mandatory Naila→Ban chain, skill/background exposition rewards, generic trust points, procedural templates, tone palettes, witness gossip, reputation propagation, free-text George-like input in contact scenes, and tactical-combat dialogue handoff.

Superseded: `GDR-MIS-003` (Naila and Ban as optional contacts, with consulting neither still viable) is superseded by `GDR-MIS-011`: at least one contact is required. The 2025 voice details (coyote tin, barking bag, three-skies lenses) are not reused under `GDR-DLG-004`.

## 14. Post-MVP extensions

Post-MVP may add more contacts, longer relationship arcs, richer bilingual performance, and consequence callbacks. Any reputation or procedural narrative proposal requires a new design decision and cannot be inferred from the Level 0 fact ledger.

## 15. Human-play acceptance examples

1. A first-time player understands Lira’s request, reward, site, curfew, and midnight deadline from the conversation without external instructions.
2. Two builds see different visible options; the UI explains the difference before selection and the outcome after selection.
3. Naila grants camera-topology knowledge that refines the dossier and can guarantee the designated manifest recognition without becoming a general bonus.
4. The courier's delivery protocol passes the public check between 21:00 and 22:00, and Naila's camera map reveals the service gap from 22:00. With neither contact consulted there is no way in (`GDR-MIS-011`).
5. A failed gate changes time, Paranoia, route clarity, or another declared state while keeping completion possible.
6. Preview and result show the identical verdict and reason for every gate; only the final failed capture-escape option can end the attempt.
7. Lira’s debrief accurately distinguishes contacts skipped, route, camera history, pursuit, the peak Paranoia tier, and Cold Iron evidence state; her line differs for a clean run, a chase, and a Cold Iron copy (`GDR-MIS-012`).
8. English and Ukrainian runs commit identical state changes for the same selections.
9. Talk to a contact for the first time: the clock moves 15 world minutes. Talk while directly observed: Paranoia also rises by 5, and no character says the number.
10. The window shows a portrait, a gesture line, the spoken line, and 3–4 numbered answers; keys 1–9 select. A check chip sits before its answer and a cost to its right. An interception shows two answers. George says nothing until the scene closes, then comments in his lane.
11. After 21:30 the courier is gone and after 22:00 Naila is gone; each walks away in the world, and facts learned from them remain.

## 16. Owning Linear ticket

- System infrastructure: `T9` (`GET-209`) plus `T9A` (`GET-213`) — gate verdict/reason presentation, fail-forward validation, Cold Iron evidence, George explanations, departure readback, and failure legibility.
- Authored Level 0 scenes: `T10` (`GET-210`) — Tokyo escape content, audio, onboarding, and end-to-end acceptance.
- Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-V4` (GET-225) the dialogue window, dialogue graph, and voice pass (`GDR-DLG-004`, `GDR-DLG-005`); `B1-Y1` (GET-224) contact costs, the +5 observed-conversation source, route keys, and the contact timetable as data (`GDR-MIS-011`, `GDR-PAR-010`, `GDR-TIME-007`); `B1-Y2` (approved spec only, no registered key) contacts walking away when they leave; `B1-C0` (approved cast spec under GET-217) the Tokyo cast sheet and the courier's Japanese name (`GDR-SET-008`); `B1-C1` (GET-226) portrait concepts; `B1-E1` (GET-230) and `B1-V5` (GET-229) Lira's debrief scene and the endings (`GDR-MIS-012`).
- Canonical decisions: `GDR-DLG-001` through `GDR-DLG-005`, `GDR-ESC-003`, `GDR-FACT-001`, `GDR-FACT-002`, `GDR-MIS-004` through `GDR-MIS-008`, `GDR-MIS-011`, `GDR-MIS-012`, `GDR-SET-008`, `GDR-TIME-007`, `GDR-PAR-010`, `GDR-RPG-004`, `GDR-RPG-007`, `GDR-RPG-009`, and `GDR-GEO-002` through `GDR-GEO-004` in [[12 Game Design Decision Register]].
