---
status: MVP
type: system-specification
tags: [actors, portraits, animation, character-appearance]
canonical: true
---

# Actors & Portraits

`GDR-ART-023` replaces the compact/v8 spatial and delivery freezes. Preserve mission semantics, named civic context, natural Neo Tokyo 2 architecture, dimensional HIDZU, the approved reference relationships, and rendering/state/cutout/publication machinery. Rebuild streets, placement, camera framing, and actor presentation together in a representative playable encounter. Historical coordinates, cameras, actor pixel targets, and composition counts are comparison evidence, not authority over the approved human/door/sidewalk/street/building proportions. Final proof uses the ordinary default New Game build.

Current generated raster atlases and whole-figure extraction are technical salvage. Reassess appearance, motion, readability, and portrait/world identity in the representative encounter; do not describe them as still being only procedural placeholders. T5/T6 integration proceeds together under `GDR-GOV-010`.

## 1. Player fantasy and purpose

Actors make the district feel inhabited, watched, and human rather than populated by tactical tokens or fantasy archetypes. The selected cover's authored appearance persists as the protagonist's identity; named contacts, security, civilians, and the verifier network's human presence remain recognizable through grounded silhouettes, facing, motion, interaction, coherent portrait presentation, and subtle integration with authored light. George remains visually distinct through the recovered non-human orb identity of `GDR-GEO-005`; he is not a thirteenth human actor or portrait. People walk, stand, and dress like near-future Tokyo: the city is Japanese, and the contacts are people the system does not see. This implements `GDR-PC-006`, `GDR-ART-001`, `GDR-ART-025`, `GDR-SET-008`, `GDR-ART-011`, `GDR-ART-014`, and `GDR-GEO-005`.

## 2. Player-visible verbs

- Review four authored cover appearances during cover-select and confirm the one playable Level 0 cover.
- Read an actor's identity, facing, idle state, movement, and interaction state in the world.
- Approach and explicitly interact with Lira, Naila, the courier Ban, human security, and authored civilian contexts where allowed.
- Read the matching authored identity presentation in character, dialogue, George, debrief, or other approved portrait-bearing surfaces.
- Distinguish protagonist, contacts, security, service/public civilians, and the private George AR presence without permanent labels.
- Read who the system recognises: residents and the courier wear a HIDZU badge with a cyan strip; Lira and Naila wear none (`GDR-SET-008`).

## 3. Starting state and prerequisites

- New Game presents four authored cover identities before world initialization; one is playable and three remain visibly disabled. There is no fixed Operative, mandatory Trace appearance, free-text name, numeric build, class, or package.
- Confirmation persists the selected cover and its authored appearance into the Level 0 run and compatible continuation data.
- Level 0 actors are rendered in Blender with the city's camera and light (`GDR-ART-025`). Walking uses eight directions with 8–12 frames, driven by real displacement; standing people have an idle pose; the demo poses are sitting, leaning, phone, coffee, trolley, and guard post. Sets share anchors.
- The twelve-set roster keeps the GET-206 roles: four protagonist presets, Lira, Naila, the courier Ban, two Hidzu Corporation security visual archetypes, and three civilian visual archetypes. Their looks and wardrobe are redone for Tokyo under `GDR-SET-008`, and each identity is approved from two or three portrait concepts per character (B1-C1). B1-C0 owns names, biographies, wardrobe, poses, and places in the Tokyo cast sheet. Places and jobs follow `GDR-SET-009` ([[20 Setting & Worldbuilding]]); exact schedules and per-stage counts remain `OPEN-CIV-001`. Art may not add gameplay roles or own counts, schedules, or authoritative placement.
- Human/world proportion is approved by `GDR-ART-014`; the exact shared runtime scalar is derived from the accepted GET-205 camera/export to reproduce that outcome. Character-creation/menu visual ownership remains unresolved in `OPEN-UI-002`; performance/load budgets remain unresolved in `OPEN-PERF-001`.

## 4. Complete happy-path behavior

1. The player reviews four visually distinct grounded covers, confirms the playable one, and sees the three future covers remain honestly disabled.
2. The selected protagonist identity appears consistently in the world and approved portrait-bearing surfaces.
3. World actors render at a human-readable scale with stable feet/anchor placement, correct facing, walking driven by real displacement, a living idle pose when standing, and the authored pose of their place (`GDR-ART-025`).
4. Lira, Naila, the courier, human security, and authored civilian groups remain visually distinguishable through grounded role/identity treatment and near-future Tokyo wardrobe (`GDR-SET-008`) rather than floating permanent labels or fantasy equipment.
5. Interaction presentation follows the authoritative actor and dialogue state. Portraits or identity panels, where authored, match the same character rather than creating a second identity.
6. At the requester-approved close normal frame and composed manual overview, actors remain readable against the accepted GET-204 city and dusk, blue-hour, and curfew states without appearing giant relative to architecture. Their foot anchors sample authored light regions and ease a subtle semantic amber/cyan tint without changing gameplay.

## 5. State model and transitions

- Protagonist identity transitions from unselected to one authored cover ID at confirmation; the cover supplies the stable appearance ID for the run, save, Restart Attempt, and continuation data.
- A world actor presents one authoritative state at a time (`GDR-ART-025`): walking in one of eight directions with 8–12 frames that advance with real displacement, standing idle, or one authored pose (sitting, leaning, phone, coffee, trolley, guard post).
- Presentation mirrors authoritative gameplay position, facing, movement, interaction, dialogue, and schedule state; sprite/portrait rendering never owns those transitions.
- Dialogue or another approved portrait-bearing surface selects the authored identity presentation for the same stable actor ID.
- Restart Attempt restores actor gameplay state from `OperationAttemptBaseline` while keeping the same protagonist appearance and authored actor identities.

## 6. Rules and tuning values

- Characters are rendered in Blender with the city's camera and light (`GDR-ART-025`). Walking uses eight directions with 8–12 frames, driven by real displacement; standing people have an idle pose; the demo poses are sitting, leaning, phone, coffee, trolley, and guard post. Twelve actor sets share anchors.
- Attack animation is not required because Level 0 contains no active combat loop.
- The protagonist has four authored cover appearances. There is no combinatorial body-part creator, independent appearance picker, or fixed Operative/Trace identity.
- Actor art follows graphic surveillance noir: grounded contemporary clothing and roles, readable midtones, strong ink silhouettes, restrained technology, and no fantasy-Neo styling.
- Identities follow `GDR-SET-008`: guards, patrol, café, stop, and passers-by are Japanese residents. Lira is a Filipina nurse of the unregistered clinic; Naila is an Indonesian former technical intern who cabled HIDZU cameras and lost her status when the programme ended; the courier is Ban Kenta, a Japanese insider (`GDR-SET-010`). Renaming changes only visible names and text; internal IDs and saves are unchanged.
- Wardrobe rules (`GDR-SET-008`, block-1 plan §8) for near-future Tokyo, a November evening in the rain:
  - Japanese layers: long coats, down jackets, work jackets. Navy, graphite, beige, olive. One accent per person.
  - Clear vinyl umbrellas. Rain capes on couriers. One or two of the six to eight people in view wear medical masks.
  - Every recognised resident wears a HIDZU badge on a lanyard with a thin cyan strip. Lira and Naila have none.
  - Security are Japanese guards (keibiin): navy uniform, peaked cap, white gloves, reflective stripe, red light baton. They bow. They carry a verification tablet.
  - Residents (which three ship: `OPEN-ACT-001`): a salaryman in a dark suit with a konbini bag, a schoolgirl with a cram-school bag, an elderly woman with a shopping trolley, a barista in an apron, an office worker with a laptop in the café.
  - Lira: light-blue medical scrubs under a dark parka, Crocs; paper cranes folded from receipts, the Japanese symbol of recovery (senbazuru).
  - Naila: a dark hijab, a contractor's work jacket with the HIDZU patch unpicked so its outline shows, a tool bag, a cracked tablet.
  - The courier: a rain cape, an insulated delivery cube on the back, a hand truck (daisha) with boxes, a helmet on a strap. Wears the badge.
  - The protagonist: American; a practical waterproof jacket and a backpack; stands out from the crowd by height and clothing.
  - Looks are approved from portrait concepts (B1-C1), not from this text.
- The protagonist, the patrol, and the occasional passer-by walk; a contact who leaves also walks away in the world (`GDR-TIME-007`). Everyone else holds a living pose at their place (`GDR-SET-009`).
- Frame size, anchor and pixel height: `OPEN-ACT-002` (`B1-C2`); people keep 80 px (protagonist) and 72–74 px (everyone else) (`GDR-ART-014`). Keep one shared runtime scale for all twelve actor sets. Calibrate world scale with the actual candidate city against the approved blend’s human/door/sidewalk/street/building relationships. Apart from those two heights, historical scalars and absolute body-pixel bands are evidence only; no compensating zoom or protagonist-only scale.
- Actor placement and visual bases must remain aligned with gameplay anchors, walkable surfaces, collision, interaction reachability, and depth ordering.
- `ActorLightRegion` metadata defines authored semantic amber/cyan regions. Runtime samples the strongest eligible region at each actor foot anchor, eases transitions, and applies a restrained tint only. Final strength and feathering remain open under `OPEN-ART-005`; the reversible baseline is strongest-region-only blending, `250 ms` easing, and restrained intensity.
- Lighting is presentation-only. It never changes actor movement, collision, detection, camera visibility, gate verdicts, schedules, or civilian knowledge.
- Cover-select/main-menu presentation may use the recorded `OPEN-UI-002` recommendation provisionally. `OPEN-PERF-001` has no approved target hardware, byte, memory, decode, or frame ceiling, so T6 records exact counts/bytes, estimated decoded texture bytes, requests, cold-load timing, and observed FPS but cannot pass a shipping-performance gate. Neither surface is final while its item remains open.

## 7. Inputs from other systems

- [[92 Character, Covers, Abilities & Research]] supplies the stable cover, authored appearance mapping, held abilities, and research state.
- [[41 Movement, Interaction & Observation]] supplies authoritative position, facing, locomotion, interaction, and focus state.
- [[42 Surveillance, Security & Civilian Behavior]] supplies security/civilian schedules and authoritative network behavior; art does not define detection.
- [[90 Dialogue]] supplies stable speaker IDs and approved portrait-bearing dialogue state.
- [[45 HUD & Information Architecture]] supplies cover-select, Character, dialogue, George, debrief, and target-viewport presentation surfaces.
- [[30 Art Direction (MVP)]] supplies world palette, scale relationship, projection, lighting, and graphic surveillance-noir criteria.
- `Level0LayoutContract` supplies actor anchors and valid ground surfaces.
- The visual manifest supplies `ActorLightRegion` metadata and semantic palette tokens.

## 8. Effects on other systems

- The selected cover appearance persists through autosave, Restart Attempt, debrief, and future compatible continuation; presentation never changes held abilities, gate verdicts, or route eligibility.
- Readable facing and movement let the player interpret human security, civilians, contacts, and public behavior, but visuals never create hidden perception or schedule state.
- Actor identity connects world interaction, dialogue speaker, dossier/debrief reference, and any portrait without adding trust, class, faction meter, or combat role.
- Consistent anchors and scale preserve collision, interaction, occlusion, camera coverage readability, and depth sorting.
- Animation state grants no stealth, movement-speed, gate, or surveillance modifier by itself.
- Light-region membership and tint grant no gameplay modifier and never become surveillance evidence.

## 9. UI, world, audio, and George feedback

- World actors use grounded silhouettes and readable direction/motion at the accepted normal and overview framings, against dusk, blue-hour, and curfew presentation without roof-floating or scale drift.
- Actors ease between neutral, semantic amber, and semantic cyan presentation as their foot anchors cross authored regions; no arbitrary per-actor tint is authored in scene code.
- Cover-select and Character surfaces show the selected authored cover and its appearance/ability identity through the approved or provisionally recorded `OPEN-UI-002` ownership split.
- Named-actor portrait presentation, where required by authored dialogue or debrief, uses the same stable identity and graphic-noir treatment as the world actor. Each identity portrait is a `256×256` PNG with one identity, no text, face/shoulders inside the central 80% safe area, registered provenance/hash/byte metrics, and a neutral diagnostic fallback.
- Movement and interaction animation align with authored movement/interaction audio from [[49 Audio]]; visual events do not fire unrelated gameplay state.
- George remains a private near-character AR presence visually distinct from a physical world actor. T6 supplies one separately registered transparent idle/base orb asset derived from the recovered pre-rewrite identity; the same dark circular body, cyan concentric core, axial markers, central point, and restrained framing must survive at gameplay scale. Proof placement is near the protagonist's upper-right at `28–36` screen pixels, suppressed while a full overlay owns focus, and excluded from collision, occlusion, depth, and world-state ownership. T9 owns final states, HUD/world placement, prompts, and suppression policy. Other actors do not react to him as a visible person.
- Contextual prompts may identify an available interaction, but permanent labels cannot substitute for actor readability.

## 10. Failure, recovery, and Restart Attempt behavior

- Missing, mismatched, misanchored, unreadable, or fantasy-styled actor/portrait presentation is an acceptance failure; it does not justify changing gameplay topology, actor identity, or role.
- If a visual asset cannot satisfy the complete matrix, the content remains unavailable for acceptance until corrected; no attack-capable or rejected fantasy asset silently replaces it.
- Restart Attempt restores authoritative actor positions, schedules, interactions, and protagonist appearance from `OperationAttemptBaseline` without stale dialogue, pursuit, tint transition, or animation ownership.
- Actor presentation cannot cause or resolve mission failure. Breakdown, capture, and deadline systems own failure and exact Restart Attempt state.

## 11. Content-authoring requirements

- Produce twelve coherent actor sets rendered in Blender with the city's camera and light (`GDR-ART-025`): walking in eight directions with 8–12 frames driven by real displacement, an idle pose, the demo poses (sitting, leaning, phone, coffee, trolley, guard post), shared anchor metadata, and stable actor-set IDs (B1-C2).
- Approve each identity from two or three portrait concepts per character (B1-C1) after the Tokyo cast sheet (B1-C0), and dress it by the wardrobe rules in §6.
- Produce four authored protagonist appearance presets and map each to compatible world and portrait/identity presentation.
- Produce matching `256×256` portraits for all twelve actor sets; every portrait maps to the same stable actor/appearance ID and grounded visual direction as its world set and records path, source reference, SHA-256, crop/safe area, compressed/decoded bytes, and fallback.
- Produce one separate `256×256` Takahiro Kobayashi civic-broadcast portrait with no embedded localized copy and one separate transparent George AR orb idle/base asset suitable for crisp HUD use and restrained world presentation; neither counts as an additional world actor set. The George asset must preserve `GDR-GEO-005`, cite the recovered `GeorgeOrbLogo` source in commit `49a4da7`, and must not use the current human-bust source as production input or fallback.
- Lira presentation shows a Filipina nurse of the unregistered clinic (`GDR-SET-008`). Her history with the protagonist, her seat on the cargo route, the beneficiaries and the seizure are fixed by `GDR-SET-011` to `GDR-SET-013`; wardrobe and pose follow `docs/specs/block-1/C0-cast.md`. Naila presentation shows an Indonesian former technical intern who cabled HIDZU cameras and lost her status when the programme ended (`GDR-SET-008`). Courier presentation shows a Japanese insider with a HIDZU badge; his name, biography and knowledge provenance are fixed by `GDR-SET-010`. George presentation may use the explicit reversible recommendation for `OPEN-NAR-009` without presenting it as approved hardware.
- Validate anchors, direction naming, frame order, scale, depth, interaction alignment, `ActorLightRegion` metadata, foot-anchor sampling, easing, semantic tokens, and all required lighting states before acceptance.
- Keep the derived shared runtime scalar reproducible and easy to recalibrate if the accepted camera/export changes. Entry-flow layouts and production asset budgets remain reversible while `OPEN-UI-002` and `OPEN-PERF-001` are provisional; resolve them before their final acceptance.

## 12. Edge cases and prohibited shortcuts

- No actor on a roof or outside its gameplay ground anchor; no sliding feet, direction swap, anchor jitter, or portrait/world identity mismatch.
- No walking frames without real displacement ("dancing in place"), and no standing actor without an idle pose (`GDR-ART-025`).
- No default cast that ignores `GDR-SET-008`: no non-Japanese guards, patrol, or residents, and no HIDZU badge on Lira or Naila.
- No permanent labels, oversized sprites, protagonist-only enlargement, strict-perspective unreadability, arbitrary per-scene scaling, or zoom-dependent counter-scaling that violates `GDR-ART-014`.
- No attack animation requirement, weapon pose, combat silhouette, fantasy operative armor, or package/class visual.
- No fixed Trace/Operative, background-dependent appearance, or appearance effect on checks and routes.
- No portrait text baked into assets; English/Ukrainian semantics remain in the content/localization layer.
- No use of actor visuals as authoritative collision, detection, schedule, or mission state.
- No human face, bust, body, portrait crop, or generic assistant emblem may replace George's recovered orb on any Level 0 actor, HUD, dialogue, fallback, or proof surface.
- No stacked light regions, gameplay effect, hard snap, broad wash, or amber/cyan tint stronger than the accepted restrained presentation.

## 13. Removed behavior

- `GDR-REM-001`: fixed Operative and mandatory Trace identity.
- `GDR-REM-002`: Ghost/Wire/Force packages and loadout-driven appearance.
- `GDR-REM-011`: fantasy-Neo actors, permanent labels, broad glow, and rejected presentation.
- Fourteen attack-capable fantasy sheets; the current contract is twelve grounded noncombat sets.
- `GDR-ART-005` (superseded by `GDR-ART-025`, 2026-10-18): `idle`/`move`/`interact` sheets with four frames per state as the actor animation contract. Walking frames that played without matching displacement are the rejected "dancing in place" result.
- Superseded by `GDR-SET-008` and `GDR-ART-025`: the default European cast, Naila as a former Hidzu Corporation network contractor (the earlier `OPEN-NAR-010` baseline), and the name Ban once B1-C0 replaces it.
- Earlier `+18%`, provisional `+15%`, and technical `0.64`/`0.96` scale claims as visual authority; `GDR-ART-014` replaces them with the measured locked-blend relationship.

## 14. Post-MVP extensions

- Future campaign locations may add grounded actor sets, portrait states, or new interaction animation only through a new authored content and performance decision.
- Attack/combat animation is not an approved extension: active combat was removed, while only a broader noncombat confrontation interface is postponed by `GDR-POST-002`.
- Additional appearance/build research is postponed by `GDR-POST-007` and creates no Level 0 dependency.

## 15. Human-play acceptance examples

- T6's current acceptance gate covers assets, manifests, pixel-derived validation, a neutral appearance-selection seam, and live protagonist/contact ground-anchor presentation. Character screen, dialogue/debrief, authoritative Restart Attempt identity, security/civilian schedules, and final entitlement-backed city integration are deferred/not checked until T7/T9/T10 or runtime promotion.
- `AC-L0-001`: review all four appearances through the neutral T6 selection seam, select each across repeat starts, and confirm the chosen identity appears in the safehouse. Final Character-screen and Restart Attempt proof belongs to T7/T9.
- Meet Lira, Naila, and the courier and compare their live world/portrait identity, fixed facing, idle, and interaction readability without permanent labels; inspect their complete movement matrices in the deterministic proof board until T8 owns authored schedules.
- Walk the protagonist in all eight directions and watch the patrol and a passer-by: feet do not slide and nobody "dances" in place; standing people idle; seated, leaning, phone, coffee, trolley, and guard-post poses hold at their places (`GDR-ART-025`).
- In the opening frame, residents and the courier show the HIDZU badge with its cyan strip; Lira and Naila have none; guards wear keibiin uniforms (`GDR-SET-008`).
- At `1440×900`, compare a clean normal-play crop with the approved blend and record the human/door/sidewalk/street/building ratios. All human roles share one base scale and zoom changes world-space sizes uniformly. Show the same actor treatment in motion, lit/occluded contexts, and portrait/entry/dialogue surfaces.
- Use dusk delivery activity and curfew security movement; distinguish civilian/service/security roles while authoritative schedules and surveillance remain unchanged by art.
- Trigger a live named-contact interaction and confirm both actor presentations return cleanly to idle. Final dialogue, Restart Attempt, and debrief identity continuity remains a T7/T9/T10 acceptance gate rather than evidence claimed by T6.
- Inspect all twelve portraits and Takahiro's broadcast portrait for identity/crop, then inspect George separately against the recovered orb source for silhouette, marks, provenance, fallback, HUD/world continuity, and absence of any human-bust substitution.
- `AC-L0-018`: at 1280x720, 1440x900, and 1920x1080, inspect the accepted close normal frame and complete mission-neighborhood overview across dusk, blue hour, and curfew; actors must remain grounded, readable, correctly anchored, and proportionate to accepted architecture.
- `AC-L0-029`: cross every authored light-region edge at all three viewports and in both languages; tint must follow the foot anchor, ease cleanly, remain subtle, and leave movement/detection unchanged.

## 16. Owning Linear ticket

`T6` (`GET-206`) owns grounded actors, portraits, four protagonist appearances, George/entry-flow visual presentation, and the twelve-set asset contract. `T10B` (`GET-215`) owns `ActorLightRegion` metadata, runtime foot-anchor sampling/tinting, validators, and live visual acceptance under parent `T10` (`GET-210`). `T3` (`GET-203`) supplies runtime/layout anchors; `T8` (`GET-208`) supplies security/civilian state; `T9` (`GET-209`) supplies character/dialogue/HUD integration.

Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-C0` (approved cast spec under GET-217) owns the Tokyo cast sheet and the courier's Japanese name (`GDR-SET-008`); `B1-C1` (GET-226) owns two or three portrait concepts per character; `B1-C2` (draft, no registered key) owns the Blender-rendered actors, walk, idle, and poses (`GDR-ART-025`). `B1-W3` (GET-228) places people at their places and `B1-Y2` (approved spec only, no registered key) runs them by stage (`GDR-SET-009`, `GDR-TIME-007`).
