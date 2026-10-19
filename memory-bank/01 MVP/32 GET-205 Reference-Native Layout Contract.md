---
status: MVP
type: system-specification
tags: [get-205, layout, level-0, reference-native, mission-legibility]
canonical: true
---

# GET-205 Reference-Native Layout Contract

## Current bounded preview — 2026-10-16

Current requester directive: “вже краще, давай фіксуй і роби далі”. The requester accepts `art/blender/get205/composition-frame/accepted-2026-10-16/composition.png` as the composition basis after the no-Goal, single-HIDZU-episode experiment. `acceptance.json` pins the source, frame, scripts, reference and protected HUD/pipeline files. This accepts the spatial basis; it does not accept the complete MVP, a release, or all historic ticket requirements.

On 2026-10-16 the requester also accepted the live ordinary-New-Game result: “ок finally це вже добре, можеш робити проміжні коміти і продовжувати”. This authorizes scoped intermediate local commits and continuation from this scene, without a Goal. It does not authorize a new layout/HUD/pipeline direction, push, or final MVP closure.

The bounded continuation transfers that exact source into ordinary New Game: live hero/worker/security/transit actors, worker hint, physical closed barrier, service bypass, medkit locker, return, capture/retry and persistence. Source-ground footprints and camera projection derive from the accepted scene. No renewed street widening, source rescaling, HUD redesign or pipeline replacement is authorized by this continuation. The existing broader specification below remains a separate full-MVP target, not a claim that the short encounter implements it. Current proof and remaining gates are recorded in `progress/GET-205.md`.

### Accepted-scene gameplay follow-up — 2026-10-16

The current requester asks to deepen NPC interactions, bypass and completion while preserving this composition, HUD and pipeline. The worker offers separate route and patrol questions; the guard explains the access refusal. Both conversations pause simulation and grant only the selected knowledge. Neither contact is required for the bypass. The existing actor identities and world geometry are unchanged.

At the service locker, the player previews and confirms extraction. OPEN-INT-001's six-visible-second baseline remains a reversible trial. The patrol and street clock run throughout; E or movement interrupts, retaining elapsed time without granting the case or inventing another cost. A watched player must lose attention before starting. The same public crossing receives the recovered case through explicit confirmation once attention is Clear. The episode debrief reports actual contact knowledge, checkpoint use, detection, attempt/time and interruptions. This finishes the bounded HIDZU recovery only, not Lira's full transit/Miami chain. Continue retains consequences and cancels transient conversations/actions safely.

### Bounded guard response trial — 2026-10-16

The accepted episode patrol now reacts to witnessed restricted entry, checks only the last position actually seen, then walks back to its interrupted route. OPEN-SUR-003 supplies the provisional eight-second search, four-second Pursuit step-down and three-second Suspicious recovery. Recovery requires physical source cover and no current observation; public-boundary crossing is not a reset. Ordinary public visibility cannot start suspicion. The existing bounded concern/capture thresholds remain unchanged; this does not deliver the wider camera/Needle network. Pause freezes search and recovery; Continue retains evidence, and retry clears the attempt. Source geometry, composition, actor identity/scale, HUD and rendering pipeline remain fixed. The rear west-facing pause lasts eight seconds in a 26-second circuit so the six-second extraction and retreat have a readable window. Patrol speed and route stay unchanged. The physical service-screen context remains eligible when the guard returns out of range, while any renewed observation or leaving cover interrupts recovery.

## 1. Player fantasy and purpose

Level 0 is a compact playable Tokyo mission neighborhood, not a diorama surrounded by filler. From ordinary play the player reads public life, the HIDZU destination, the real checkpoint that blocks the direct route, a visible terminal, and a shadow bypass without an explanatory overlay.

This specification implements `GDR-ART-023` and the delivery authority in `GDR-GOV-010`. It preserves the proven mission grammar and production machinery from `GDR-ART-019` through `GDR-ART-021`, but supersedes their exact v6 streets, coordinates, parcel field, collision, probes, and camera freeze. Reference 2 owns the screen-space street hierarchy and city-density relationship. Live playability owns the final spatial contract.

## 2. Player-visible verbs

- Leave the safehouse and enter the public street.
- Read the life street, HIDZU-controlled street, checkpoint, blend context, terminal, and bypass from the world.
- Reach and use the public terminal.
- Test the closed checkpoint and understand that private access is blocked.
- Reach the service entrance through the shadow bypass.
- Blend at the authored transit queue while its staged group is present.

## 3. Starting state and prerequisites

- The operation still begins at 18:30 with the existing movement, interaction, mission, persistence, HUD, surveillance, George, and clock systems.
- Commit `54dfdeae` remains the recoverable production/pipeline baseline. All v6, dense-r2, composed-r3, and composed-r4 scenes and renders remain historical evidence; none is mutated in place.
- The rejected composed-r4 city is not a spatial baseline. It proved that natural-scale source placement, provenance, HIDZU geometry, look development, state delivery, cutouts, and publication machinery are salvageable, but its playable core, perimeter ring, exact coordinates, collision, probes, and camera are not accepted.
- The new recovery candidate uses a distinct versioned layout/art identity recorded in `progress/GET-139.md` before implementation. Historical v8/compact identities remain recoverable and are never silently overwritten or republished.
- `kitbash-reference2-blend-concept-v1.png` owns the core composition relationship: tight three-arm junction, life street up-left, controlled HIDZU street up-right, gate and tower in one glance, compact street walls, and alleys as shadow seams. It supplies no production pixels or source identity.
- `canvas-quality-target.png` continues to own the wet blue-black material and lighting relationship. `GDR-ART-012` through `GDR-ART-016` remain in force.
- The current authority package and complete affected Linear descriptions must pass contradiction/traceability review, a separate documentation commit, and semantic readback before runtime changes begin.

## 4. Complete happy-path behavior

1. The player leaves the safehouse approach and enters a compact public street.
2. The life street opens toward the transit shelter and café; the HIDZU destination and real barrier sit on the competing controlled arm.
3. The player reaches and uses a visible public terminal.
4. The closed barrier physically blocks direct private access and its presentation agrees with collision.
5. The player identifies and follows the darker eastern bypass.
6. The bypass reaches the service entrance while the direct gate remains closed.
7. Restart Attempt restores the player and gate through the existing `OperationAttemptBaseline` semantics.

## 5. State model and transitions

The layout introduces no new mission phase:

| State | Direct HIDZU route | Bypass | Visible contract |
|---|---|---|---|
| Pre-departure | Not entered | Not entered | Safehouse approach and city threshold are readable |
| Public approach | Closed | Open | Barrier, guard, beacons, and Needle identify the restricted boundary |
| Verification resolving | Closed | Open | Existing verification feedback runs; no GET-208 trespass behavior is invented |
| Authorized passage | Open | Open | Barrier blocker is removed and the direct lane becomes traversable |
| Failed verification | Closed | Open | Barrier remains solid; bypass remains available |
| Restart Attempt | Closed | Open | Player, barrier, and mutable mission state restore from the attempt baseline |

Private space begins beyond the barrier. The barrier is gameplay collision, not set dressing.

## 6. Rules and tuning values

### 6.1 Authority split

Preserve exactly:

- mission sequence and route purposes: safehouse approach → life street → junction → HIDZU gate → terminal → eastern bypass → service entrance;
- stable semantic IDs and interaction meanings;
- closed-gate/open-bypass/reset outcome semantics;
- the seven named T5 civic/security context roles (three transit passengers, two café patrons, one public guard, and Needle), while T8 owns additional mission-required actors/schedules; this is not a cap on the full-slice cast;
- Neo Tokyo 2 source ownership, named provenance, natural proportions, dimensional HIDZU construction, wet-noir look, and the existing state/cutout/publication/runtime machinery.

Supersede and regenerate:

- every exact v6/composed-r4 road polygon, parcel, coordinate, anchor point, collision region, probe coordinate, and camera target/clamp;
- the 27-parcel or 56-body placement as a spatial invariant;
- the perimeter megastructure ring, roads-to-nowhere, unnamed exterior, and tiny-core/large-frame relationship;
- the 22-static/four-dynamic coordinate fixture. Its outcome semantics survive, but its points do not.

### 6.2 Reference-first live plan

- Build a tight Y-intersection from the fixed reference relationship: public approach from below, life street up-left, HIDZU-controlled street up-right, and a real barrier across the controlled arm with private space beyond it.
- Put the HIDZU landmark directly above and behind the checkpoint in normal-play screen space. Destination and obstacle must be readable in one glance.
- Stage the transit shelter, café, and authored people on the life street. The public terminal must face the approach and read before HUD explanation.
- Keep one permanent darker bypass beside the checkpoint. Its mouth must be visible from the junction and must reach the service entrance while the direct gate is closed.
- Extend behind the approach by grammar: safehouse quarter, logistics depth beyond the gate, and a service alley. Do not add a second mission center.
- Public routes target `2.0–2.4u` clear width; alleys target `1.0–1.4u`; street-facing setbacks are `0–0.5u` except named entrances, fixtures, and alley mouths.
- At least `80%` of each core street edge is bounded by a parcel or declared fixture, excluding junctions, entrances, and alley mouths.
- Every visible ground region is a named road, sidewalk, court, crossing, entrance apron, or gameplay fixture. Unnamed visible ground above `10%`, a road terminus, or a void run fails.

### 6.3 City composition and source relationship

- The live greybox composes the city as continuous street walls, not a tiny playable island inside a perimeter ring.
- Each street-facing block contains at least three building identities. No non-HIDZU identity owns more than `20%` of the visible building mask in a required frame.
- The maximum-zoom overview contains at least `20` meaningfully visible building identities and substantial city fabric on the lower, left, upper, and right sides. A hidden, token, or fully occluded body does not count.
- Ordinary street walls remain low/mid-rise. HIDZU is the only mission-dominant skyline author. Other tall masses support depth and edge framing without becoming a wall around the core.
- The greybox may use authored parcel volumes. After greybox acceptance, each production parcel is refitted with a real Neo Tokyo 2 building/body at one uniform source scale. Independent-axis fitting, structural cropping, proxy facades, and generated replacement architecture remain prohibited.
- A top-down plan and projection preflight are internal tools only. They may reject bad geometry cheaply, but they cannot substitute for the required live frames and route.

### 6.4 Fixtures and authored presence

- Exactly three transit passengers occupy one shelter/bench composition: two seated, one standing.
- Exactly two café patrons are seated at the life-street frontage.
- Exactly one public guard occupies the checkpoint apron and never blocks the public route or bypass.
- Needle is visibly associated with the gate approach.
- Three terminal semantics survive; their coordinates are re-authored from the current candidate. At least one public terminal is plainly visible from the junction approach.
- Random NPC allocation, a service guard, delivery population, wandering ambience, and baked people remain prohibited in GET-205.
- `blend.public_queue` remains active only with its authored group. `blend.delivery_activity` stays unavailable until GET-208.

### 6.5 Camera, scale, and required views

- Keep the `45°` azimuth / `30°` elevation projection family.
- Derive normal play from the approved blend’s human/door/sidewalk/street/building proportions and preserved HUD/world balance. Record measured target relationships before evaluating the candidate. Historical `68–80 px` / `74 px` actor targets are comparison evidence, not an override of that reference.
- Regenerate target, follow offset, zoom, clamp, and overview from the working mission composition; retain a reproducible checkpoint after each internally verified candidate.
- Required live evidence before Blender is exactly: normal-play junction at `1440×900`, full overview at `1440×900`, mobile sanity at `390×844`, and one continuous normal-controls route.
- Normal play must preserve the five unaided reads: destination, obstacle, blend, hack, and sneak.
- The overview must read as one compact city. It fails if the playable neighborhood is a small island, if a giant perimeter wall dominates it, or if any frame edge exposes void, unnamed ground, a floor diamond, or a road-to-nowhere.
- Mobile may crop secondary architecture but must preserve destination, obstacle, public-life context, and the shadow alternative.

### 6.6 Live route and regenerated probes

The acceptance route is continuous and uses the real player, collision, HUD, anchors, interactions, camera, and runtime-owned actors:

1. Leave the safehouse.
2. Reach and read the transit/café life street.
3. Reach and interact with the visible terminal.
4. Confirm the closed barrier blocks private access.
5. Use the shadow route to reach the service entrance.

Before spatial implementation, focused checks pin these outcome semantics while allowing coordinates to change. After internal live verification, regenerate static/dynamic probes, anchors, collision, camera values, and rollback digest from the candidate. Final requester acceptance remains pending; no historical coordinate fixture is copied forward.

### 6.7 Internal composition gate

Inspect reference composition, city continuity, human scale, mission legibility, block identity, camera/edge safety, and route/collision honesty in live normal-play, overview, and mobile frames. Each critical criterion needs concrete visible evidence; a self-rating or average cannot promote a visibly weak candidate.

Change one variable class per corrective pass. If two attempts fail the same overall criterion, diagnose and revise the underlying approach before further small adjustments. Retain applicable semantic/source validators. Recalibrate stale coordinate/camera diagnostics only against declared reference relationships before evaluating the replacement, never to disguise a failure.

### 6.8 Recoverable integration checkpoint

After internal live verification, record geometry, named ground, gate/bypass, anchors, presence slots, collision/probes, route graph, camera relationships, reference measurements, screenshots, and the normal-control route. This is a reproducible integration baseline, not a permanent creative freeze or requester acceptance. Later changes must preserve mission semantics and rerun affected live proof. Source architecture, all states, cutouts, publication, actors, HUD, and the complete mission remain required.

### 6.9 Full-slice integration sequence

`SPECIFICATION_COMMIT → COMPLETE_FUNCTIONAL_MISSION → LIVE_COMPOSITION_AND_REPRESENTATIVE_ENCOUNTER → SOURCE/ACTOR_TREATMENT → COMPLETE_AUTHORED_SLICE_AND_STATES → DEFAULT_NEW_GAME_PLAYTHROUGHS → AUTOMATED_CLOSEOUT → REQUESTER_ACCEPTANCE`

Internal gates permit coordinated implementation across existing owners under `GDR-GOV-010`. No per-child implementation commit or intermediate requester art approval is required for this Goal. Source provenance, reference proportions, semantic route checks, and final requester acceptance remain mandatory.

### 6.10 Current recovery authority — 2026-10-15

`GDR-ART-023` replaces the compact/v8 spatial and delivery freezes. Preserve mission semantics, named civic context, natural Neo Tokyo 2 architecture, dimensional HIDZU, the approved reference relationships, and rendering/state/cutout/publication machinery. Rebuild streets, placement, camera framing, and actor presentation together in a representative playable encounter. Historical coordinates, cameras, actor pixel targets, and composition counts are comparison evidence, not authority over the approved human/door/sidewalk/street/building proportions. Final proof uses the ordinary default New Game build.

**Earlier delivery authority — 2026-10-15; its single-owner clause is replaced by `GDR-GOV-012` (`GDR-GOV-010`, `GDR-ART-023`, `GDR-UI-006`):** the requester authorized one coordinated full-slice delivery with one implementation owner. After the separately validated specification commit, wire and play the complete mission before final city art. Internal integration/visual gates replace per-child implementation-commit and requester-acceptance prerequisites for this Goal. Preserve good historical/current UI and the rendering pipeline; rebuild rejected city/actor presentation. Final acceptance, implementation commits, and Linear Done remain with the requester. OPEN recommendations remain explicit reversible trials, not approvals.

## 7. Inputs from other systems

- [[41 Movement, Interaction & Observation]] supplies movement, collision, interaction, camera ownership, and observation behavior.
- [[42 Surveillance, Security & Civilian Behavior]] supplies existing verification, camera, Needle, and guard states; GET-205 adds no detection or pursuit logic.
- [[44 Safehouse, Save & Restart Attempt]] supplies spawn, departure, attempt baseline, and reset behavior.
- [[48 Actors & Portraits]] supplies every person as a separate runtime actor.
- [[80 Day-Night Cycle]] supplies phase boundaries and the 750 ms complete-set transition contract.
- [[30 Art Direction (MVP)]] supplies source provenance, wet-noir treatment, color semantics, HIDZU identity, and actor/world proportion.

## 8. Effects on other systems

- `Level0LayoutContract`, anchor positions, collision, camera defaults/clamps, occlusion regions, proof starts, minimap framing, and position-pinning tests regenerate together from accepted v8 data.
- Stable semantic IDs, route purposes, interaction meanings, objectives, clock rules, HUD behavior, dialogue, persistence semantics, profile selection, and state-delivery interfaces remain stable.
- The gate remains a real dynamic navigation boundary tied to existing verification state.
- Downstream GET-208+ work remains parked until GET-205 is requester-verified `Done`.

## 9. UI, world, audio, and George feedback

- The world, not a waypoint or answer-key overlay, communicates destination, obstacle, blend, hack, and sneak.
- HIDZU has one dominant modeled identity. Secondary signs remain small and subordinate.
- The barrier, booth, beacons, guard, and Needle declare the restricted boundary; state animation and collision agree.
- The shelter, authored passengers, café, and patrons communicate public life and blending.
- Terminal fixtures face the approach and remain visible devices, not floating labels.
- Audio threshold anchors move with their semantic locations. George and HUD retain existing behavior.

## 10. Failure, recovery, and Restart Attempt behavior

- Closed gate collision blocks only the direct controlled lane; it never blocks public circulation or the bypass.
- Restart Attempt restores the accepted v8 spawn and closed-gate baseline without retaining historical coordinates.
- A failed greybox candidate changes no Blender source, state asset, public asset, or default runtime path.
- A failed render, validator, or publication later leaves the current production root intact.
- Initial art-load failure remains visibly fatal; transition failure retains the current complete set and retries through the existing contract.

## 11. Content-authoring requirements

- Implement the v8 diagnostic through Phaser's existing vector city path with the real player, collision, HUD, interactions, camera, and runtime actors. It must not load or republish Blender plates.
- Keep one versioned v8 manifest as source for named ground, building volumes, gate/bypass, anchors, fixtures, population slots, collision, route outcomes, camera derivation, and proof frames.
- Add red-first tests for the semantic route and dynamic gate outcomes before new geometry implementation.
- Capture the exact reference frame, normal desktop, overview, and mobile evidence from the live runtime. Record the internal scorecard and reject sub-seven candidates without requester review.
- After layout lock, derive a new Blender scene from immutable source work. Refit the measured catalog to the verified candidate parcels with uniform transforms and named collection/object/material/native-bounds/hash provenance.
- Reopen the derived master with zero missing external images. Never overwrite a donor or depend on deleted temporary caches.
- Preserve dimensional HIDZU construction and prove `HIDZU` forward with an unambiguous `D` in low-sample required-camera previews.
- Apply the locked wet-blue-black look and bounded purposeful clutter only after source architecture passes.
- Generate people-free states and runtime-owned population only after live blue-hour acceptance.

## 12. Edge cases and prohibited shortcuts

- Do not restore v6/composed-r4 coordinates because code or tests already contain them.
- Do not solve a bad frame by moving only the camera while retaining a bad city, or by building a giant perimeter ring around a tiny core.
- Do not use offline plan metrics, asset counts, provenance counts, or a green route fixture as visual acceptance.
- Inspect and reject weak internal variants without requesting approval of unfinished fragments. Present the complete candidate only after concrete composition, mission, and state evidence.
- Do not weaken a validator or recalibrate a threshold after a candidate fails.
- Do not start Blender, state, cutout, mobile-art, runtime-publication, or production-default work before requester layout acceptance.
- Do not bake actors, allocate random NPCs, add synthetic architecture, use camera-visible proxy envelopes, non-uniformly scale source buildings, or replace dimensional signs with planes/decals.
- Do not import reference pixels into production assets.

## 13. Removed behavior

- Exact v6/composed-r3/composed-r4 street, parcel, coordinate, collision, probe, and camera authority.
- The rule that all 29 v6 anchors and the 22-static/four-dynamic coordinate fixture remain fixed.
- The perimeter-megastructure approach and any requirement to use every catalog body once.
- Top-down plan approval as the requester-facing layout lock.
- Numeric success that can promote a visually rejected city.
- The composed-r4 candidate as current progress toward art production.
- Random ambient NPC allocation and decorative-only checkpoint treatment.

## 14. Post-MVP extensions

- Interiors, extra playable districts, vehicles, delivery population, wider civilian schedules, and deeper trespass/security behavior remain outside GET-205.
- Non-walkable backdrop city is an edge/composition requirement, not a reachable district.

## 15. Human-play acceptance examples

### Documentation gate

- `GDR-ART-022`, this contract, the complete GET-205 Linear source/description, Architecture, Art Direction, Roadmap, readiness, and progress control all agree that mission grammar survives but exact v6 geometry does not.
- The documentation-only commit contains no runtime, Blender, public asset, generated evidence, or unrelated work.

### Live greybox gate

- At `1440×900` normal play, measured human/door/sidewalk/street/building relationships match the approved blend, the city feels street-level, and destination, obstacle, blend, hack, and sneak read without an explanatory overlay.
- At `1440×900` maximum zoom-out, the scene reads as one compact city with substantial architecture in all quadrants and no tiny central island, perimeter wall, void, unnamed exterior, or road terminus.
- At `390×844`, destination, gate, public-life context, and the alternative route survive.
- The player completes the five-step continuous route with normal controls and truthful collision.
- All seven composition criteria have concrete live evidence before the final candidate is shown; numerical self-ratings cannot establish acceptance.

### Source-hero gate

- Every visible production building resolves to real Neo Tokyo 2 geometry at uniform scale with complete provenance and zero missing images after reopen.
- HIDZU remains dominant and its dimensional sign reads forward with a clear `D`.
- The live blue-hour frame preserves the accepted layout, five mission reads, actor scale, current HUD, and the existing ART-016 material/light bands.

### Final live gate

- Dusk, blue hour, and curfew remain registered to identical geometry and collision.
- Direct and bypass routes work under normal controls; state transitions, jumps, rewinds, failures, retry, disposal, profiles, occlusion, actor feet, overview, and mobile evidence pass.
- Requester verification of the exact committed build is required before GET-205 becomes `Done`.

## 16. Owning Linear ticket

`T5` (`GET-205`) owns the v8 live layout recovery, source-derived city refit, collision/camera/occlusion regeneration, wet blue-black states, publication, and live proof. `T8` (`GET-208`) owns expanded detection, trespass, pursuit, wider security/civilian behavior, and the deferred delivery blend.
