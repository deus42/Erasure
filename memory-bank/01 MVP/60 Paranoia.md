---
status: MVP
type: mechanic
tags: [paranoia]
canonical: true
---

# Paranoia

## 1. Player fantasy and purpose

Paranoia represents physiological and cognitive stress from being watched, pursued, physically harmed, and forced into dangerous decisions. It makes surveillance consequential while preserving absolute trust in the game's facts and interface.

The player fantasy is not “my perception is unreliable.” It is “I can feel the cost of remaining functional while the threat is real.” Paranoia narrows the protagonist's practical margin by locking every `fragile` ability from Uneasy and narrowing the screen as stress rises (`GDR-PAR-011`; stress made legible, in the tradition of Darkest Dungeon — without its randomness). It never alters truth, secretly changes surveillance geometry, or punishes the player for failing to distinguish authored reality from deception.

Paranoia is one of the two Level 0 player resources; time is the other (`GDR-TIME-005`). Paranoia rises with risk and falls only through recovery that costs time. Every meaningful decision costs one of them: safety is bought with time, time is bought with risk. A choice that costs neither is a design defect. Paranoia is felt, not read as a number.

## 2. Player-visible verbs

Read the current tier, the slider position, and the next threshold; see each change as a delta on a cost chip or in George's line; choose whether to talk to a contact under direct observation (`+5`) or out of view at the cost of the walk; reduce exposure; hide to end Pursuit; complete a credible difficult surveillance escape; use vending-machine coffee on Transit Road; use the shrine near the Market Ring/Outer Space junction; return to the safehouse and rest; choose whether to continue with the `fragile` abilities locked.

The player cannot consume a generic calming item, wait in open space for passive decay, click a reassurance button, or exploit repeatable conversation. Recovery is attached to a named safe action or a one-shot authored event.

## 3. Starting state and prerequisites

New Level 0 runs begin at internal 0 — the Calm tier. The named tier is always visible in the dock's protagonist card, where the May 2026 HUD had it (`GDR-UI-008`); the underlying 0–100 value drives the continuous slider and is never printed (`GDR-PAR-011`). The system requires an initialized player, current internal value, tier derivation, source ledger, and authored recovery guards.

The current internal value, tier, latest communicated source, and any tier-entry announcements are persisted. The presentation derives from this authoritative record; it does not keep a second animated “stress” value that could disagree with gates or failure.

## 4. Complete happy-path behavior

Paranoia rises only from the named sources of `GDR-PAR-010`: a contact conversation while directly observed, being seen in a restricted zone, Pursuit start, interception, a forced breakaway, being outside the safehouse at curfew onset, and Needle verification of the protagonist. Ordinary public visibility does not raise it. The player breaks contact and hides to end Pursuit, and the first qualifying difficult escape may remove five. At Uneasy (40) every `fragile` ability locks with the tier named as the reason; `hardened` abilities hold. The screen edge darkens and a heartbeat starts. The two grounding actions each cost ten world minutes and remove ten once; safehouse Rest costs 30 minutes and removes 15 (`GDR-TIME-009`). The debrief records the peak tier and significant causes/recoveries.

Example: while the protagonist is validly seen inside a restricted zone, Paranoia rises by `2` per second and names that source (`GDR-PAR-010`). The surveillance state owns the deterministic exposure window; the render loop does not apply stress. When evidence breaks, gain stops immediately. Overlap, sampling, and caps remain `OPEN-PAR-001`. After the player completes a difficult authored recovery, the approved recovery event applies once. A later gate that names a locked ability shows the tier as its exact reason.

## 5. State model and transitions

| Tier | Internal range | Effect on abilities | Meaning |
|---|---:|---|---|
| Calm | 0–39 | Full ability set lit | Managed stress |
| Uneasy | 40–69 | Every `fragile` ability locks, including Steady Voice and Spot Patterns (`GDR-PAR-011`) | Composure starts to slip |
| Shaken | 70–89 | `fragile` abilities stay locked | Only trained, rote capability holds |
| Breaking | 90–99 | `fragile` abilities stay locked | One step from the end |
| — | 100 | Breakdown: staged surrender, freeze, or bolt; `failure.breakdown` | The character gives themselves up |

George announces the first entry into Uneasy, Shaken, and Breaking once per attempt; repeated movement around a boundary does not repeat that line. The read-only slider remains continuously truthful to the exact internal value, and its threshold ticks sit at 40, 70, and 90 (`GDR-PAR-008`, `GDR-UI-008`).

| Event class | Valid source example | Ledger behavior | Invalid shortcut |
|---|---|---|---|
| Observed contact conversation | A contact conversation while the protagonist is directly observed | `+5`, applied with the conversation's `15` world minutes (`GDR-PAR-010`) | Gain from a conversation held out of direct observation, or from dialogue text |
| Restricted-zone exposure | The protagonist is validly seen in a restricted zone | `+2` per second while seen, with stable observation/rule-break identity; overlap, sampling, and caps remain `OPEN-PAR-001` | Gain from ordinary public visibility, every render frame, an unseen source, or after evidence breaks |
| Pursuit start | The network enters `Pursuit` | `+10` per Pursuit start | Duplicate gain from the Pursuit label, HUD, or audio listeners |
| Interception | An authored interception begins | `+10` | Generic combat damage |
| Forced breakaway | The player breaks away from an interception by force | `+20` plus `+10` world minutes | Ambient chip stress |
| Curfew onset | The 22:00 boundary passes while the protagonist is outside the safehouse | `+5` once per attempt | Gain over time during curfew, or at 22:00 inside the safehouse |
| Needle verification | Needle verifies the protagonist | `+5` | Gain from Needle's neutral patrol pass |
| Story shock | Explicit authored revelation | One event with visible cause | Random spike or false information |
| Difficult escape | First qualifying surveillance escape | `−5` once per attempt | Waiting in open space or farming one context |
| Transit Road coffee | Explicit vending-machine grounding action | `−10`, `+10` world minutes, once per attempt | Proximity, repeat use, or dialogue substitute |
| Junction shrine | Explicit shrine grounding action | `−10`, `+10` world minutes, once per attempt | Proximity, repeat use, or dialogue substitute |
| Safehouse Rest | Confirmed safe action | `−15`, clamped, plus `+30` minutes (`GDR-TIME-009`) | Boundary crossing or passive safe-zone decay |

## 6. Rules and tuning values

- Internal range 0–100, always named `Paranoia`, presented as the continuous slider and the named tier. The value is never printed; changes appear only as deltas on cost chips and in George's lines (`GDR-PAR-011`, `GDR-UI-008`).
- Paranoia and time are the two player resources (`GDR-TIME-005`). The exchange rule and its decision table live in [[80 Day-Night Cycle]].
- At Uneasy (40) every `fragile` ability locks, including Steady Voice and Spot Patterns; `hardened` abilities never lock (`GDR-PAR-011`). `OPEN-ABL-001` still owns the full catalog and gate key map.
- Sources (`GDR-PAR-010`): a contact conversation while directly observed `+5`; seen in a restricted zone `+2` per second; Pursuit start `+10`; interception `+10`; forced breakaway `+20` and `10` world minutes; curfew onset while outside the safehouse `+5` once; Needle verification of the protagonist `+5`. Ordinary public visibility and Suspicious/Pursuit labels alone do not create an unowned duplicate gain.
- Recovery (`GDR-PAR-010`): safehouse Rest at −15 for 30 world minutes (`GDR-TIME-009`); the two grounding actions of `GDR-PAR-006` at −10 for 10 world minutes each; and hiding until a pursuit ends, which gives the one-time −5 of `GDR-PAR-007`; any further hiding relief is `OPEN-PAR-002`. There is no other passive gain or decay; walking or waiting outdoors recovers nothing.
- Safehouse rest: `−15`, `+30` minutes, once per confirmed action (`GDR-TIME-009`).
- Vending-machine coffee on Transit Road and the shrine near the Market Ring/Outer Space junction each cost `10` world minutes, remove `10` Paranoia, and work once per attempt. Dialogue never removes Paranoia.
- The first qualifying difficult surveillance escape removes `5` Paranoia once per attempt.
- Overlap, sampling, and caps for restricted-zone exposure remain acceptance decisions under `OPEN-PAR-001`; its recorded recommendation may be trialed as replaceable authored data.
- Every change stores stable event/source IDs, signed amount, before/after values, world minute, feedback key, Restart Attempt treatment derived from whether `OperationAttemptBaseline` exists, and any newly entered tiers.

## 7. Inputs from other systems

Contact conversations with their direct-observation state; restricted-zone observation; Pursuit start; interception and forced-breakaway outcomes; the 22:00 curfew boundary with the protagonist's safehouse state; Needle verification; story events; safehouse actions; the two grounding definitions; the qualifying difficult escape; Restart Attempt.

Every producer supplies a stable event ID, source, signed amount, world minute, feedback key, and Restart Attempt treatment. Paranoia does not infer events by polling camera overlap, HUD animation, or dialogue text; curfew onset arrives as one boundary event, not a polled phase.

## 8. Effects on other systems

Locks every `fragile` ability from Uneasy; drives the vignette, heartbeat, Shaken glances, and George's shortened stage lines; can end the attempt in breakdown; informs George, HUD, dossier timeline, outcome ledger, Lira/debrief, and safehouse decision-making. It never changes camera geometry or creates hidden detection bonuses.

Gates consult the current tier at resolution and record the exact tier used as the lock reason. The outcome ledger stores the peak tier and significant authored causes/recoveries for debrief; it does not treat a high tier as moral failure. At 100 the resource owner emits `failure.breakdown`, the ending stages the surrender/freeze/bolt of `GDR-PAR-009` as the short authored failure scene of `GDR-MIS-012`, and no later system may convert that attempt into completion or recovery.

## 9. UI, world, audio, and George feedback

Paranoia sits in the dock's protagonist card (`GDR-UI-008`): one continuous read-only bar at the exact value, ticks at 40/70/90, and the tier name, with no number; the next-threshold hint shows on the tier name, and the bar turns red from Breaking. The same card shows the cover and ability lock states. The Character screen shows the same slider and tier. The value is never printed; changes appear only as deltas on cost chips and in George's lines (`GDR-PAR-011`). George may identify the verified cause and recovery options and speaks once at each first entry into Uneasy, Shaken, and Breaking. From Shaken his stage lines (`GDR-TIME-006`) keep only their first sentence; no other George line is shortened. His dialogue never directly lowers Paranoia.

Each tier is felt through the screen edge, a heartbeat, and the street (`GDR-PAR-011`; exact values from `docs/specs/block-1/F0-core-time-and-paranoia.md` §8):

| Tier | Screen | Heartbeat | World |
|---|---|---|---|
| Calm | No vignette | — | — |
| Uneasy | Blue edge vignette `radial-gradient(ellipse 78% 72% at 50% 44%, transparent 52%, rgba(22,48,118,.30) 100%)` | 60 bpm, volume 0.12 | — |
| Shaken | Denser vignette `radial-gradient(ellipse 72% 66% at 50% 44%, transparent 44%, rgba(30,64,160,.48) 100%)` | 90 bpm, volume 0.22 | People within 6 units turn toward the protagonist for 1.5 s as the protagonist walks past |
| Breaking | Tunnel vignette `radial-gradient(ellipse 64% 58% at 50% 44%, transparent 36%, rgba(10,14,30,.78) 100%)` | 120 bpm, volume 0.35 | As Shaken |
| Breakdown (100) | Breakdown ending (`GDR-MIS-012`) | — | — |

Pursuit adds a red edge pulse over any tier: `box-shadow: inset 0 0 150px rgba(238,60,47,.30)` → `inset 0 0 190px rgba(238,60,47,.42)`, period 2.4 s. Under `prefers-reduced-motion` the pulse stops and a static shadow remains. The glances are real actor reactions; Paranoia never shows false information (`GDR-PAR-003`, `GDR-PAR-011`).

## 10. Failure, recovery, and Restart Attempt behavior

100 causes breakdown: the protagonist stages an in-fiction surrender, freeze, or bolt appropriate to the current context, and the attempt ends as `failure.breakdown`. Like every failure, it plays a short authored scene, George names the exact cause, and the button restarts from departure (`GDR-MIS-012`); only capture adds the evidence-limited report of `GDR-FAIL-001`, as a secondary card after the scene (`GDR-FAIL-002`). Restart Attempt restores the internal value, source history, one-use grounding/escape guards, and tier-announcement history in `OperationAttemptBaseline` and discards later changes. Recovery cannot reduce below 0 or be repeatedly farmed from the same authored event.

If a single event crosses multiple tiers, feedback reports the applied change and final tier without firing contradictory repeated banners. If Restart Attempt restores a value already inside a higher tier, the HUD shows the correct tier and locks but does not replay historical entry feedback. New Game resets value, source history, peak, and one-shot recovery guards.

## 11. Content-authoring requirements

Every source/recovery defines stable event ID, trigger, amount/rate, cap, cooldown/one-shot rule, player-facing reason, audio/visual cue, George response, dossier wording, localization, and Restart Attempt treatment.

Authors must also declare whether the event can coincide with a world-minute cost, which system emits it, and how duplicate dispatch is rejected. Source and recovery amounts are approved by `GDR-PAR-010` and `GDR-TIME-009`; overlap, sampling, and caps for restricted-zone exposure remain provisional under `OPEN-PAR-001` until human pacing review; approved recovery locations and tier announcements are not provisional. The four balance runs of `GDR-TIME-008` are the reducer tests for these amounts.

## 12. Edge cases and prohibited shortcuts

No false clues, hallucinations, fake UI, control inversion, hidden modifiers, random spikes, curfew gain beyond the single onset event, outdoor walking decay, consumable relief, dialogue relief, generic reassurance button, ordinary-visibility gain, or duplicated gain from one event across systems.

No percentage accuracy/detection modifier, camera concern multiplier, actor-speed change, color-only critical warning, negative value, value above 100, duplicate tier announcement, printed Paranoia value anywhere in the UI, hidden tier math, or debrief inference from the final tier alone.

## 13. Removed behavior

`Pressure`; Calm/Watched/Panicked labels — the single label `Calm` returns as an approved tier name under `GDR-PAR-008`, while `Watched` and `Panicked` stay removed; accuracy/detection percentages; SPECIAL influence; Street-Tension input; night drift; passive decay; CalmTabs/Nicotine; recoverable breakdown — *recoverable* breakdown stays removed, and the terminal breakdown ending is `GDR-PAR-009`; numeric check penalties (−1/−2/−3) per the superseded `GDR-PAR-002`; combat modifiers.

- Superseded by `GDR-PAR-010`: the `GDR-PAR-004` rule that curfew causes no Paranoia. Curfew onset while outside the safehouse now adds `+5` once; the no-passive-recovery clause continues under `GDR-PAR-010`.
- Superseded by `GDR-TIME-009`: safehouse Rest removing `40` (`GDR-TIME-003`).
- Superseded by `GDR-PAR-011`: per-ability lock tiers (`fragile: uneasy` versus `fragile: shaken`), under which Steady Voice and Spot Patterns held until Shaken (70).
- Superseded by `GDR-UI-008`: the Paranoia slider in the protagonist lane (`GDR-UI-005`). Its no-number rule continues under `GDR-PAR-011`.

## 14. Post-MVP extensions

Additional authored stressors and recovery relationships may be added. Dishonest perception remains prohibited at every scope.

Future campaign content may make recovery socially or materially costly and may remember significant stress history. It may not restore `Pressure`, hallucination mechanics, hidden penalties, consumable farming, or a generic mental-health morality score without a new explicit design decision.

## 15. Human-play acceptance examples

- Ordinary public camera visibility causes no gain; being seen in a restricted zone raises Paranoia by 2 per second and names both sources.
- A contact conversation under direct observation adds exactly 5; the same conversation out of view adds nothing.
- Entering Uneasy visibly locks every `fragile` ability, Steady Voice and Spot Patterns included, each with the tier named as its reason; the blue vignette and the 60 bpm heartbeat start.
- At Shaken, nearby people turn toward the protagonist for 1.5 s and George's stage lines (`GDR-TIME-006`) keep only their first sentence, with no other George line shortened; at Breaking the tunnel vignette and 120 bpm heartbeat play.
- No Paranoia number appears anywhere; each change appears only on a cost chip or in a George line.
- Being outside the safehouse at 22:00 adds exactly 5 once; staying outside afterwards adds nothing without another source; being inside at 22:00 adds nothing.
- Pursuit start and interception each add 10; a forced breakaway adds 20 and 10 world minutes; Needle verification adds 5.
- Safehouse rest advances time by 30 minutes and subtracts exactly 15.
- Each grounding action advances ten minutes, subtracts exactly ten once, and cannot be repeated; the first qualifying difficult escape subtracts exactly five once.
- George speaks exactly once per attempt at each first entry into Uneasy, Shaken, and Breaking.
- Reaching 100 stages the surrender and produces the correct `failure.breakdown` ending and Restart Attempt state.
- One Suspicious transition cannot double-charge Paranoia through camera, network, HUD, and audio listeners.
- A gate consulted just below a tier boundary and again just above it shows exactly the newly locked ability with its tier reason, and a `hardened` control ability passes in both cases.
- Restart Attempt from a high-stress failed attempt restores the departure value, source history, tier, and locks exactly and clears later events.

## 16. Owning Linear ticket

`T7A` (`GET-216`) owns resource/tier/lock/save behavior; `T8A` (`GET-212`) owns surveillance-source gating and the difficult-escape event; `T9A` (`GET-213`) owns exact gate/George presentation; `T10A` (`GET-214`) owns the two grounding actions and tier-moment content under `T10` (`GET-210`).

Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-Y1` (GET-224) implements the `GDR-PAR-010` sources and amounts, Rest `−15`, the Uneasy lock, and the balance tests; `B1-V2a` (GET-219) the vignettes; `B1-V2b` (GET-220) the Paranoia bar in the protagonist card and George's shortened stage lines in the dock; `B1-V2c` (GET-221) the named Paranoia tier in Profile; `B1-A1` (deferred last, no registered key) the heartbeat; `B1-Y2` (approved spec only, no registered key) the Shaken glances; `B1-E1` (GET-230) and `B1-V5` (GET-229) the breakdown ending.
