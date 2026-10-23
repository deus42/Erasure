---
status: MVP
type: setting
canonical: true
---

# Setting & Worldbuilding

## 1. Player fantasy and purpose

The player is an American expatriate seeking passage from Tokyo to Miami to investigate their missing father and Operation Cold Iron. Hidzu Corporation does not consider the protagonist a problem when Level 0 begins. The city should feel functional, attractive, inhabited, and quietly coercive—not ruined, lawless, supernatural, or designed as a combat arena.

The fantasy depends on a double reading. A public kiosk is useful transit infrastructure and an identity checkpoint. A clean logistics annex distributes goods and can quietly remove medicine from people whom the system no longer recognizes. A camera is not an enemy turret; it is part of a civic promise that has become a custody mechanism. The player learns to read this institutional second meaning without being told that every citizen, screen, or device is secretly hostile.

## 2. Player-visible verbs

Move through public and service space; observe institutional behavior; read public screens and signs; talk to contacts; use one-function terminals; hide; blend; inspect evidence; ask George about verified context; leave before identity control closes around them.

These verbs express one grounded relationship with the setting: the protagonist begins as an ordinary public presence, then becomes legible as a concern only when surveillance observes a declared rule break. The player is not conquering territory. They are managing visibility, credibility, knowledge, obligation, and time inside somebody else's rules.

## 3. Starting state and prerequisites

- Year: 2036.
- Place: an outdoor Tokyo district controlled through Hidzu Corporation identity, surveillance, mobility, and logistics systems.
- Political background: Harrow and ESD control the United States and prepare Operation Cold Iron.
- Personal background: the protagonist is an expatriate with a father missing since the Battle of Miami.
- Current exposure: none. Hidzu Corporation has no reason to treat the protagonist as a problem at Level 0 start.
- Cast: the city is Japanese, and the contacts are people the system does not see (`GDR-SET-008`). Lira is a Filipina nurse of the unregistered clinic; Naila is an Indonesian former technical intern who cabled HIDZU cameras and lost her status when the programme ended; the courier is Ban Kenta, a Japanese insider (`GDR-SET-010`).
- Still open in [[14 Specification Review Queue]]: the exact district identity (`OPEN-NAR-013`), the protagonist chronology (`OPEN-NAR-001`). The B1-C0 cast sheet fixed Lira’s history and passage (`GDR-SET-011`), the beneficiaries (`GDR-SET-012`), the seizure (`GDR-SET-013`) and the courier, Ban (`GDR-SET-010`).

## 4. Complete happy-path behavior

The opening communicates corporate order before threat: reliable transit language, public safety messaging, identity checkpoints, service routines, and curated civic sentiment. Lira's mission reveals who falls outside that order. Naila exposes the network's technical shape. Ban, the courier, exposes its behavioral routines. The cache manifest then connects Hidzu Corporation's infrastructure to Eisenclave, ESD, and Cold Iron. The player leaves with passage toward Miami and a clearer understanding of the system pursuing them.

For example, the dusk route can pass an ordinary delivery queue whose markings, announcement, and verifier behavior all appear reasonable. Ban's fact explains how a legitimate courier acts there. Later, the cache's seizure language reveals that the same compliance grammar denied medicine to an undocumented clinic. If the manifest is recognized, identical logistics language links Hidzu Corporation hardware to Cold Iron. The setting therefore advances through repeated concrete institutions, not detached lore exposition.

## 5. State model and transitions

The district has three authored public states:

- `Dusk civic operation` — active delivery/service behavior and ordinary public presence.
- `Blue-hour transition` — visible reduction in public activity and escalating curfew messaging.
- `Curfew control` — service alleys, identity scrutiny, sparse civilians, and stronger verifier presence.

These are scheduled presentation/content states, not procedural world simulation. They follow [[80 Day-Night Cycle]] and never create supernatural events. They are lighting and presentation states under the four gameplay stages of `GDR-TIME-006`: Evening uses dusk and, from 20:00, blue hour; the Delivery window keeps blue hour; Curfew and Last train use curfew control.

| Institution | Public promise | Actual Level 0 power | Player-facing evidence |
|---|---|---|---|
| Hidzu Corporation identity system | Continuity, safety, efficient access | Correlates rule-breaking evidence across transit, surveillance, and logistics | Verification frames, credential expiry, public notices, concern created during play |
| Hidzu Corporation surveillance network | Faster response and safer streets | Stores concern, last-known position, and identity confirmation | Cameras, network states, verifier drone, security behavior |
| Hidzu Corporation logistics compliance | Reliable distribution | Seizes goods from invalid identities and routes supplier hardware | Medkit hold, cache locker, shipping manifest |
| Eisenclave/ESD | American security operations | Integrates Hidzu Corporation capability for Cold Iron | Optional manifest and future-facing dossier consequence |
| Underground contacts | Mutual aid and practical survival | Supply facts, passage, and human alternatives | Lira and Naila without a HIDZU badge, the courier Ban, clinic need, outbound route |

## 6. Rules and tuning values

- Hidzu Corporation is the upstream international provider of identity, surveillance-AI, and logistics capability.
- Eisenclave integrates and operates related systems for ESD in the United States.
- Harrow/ESD do not physically occupy Tokyo in Level 0.
- Takahiro Kobayashi appears through Hidzu Corporation's public image; exact title and Cold Iron knowledge are `OPEN-NAR-003`.
- Tokyo-to-Miami passage is a covert multi-leg route, never an unexplained direct commute.
- Technology has a visible owner, location, range, input, and consequence.

### Cast (`GDR-SET-008`)

- The city is Japanese: guards, patrol, café, stop, and passers-by are Japanese residents. Signage is Japanese with English.
- The contacts are people the system does not see. Lira is a Filipina nurse of the unregistered clinic. Naila is an Indonesian former technical intern who cabled HIDZU cameras and lost her status when the programme ended. The courier, Ban Kenta, is a Japanese insider who belongs to the system but helps (`GDR-SET-010`). Internal IDs stay unchanged; only visible names and text change, and saves do not break.
- Wardrobe follows the near-future Tokyo rules of the block-1 plan §8, recorded in [[48 Actors & Portraits]]: layered coats, clear umbrellas, some masks, a HIDZU badge with a cyan strip for recognised residents and none for Lira and Naila, keibiin uniforms for security. The badge makes the theme visible without words.

### Street staging (`GDR-SET-009`)

The block is a quiet evening with six to eight people in view, each with a place and a job: Lira by the crossing lamp, Naila at the stop board, the courier at the service entrance with a trolley, a guard facing the street, a patrol circling the yard, two or three residents at the café and on the stop bench, and an occasional passer-by on sidewalks only. A café with an awning, tables, and planters sits on the left plaza; greenery is planters and a few trees.

The eight block laws (slice bible §1) apply:

1. Every person has a place and a job: waiting, sitting, working, guarding, walking a route. Nobody is random.
2. Pose matches place: at the stop people sit or wait facing the road; in the café they sit at tables; security stands at the post facing the street.
3. People walk only on sidewalks and crossings. Nobody stands in the roadway.
4. Contacts stand where it is logical to look for them and are visible at first glance.
5. Important places are objects, not rings: the safehouse door, the locker, the gate, the board.
6. Light has meaning: warm is windows, the café, and shop windows (life); cyan is screens and terminals; red is HIDZU alarm; blue night is the base.
7. Greenery is planters by the café and on the corner and a couple of trees on the plaza. It is life, not overgrowth.
8. Every object has a purpose: cover, navigation, surveillance, or life. Nothing exists "for density".

Exact schedules and counts per stage remain `OPEN-CIV-001`; human security beyond the gate guard and the yard patrol remains `OPEN-SEC-001`.

## 7. Inputs from other systems

World clock and schedules; layout zones; surveillance state; discovered facts; dialogue outcomes; social-feed content; art/lighting states; audio announcements; localization.

The setting chapter does not own those state machines, but it constrains their fiction. A schedule change must look like a civic/operational change rather than a game-mode swap. A terminal must have a plausible public function and owner. A fact must be something the protagonist could learn from the named source. A localization choice must preserve Japanese diegetic context while giving English/Ukrainian players equivalent meaning.

## 8. Effects on other systems

Setting defines faction language, device ownership, public behavior, contact knowledge, objective wording, propaganda, visual motifs, audio cues, evidence interpretation, and the future Miami handoff.

It also limits solution design. Hidzu Corporation infrastructure may correlate identity and dispatch verification, but it cannot act like magic omniscience. Civilians may follow public routines or become blending contexts, but they are not generic cover tokens. The optional manifest may reveal an international supply chain, but it cannot erase the immediate medkit obligation or turn Level 0 into an American battlefield.

## 9. UI, world, audio, and George feedback

- UI uses Hidzu Corporation naming consistently and distinguishes fact from inference.
- World art shows checkpoints, cameras, terminals, laptops, public screens, service access, queues, identity scanning, and civic messaging without clutter.
- Signage is Japanese with English (`GDR-SET-008`); civic displays carry the game-language lines plus a Japanese status line (`GDR-UI-009`). Places are marked by labels and objects, never by rings on the asphalt.
- People are read through place, pose, and wardrobe: a recognised resident wears the HIDZU badge with its cyan strip, Lira and Naila do not (`GDR-SET-008`, `GDR-SET-009`).
- Audio uses restrained public announcements, device confirmation, drone hum, city ambience, and curfew transition.
- George explains only what the protagonist knows about these systems.
- Street time is embodied at 21:00, 21:30, 22:00, and 23:30; three spatial sound leaks and the named Transit Road, Market Ring, and Outer Space routes make the district readable through fiction.
- Each area carries one tension identity of at most two dominant pressure sources (`GDR-PROD-005`): Transit Road — departing crowds plus verification commitment; Market Ring — Needle's cycle plus sustained terminal interaction; Outer Space — active recognition plus thinning escape contexts; the safehouse side — apparent relief plus deadline visibility. The two grounding actions sit deliberately in their areas' low-pressure pockets, so relief has geography. Opportunities degrade into alternatives on schedule rather than disappearing (a thinning crowd removes blending but leaves the service route; a closed shift adds a guarded time cost), and knowledge buys clocks: the world always shows honest physical cues, while facts upgrade cues into exact times.

## 10. Failure, recovery, and Restart Attempt behavior

Worldbuilding never introduces an untelegraphed fail state. Breakdown, capture, and deadline failures use the authored systems. Restart Attempt restores `OperationAttemptBaseline`; it does not randomize schedules or public behavior.

Failure fiction remains proportional to implemented scope. Capture may end in administrative custody only after `OPEN-NAR-012` is resolved or used as an explicit provisional line; the game does not depict an unimplemented prison sequence. Midnight failure explains the lost credential/route only through the accepted or explicitly provisional `OPEN-NAR-007` fiction. A Restart Attempt is the same authored city and schedule, allowing the player to learn rather than hope for a different simulation roll.

## 11. Content-authoring requirements

- Name and culturally review the district.
- Keep Lira's and Naila's identities as fixed by `GDR-SET-008`. Keep Lira’s history and passage (`GDR-SET-011`), the beneficiaries (`GDR-SET-012`) and the courier, Ban (`GDR-SET-010`), as fixed by B1-C0; define Takahiro.
- B1-C0 writes the Tokyo cast sheet: names, biographies, wardrobe, poses, and places.
- Author distinct Hidzu Corporation, Eisenclave, and ESD terminology.
- Define the manifest contents, midnight deadline fiction, and multi-leg passage. Do not invent a pre-Level-0 flagging event.
- Author Japanese diegetic language separately from English/Ukrainian localization.
- Cite [[03 Lore/Plot Bible]] and stable decision IDs.

Every environmental text or public message needs speaker/owner, intended audience, public purpose, subtext, current schedule state, localization treatment, and whether it is fact, propaganda, instruction, or atmosphere. World art and audio may imply institutional function, but required mission knowledge must also exist as explicit readable content.

## 12. Edge cases and prohibited shortcuts

- Do not reskin American ESD forces as Tokyo security.
- Do not use generic cyberpunk slums, radiation, monsters, gangs, or wasteland hazards in Level 0.
- Do not imply supernatural truth.
- Do not make every screen or citizen a hostile surveillance device.
- Do not use vague “corporation bad” text where a concrete policy, identity rule, logistics fact, or human consequence can be shown.
- Do not stage random people, people standing in the roadway, empty plazas, rings on the asphalt, or objects placed only "for density" (`GDR-SET-009`).
- Do not cast the city's residents, guards, or patrol as anything other than Japanese residents, and do not give Lira or Naila a HIDZU badge (`GDR-SET-008`).

## 13. Removed behavior

Generic biome city; lawless slums/wasteland opening; mandatory Trace/background lore; Miami-first prologue; supernatural night events; fantasy-Neo styling; generic reputation as world simulation.

Superseded by `GDR-SET-008` (2026-10-18): Naila as a former Hidzu Corporation network contractor (the earlier `OPEN-NAR-010` baseline), and Ban as the courier's name once B1-C0 replaces it.

## 14. Post-MVP extensions

Miami and the occupied-America campaign; NARC, Shelterline, ESD, Eisenclave, and later factions; more districts/interiors; broader reputation only after authored consequences prove the need.

Tokyo may later gain additional districts, interiors, and consequences, but Level 0 does not promise a full Tokyo campaign. Post-MVP additions must preserve the distinction between Hidzu Corporation as upstream international infrastructure and Eisenclave/ESD as American integration/operation rather than collapsing them into one generic enemy faction.

## 15. Human-play acceptance examples

- A first-time player can state who controls Tokyo, why the protagonist wants Miami, what Lira needs, and why Hidzu Corporation is not yet concerned within three minutes.
- Hidzu Corporation and ESD read as connected but distinct institutions.
- Dusk and curfew change public behavior without implying two unrelated maps.
- No player describes the setting as fantasy, supernatural, generic wasteland, or cyber-commando fiction.
- A player can point to one useful Hidzu Corporation service, one coercive use of the same infrastructure, and one human consequence without consulting the Bible.
- Recognizing the manifest changes what the player understands about Cold Iron while leaving Lira's local humanitarian objective emotionally primary.
- At the opening frame the player sees six to eight people, each with a place and a job; nobody stands in the roadway; Lira, Naila, and the courier are visible at first glance where it makes sense to look for them (`GDR-SET-009`).
- Asked who the system does not see, a player points to Lira and Naila: the residents wear a HIDZU badge with a cyan strip, and they do not (`GDR-SET-008`).

## 16. Owning Linear ticket

`T1` (`GET-201`) owns canonical lore alignment; `T3` (`GET-203`) owns the district contract; `T5` (`GET-205`) owns Hidzu Corporation environmental identity; `T10` (`GET-210`) and `T10A` (`GET-214`) own authored Level 0 setting delivery.

Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-C0` (approved cast spec under GET-217) owns the Tokyo cast sheet and the courier's Japanese name (`GDR-SET-008`); `B1-C1` (GET-226) and `B1-C2` (draft, no registered key) carry the cast into portraits and actors; `B1-W3` (GET-228) owns block staging and `B1-Y2` (approved spec only, no registered key) street life by stage (`GDR-SET-009`); `B1-V3` (GET-222) owns bilingual civic displays (`GDR-UI-009`).
