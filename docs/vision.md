# REDACTED — Game Vision

*Living design guide for all agents (Claude, Codex, Antigravity). Owner: Deus (changes to §§2, 6, 7 are Size-L under `AGENTS.md` §4). Distilled from 2025–2026 design history on 2026-12-08.*

---

## 1. The Spirit of the Game

**Premise (Deus, 2026-11-22):**
> *«Людина якої не існує. Проти системи. Пройти квест, зламати режим … я не хочу бігти кудись або збігати. Треба міняти.»*

Tokyo, 2036. You play an American expatriate whose father disappeared in the battle for Miami. Miami is backstory. The hero stays in Tokyo. Fourteen months ago someone erased your municipal registry entry. Cameras read your face and return `UNTAGGED` (Ukrainian gloss: «без запису»). Through observation, timing, and HIDZU Corporation's own paperwork, you break institutional pillars of the regime one human case at a time while uncovering who erased you and what Operation Cold Iron ships.

### The Antagonist: Polite Infrastructure

No shouting dictator, boss fight, or warzone. The antagonist is smooth, rain-soaked civic infrastructure that sells itself as safety and efficiency: registries, delivery logs, schedules, queues, verification cameras, polite PA chimes, and forms that calmly stamp confiscated insulin *"Destruction certified by the warehouse."* The city talks about you only in the language of facilities management.

### Emotional Loop

Outside in the night rain, sight cones, tight schedules, and scrutiny raise Paranoia until your voice breaks on a simple lie and your hands shake on a cooler latch. Above the corner café sits one warm room where the rain fades behind glass and no camera looks. You never overpower the city. You learn how its procedures work and turn its contradictions against it.

---

## 2. Six Core Design Pillars

1. **Knowledge Is Progression:**
   Understanding how city systems work replaces XP, stats, gear, and arbitrary quest flags. Every institution (registry, cameras, warehouse logs, two-signature audits) runs on learnable rules. If a player discovers a physical or technical rule through Observation, paperwork, or a prior attempt, it works directly. Contacts give speed, safety, and social consent (such as Ban lending his name), without acting as arbitrary switches on physical doors.
2. **Paperwork Contradictions Drive Each Case:**
   Exposing the gap between lived reality and corporate paperwork drives every evening. The player spots a contradiction, gathers physical or documentary proof under surveillance, pairs the mismatches on the reconciliation board, and forces a lasting institutional change.
3. **One Dense Clockwork Quarter:**
   One compact, lived-in district plus focused interiors beats ten disposable levels. Evening schedules close some routes while opening other windows (crowds, acoustic cover, shift changes). Between nights, the same familiar quarter evolves around what you broke. Case 01 strips warehouse self-certification, so Case 02 imposes the two-signature rule on that exact street.
4. **Grounded Tactile Stealth, No Combat:**
   Direct movement with smooth corner-sliding (no A* pathfinding or safest-route steering), readable 2D sight cones, physical cover (`Shift`), and ordinary tools (clear vinyl umbrella against overhead cameras, camera terminal, circuit breakers). Public presence is never guilt. Entering restricted ground untagged, tampering with a device or cooler, or carrying stolen cargo is a rule-break. The network escalates only on observed rule-breaks and never reads hidden coordinates through solid walls.
5. **Two Core Resources: Time and Paranoia (No Health, No Stat Numbers):**
   Playing safe costs minutes, and rushing invites risk. Clocks, minute costs, and observation timers appear on screen. Character attributes, skill points, and dice math do not. Paranoia is the sole condition resource (`Calm → Tense → On the edge → Breakdown`). Its raw number is never printed on screen: players read only the meter, named tier, and tier thresholds. Abilities are binary (held or missing, lit or locked by stress, with no dice rolls). Paranoia locks fragile abilities and shakes your hands, and never hallucinates, fakes clues, or lies through the UI.
6. **Failure as Reconnaissance:**
   Capture, Breakdown, and Midnight are evidence-limited outcomes. HIDZU maps only what it actually saw, leaving unseen gaps blank. A failed night rewinds to departure, while a finished night is permanent. The player keeps what they learned, so hitting `Restart` tests a sharper hypothesis.

---

## 3. Full-Game Shape

- **Format:** Browser game (desktop keyboard and mouse, EN/UK), ~20-minute evenings, full `prefers-reduced-motion` support, and no audio-only critical cues.
- **Target Scope:** Five interlocking evenings (~2 hours total) inside one evolving Tokyo quarter plus focused interiors. Sized for a solo creator and AI-agent team so craft stays deep and scope stays bounded.
  - **Evening 1 (Playable vertical slice: `demo-0.3`, Slice C in progress):** Recover confiscated insulin for Lira's clinic (Lot 041), choose between Ban's borrowed name and the service route, expose the forged destruction extract, and strip the warehouse of self-certification.
  - **Evening 2 (Planned: Two Signatures):** Return to the same quarter after HIDZU reacts to Case 01 by requiring a second human signature on releases. Ban's and Lira's outcomes persist.
  - **Evenings 3–5 (Planned: Escalation and Resolution):** Follow registry audits and Operation Cold Iron shipping chains to uncover who erased your entry fourteen months ago. A planned **Curiosity Map** in `Case (J)` will replace step-by-step hints with connected evidence and open gaps (`?`).

---

## 4. Reference Games and Literary Voice

Use this table to settle taste, scope, and mechanic disputes:

| Reference | What We Take | What We Leave Behind |
| --- | --- | --- |
| **Outer Wilds** | Knowledge-gated progression, clockwork world shaped by time, curiosity-gap investigation, failure as recon. | Sci-fi time loop (finished nights persist) and meditative pace without urgency (our stakes are human and timed). |
| **Majora's Mask** | A tiny town whose schedule opens and closes distinct opportunities by the hour. | Three-day full world reset, fantasy powers, and combat. |
| **Papers, Please / Return of the Obra Dinn** | Bureaucratic contradictions, receipts, logs, stamps, and cross-checking as core gameplay. | Static desk-only play without street exploration or physical stealth. |
| **Disco Elysium / Pentiment** | Numberless binary identity, psychological pressure, sharp character writing, painterly mood, research-as-growth. | Walls of internal monologue, dice rolls, sprawling RPG trees, and skill-check math. |
| **Commandos / Invisible, Inc. / Mark of the Ninja** | Crisp 2D sightlines, readable patrol timing, cover, distraction, and fair cause-and-effect stealth. | Lethal stealth kills, combat grids, tactical weapons, and superhero gadgets. |
| **Richard Brautigan & Kurt Vonnegut** *(voice)* | Dry, deadpan absurd details colliding with grim reality, with humane survival humor under institutional madness. | Silly comedy, fourth-wall winking, and jokes that undercut real human stakes. |

---

## 5. Tone, Look, Sound, and Interface

- **Voice (Cold Noir + Brautigan–Vonnegut):** Cold noir by default. Keep lines short, dry, and tired, with at most one strange concrete detail per scene (a folded pharmacy-receipt paper crane, a guard's tablet reading *HAVE A VERIFIED EVENING* with a thumbprint smudged over *VERIFIED*). Humor never lands on the victim. Game rules show through character habits (*"After ten they wouldn’t sign for their own lunch."*), never as recited math. Keep strict EN ↔ UK parity (`ти` for humans, phone, and prompts; polite `ви` for HIDZU, guards, and PA).
- **The Pocket Phone:** An unnamed automated local bot inside a burner phone emitting crisp, clinical, mildly deadpan logs (`[LOG]`, `[CLOCK]`, `[SYS]`, `[CAM]`, `[BIO]`, `[CHECK]`). No name ("George" retired), no floating hologram orb, and no first-person buddy chatter.
- **Visual Direction (Editorial Neo-Noir):** August wet-Tokyo 40° isometric painted plates and a cohesive 4-direction painterly 2D cast. Never glossy 3D, neon cyberpunk, or pixel art. Semantic light: charcoal rain, warm tungsten amber for human life, café, safehouse, and deadlines, restrained cyan for active devices and Observation wiring, and crimson for real danger. Every person has a place and a job. No props are added for density alone.
- **Interface and Audio:** Minimal perimeter HUD (at least 90% unobstructed world), no hard-coded hex colors in HUD CSS, no kanji in UI, no permanent street minimap, no slide-over drawers, accordions, or tabs, no world-text pileups outside Observation (`O`), and no native browser tooltips. Original procedural audio drives weather, interior muffling, blackout silence, and audible Paranoia tension.

---

## 6. Out of Scope (Retired and Rejected)

Do not reintroduce any of these. All were deliberately cut across 2025–2026:

- **No combat or violence:** no turn-based AP combat, weapons, silent kills, takedowns, AutoBattle, EMPs, or boss fights.
- **No RPG stat bloat:** no SPECIAL or numeric attributes, XP, levels, Health, Stamina, hunger meters, crafting, weapon mods, shop economy, deep inventory, or drivable vehicles.
- **No sprawling sandbox or procedural filler:** no multi-biome open world, procedural quests or storylets, runtime LLM chat, or global karma, reputation, or gossip meters.
- **No escapist framing or old cast relics:** no "flee to Miami" goal, no fixed `Trace` operative, no `Courier/Cadet/Medic` backgrounds, no `Ghost/Wire/Force` packages, and no literal 2025 coyote-tin or barking-bag props (keep the literary tone and leave the old props behind).
- **No steering crutches or supernatural twists:** no A* pathfinding, safest-route planner, proximity auto-pickups, magic hacking, or supernatural events.

---

## 7. Six-Question Agent Design Gate

Before proposing or building any feature, mechanic, UI element, or evening beat, test it against all six questions. If any answer is **No**, cut or redesign before coding:

1. **Pillar fit:** Does it deepen *knowledge, contradiction, clockwork timing, grounded stealth, Time/Paranoia trade-offs, or recon-on-failure*?
2. **Boundary clean:** Does it avoid combat, stat math, steering crutches, HUD bloat, and retired relics (§6)?
3. **System truth:** Does the city react strictly to what it actually observed, with no psychic AI and no lying UI?
4. **Knowledge over flags:** Can a player who already knows a physical or technical rule use it without arbitrary dialogue switches? *(Social consent like Ban's signature stays a dialogue gate. Known Evening 1 legacy exception: Naila still gates `warehouse_service`, scheduled for cleanup.)*
5. **Craft parity:** Do visuals, audio, and EN/UK copy match Editorial Neo-Noir and the testable voice rule (§5)?
6. **Scope:** Does it reuse the existing quarter, cast, and core systems, and fit cleanly inside one agent wave?

**Tie-break priority** *(default; Deus may override per case)*: **System truth > Player knowledge > Readability > Atmosphere.**
