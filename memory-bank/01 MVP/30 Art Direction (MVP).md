---
status: MVP
type: system-specification
tags: [art-direction, city, blender, hud, actors]
canonical: true
---

# Art Direction and Blender World Pipeline

`GDR-ART-023` replaces the compact/v8 spatial and delivery freezes. Preserve mission semantics, named civic context, natural Neo Tokyo 2 architecture, dimensional HIDZU, the approved reference relationships, and rendering/state/cutout/publication machinery. Rebuild streets, placement, camera framing, and actor presentation together in a representative playable encounter. Historical coordinates, cameras, actor pixel targets, and composition counts are comparison evidence, not authority over the approved human/door/sidewalk/street/building proportions. Final proof uses the ordinary default New Game build.

**Earlier delivery authority — 2026-10-15; its single-owner clause is replaced by `GDR-GOV-012` (`GDR-GOV-010`, `GDR-ART-023`, `GDR-UI-006`):** the requester authorized one coordinated full-slice delivery with one implementation owner. After the separately validated specification commit, wire and play the complete mission before final city art. Internal integration/visual gates replace per-child implementation-commit and requester-acceptance prerequisites for this Goal. Preserve good historical/current UI and the rendering pipeline; rebuild rejected city/actor presentation. Final acceptance, implementation commits, and Linear Done remain with the requester. OPEN recommendations remain explicit reversible trials, not approvals.

## Accepted-scene contact integration — 2026-10-17

The accepted HIDZU hero, guards, civilian atlas, architecture, camera and registered source layers remain unchanged during full-mission integration. Only the temporary Lira/Naila aliases use the additional `public/characters/hidzu-contacts/atlas.png`, declared in `HIDZU_CONTACT_ACTOR_MANIFEST`. `source.json` records the source hash, sixteen measured transparent regions, direction rows and per-frame horizontal foot anchors. The renderer grounds each region at its measured lower edge and scales it to the accepted 72-pixel contact height; frame whitespace never determines apparent body scale.

This atlas preserves medical/systems-contact identity cues from recoverable historical references while matching the accepted cast's proportions and treatment. It is not a replacement for the accepted hero or a new city look. The sprite validator checks exact package inventory, source checksum, bounds, alpha and full silhouette. In-world review remains required: ordinary camera, matched feet, named contact binding, both locales and the full mission. The historical twelve-set export remains separately validated; its existence alone does not certify the accepted scene's presentation.

World annotations keep each named contact silhouette visible. Transit information sits above the shelter, and name/interaction labels do not overlap; actor scale, placement and HUD treatment are unchanged.

## H3 world-graphics follow-up target — 2026-10-23

`GDR-ART-028` / B1-W4 (GET-231) records the request to bring the gameplay world's graphics toward `art/references/b1-v10/h3-balanced-v8/H3-balanced.png` (SHA-256 `302b89e5a485bba0ba2caf44cd9317ed4f50a61f9a1106e506780b817aee237b`). This is a requested future visual target, not a delivered or accepted runtime candidate. Its authority covers world render quality, balanced cool/local-warm materials, readable midtones, restrained wet reflections, coherent in-world people and physical surveillance cues. All menus, HUDs, portrait panels, labels and AR/companion graphics shown in the frame are excluded.

The package specification is `docs/specs/block-1/W4-h3-world-graphics.md`. It builds on delivered W1/W2 work; W3 is parked and is not a prerequisite (Deus, 2026-10-24). It preserves accepted geography, camera, human scale, cast identities and source provenance, and requires ordinary New Game visual proof. It does not reopen those packages or alter their recorded acceptance evidence; W4 owns any later reference-led appearance changes. New cast models/animation remain C2's responsibility. Deus prioritized this implementation on 2026-10-24 after parking W3. No W4 production build is yet accepted.

## 1. Player fantasy and purpose

Level 0 should feel like a real Tokyo district whose ordinary public life has been reorganized around corporate identity control. The visual fantasy is not neon spectacle or fantasy noir; it is the unease of being a recognizable human body in a beautiful, legible, comprehensively watched city.

The locked direction is **graphic surveillance noir**: a wet blue-black ambient field, strong ink silhouettes, readable midtones, cold institutional surfaces, localized sodium practicals, restrained technology cyan, and crimson reserved for real danger. Reflections and material response must be authored at source in Blender; a warm beige/ochre grade, dry/matte roads, generic neon spectacle, or tint-led substitute is outside the direction. Art must serve navigation, surveillance, hiding, blending, dialogue, and escape before atmosphere.

## 2. Player-visible verbs

The art must make it possible to:

- distinguish walkable street, sidewalk, alley, entrance, obstacle, and inaccessible mass;
- identify cameras, current coverage, connected terminals, and the verifier drone;
- recognize contacts, security, civilians, hiding contexts, and blending contexts without permanent labels;
- read the two timing approaches and three traversal loops from urban form;
- find the medkit cache, optional manifest, safehouse, and outbound terminal through knowledge-appropriate landmarks;
- understand day/curfew changes without losing actors, geometry, or interaction readability;
- use the four-lane HUD and major overlays without surrendering the world to interface chrome.

## 3. Starting state and prerequisites

- Stable mission semantics are authoritative: safehouse, contacts, logistics objective, direct/service approaches, route purposes, dynamic-gate outcomes, and required gameplay behavior survive. `GDR-ART-022` supersedes every exact v6/composed-r4 spatial freeze and requires a live v8 greybox to establish replacement streets, anchors, collision, probes, and cameras before source art. [[32 GET-205 Reference-Native Layout Contract]] owns that split.
- The requester identifies Neo Tokyo 2 at `/Volumes/Elements/Backup/Downloads/Game/Neo Tokyo 2` as owned; the repository records that assertion but does not contain acquisition-specific entitlement evidence.
- Blender `5.0.1` is the authoring environment.
- Level 0 uses one outdoor master scene, one 2:1 isometric projection family, a close player-scale camera plus validated maximum zoom-out, and a runtime 64×32 projection contract.
- Raw licensed geometry is never committed.
- Generated `.blend` files remain untracked.
- The requester has confirmed ownership and explicitly authorized Neo Tokyo 2 as the production base. Raw vendor geometry and textures remain outside Git. Versioned recipes, manifests, transforms, original gap-fill assets, semantic metadata, validators, and flattened game derivatives may be committed through the normal visual-acceptance gate.
- [[31 GET-204 Visual Rebuild Quality Contract]] remains historical GET-204 source-quality evidence; [[32 GET-205 Reference-Native Layout Contract]] is the binding current layout/visual acceptance specification.
- Four durable references divide authority. `art/references/get205/kitbash-reference2-blend-concept-v1.png` is approved AI-assisted previsualization and now owns the literal core street/mission plan, hero composition, and human/door/sidewalk/street/building proportions, but never production geometry or source provenance. `art/references/get204/canvas-quality-target.png` owns render/material/light quality; `art/references/get204/street-play-target.png` owns normal-camera intimacy, inhabited social staging, surveillance readability, and HUD/world balance but not actor size; `art/references/get204/dense-city-target.png` is a secondary overview-density check only. Reference 2's human-head George depiction remains non-authoritative and superseded by `GDR-GEO-005`.
- `GDR-ART-015` governs translation rather than literal tracing: production matches the blend's massing, value hierarchy, source relationship, and proportions, while AI-generated rooftop garnish and baked people carry no authority. A quieter source-traceable roof is preferable to synthetic density.

## 4. Complete happy-path behavior

1. GET-205 first derives `get205-reference-native-v8` as a live Phaser greybox from Reference 2's screen-space street hierarchy while preserving mission semantics and dynamic outcomes rather than historical coordinates.
2. The greybox uses the real player, HUD, collision, interactions, camera, and exactly seven runtime actors. It must clear the seven concrete composition criteria, normal-play, overview, mobile, five-question, and continuous-route gates before any Blender work.
3. The neighborhood stages safehouse/backstreet, public life street, controlled HIDZU street, logistics depth, and service/sneak bypass as one readable mission.
4. The city uses mostly low/mid-rise continuous street walls, resolved corners, compact ordinary streets and service alleys, no oversized plaza, and at most one restrained Hidzu Corporation landmark.
5. Roads, sidewalks, curbs, crossings, alleys, setbacks, entrances, drainage, public furniture, utilities, and service details are authored as part of the city rather than a flat board beneath freestanding objects.
6. Accepted visual geometry is back-propagated into the shared layout contract so collision, entrances, occlusion, masks, anchors, and rendered streets agree before each gate is committed.
7. The controlled approach reads as a pedestrian verification lane rather than a vehicle checkpoint: queue rails and ground arrows establish flow, and an eye-height illuminated instruction panel makes the commitment rule readable before entry.
8. Three recurring display fixtures keep distinct jobs: transit departures/civic clock, verification procedure/verdict/manual review, and sector-scoped Hidzu Corporation advisory. The advisory fixture supports two readable lines at normal zoom.
9. Dusk, blue hour, and curfew share one wet blue-black material and ambient baseline. Blue hour is the canonical hero/reference balance; dusk is the least dark with more active windows and localized amber practicals; curfew has fewer lit windows, a darker ambient field, stronger surveillance sources, and sparse red threat accents.
10. Runtime actors, population, Needle, camera indicators, interaction feedback, George, and the current HUD remain live layers above people-free environment exports. GET-204 does not redesign HUD behavior or information architecture.
11. The first current gate is one live material-free v8 greybox at normal play and maximum zoom-out, plus mobile and the complete route. After internal live verification, a source-traceable blue-hour live hero precedes state export, ray-tested cutouts, publication, and complete live review.
12. Fixed-viewport screenshots and human play—not asset counts, validators, offline composites, or internal ratings—determine visual acceptance.

## 5. State model and transitions

The GET-204 world-art lifecycle is:

`MISSION_SKELETON → REFERENCES_LOCKED → FULL_DISTRICT_MASTER_COMPOSITION → QUALITY_LOOKDEV → LIVE_RUNTIME_INTEGRATION → REQUESTER_ACCEPTANCE → GET_204_CLOSEOUT`

- Composition, lookdev, and integration use internal review captures but are not separately accepted products.
- The next requester-facing candidate must prove Reference-2-style normal play, Canvas-target visual quality, and a complete minimum-zoom district together.
- Failure at any stage returns to the responsible variable class. It does not unlock downstream tickets or get hidden with labels, fog, grading, or checklist evidence.
- No visual checkpoint is committed before the requester accepts the complete live evidence.

The authorized full-slice recovery lifecycle under `GDR-GOV-010` / `GDR-ART-023` is:

`VERIFIED_RECOVERY → SPECIFICATION_COMMIT → COMPLETE_FUNCTIONAL_MISSION → LIVE_COMPOSITION/REPRESENTATIVE_ENCOUNTER → COMPLETE_SOURCE/ACTOR/STATE_DELIVERY → DEFAULT_NEW_GAME_PROOF → AUTOMATED_CLOSEOUT → REQUESTER_ACCEPTANCE`

- The live gate preserves mission grammar, semantic IDs, exactly seven authored roles, source/runtime machinery, and dynamic outcomes while regenerating exact geometry, anchors, collision, probes, and cameras.
- Facade identity, materials, lighting, state bakes, cutouts, and runtime publication do not begin before requester approval and commit of the live greybox.
- Failure returns only to the responsible variable class. One candidate reaches the requester; a second miss triggers root-cause review rather than a third blind tweak. Historical donors remain intact.

Presentation states are aligned environment asset sets from one immutable geometry and camera registration:

- `dusk`: the least-dark wet blue-black state, with the most active windows and localized amber entrance/lamp pools;
- `blue-hour`: the canonical hero/reference balance, with cool ambient structure, crisp wet-road reflections, restrained cyan devices/accents, and localized amber practicals;
- `curfew`: fewer lit windows, a darker ambient field, stronger declared surveillance sources, and sparse threat-specific red without crushed walkability.

Blue hour becomes authoritative at `20:00` and curfew at `22:00`. Their complete texture sets prefetch at `19:50` and `21:50`. At a boundary the old complete set stays visible until every target texture is ready, aligned replacement layers crossfade over `750 ms`, and only then may the old layers and textures be destroyed. Direct jumps load the actual target state; Restart Attempt and hydration rewinds may load an earlier state. A generation token rejects stale asynchronous completions. Failed transitions discard the partial target and retain the current complete state with an observable diagnostic; an initial-state failure is visibly fatal rather than partial or silently substituted.

## 6. Rules and tuning values

### City structure

- Level 0 is the compact reference-native outdoor Tokyo mission neighborhood in [[32 GET-205 Reference-Native Layout Contract]], embedded in a source-backed outer city—not four blocks, nine isolated landmarks, a decorative plate, or buildings arranged on an empty board.
- Preserve stable semantic IDs, mission beats, direct/service route purposes, runtime systems, and the three traversal purposes. Do not preserve old route polygons, footprints, anchors, or coordinates.
- The core is a tight three-arm junction with the life street up-left and controlled HIDZU street up-right; the safehouse extends behind the camera and one service/sneak seam bypasses the real gate.
- Building rhythm is continuous source-built street walls with one dominant HIDZU landmark. Lower and left foreground edges use substantial architecture, not one-floor filler; tall masses may crop at normal play so the player feels inside the city rather than above a model.
- Street hierarchy combines compact ordinary streets, crossings, sidewalks, and tight service alleys. Street-facing setbacks are `0–0.5u`; large plazas, monumental boulevards, unnamed ground fields, roads to nowhere, and visible plate edges are excluded.
- Every visible ground area is a named road, sidewalk, court, crossing, apron, alley, or gameplay fixture. Unnamed bare ground is at most `10%` of the district mask, and no unnamed run reaches a supported viewport edge.
- Non-walkable Neo Tokyo 2 city mass extends at least one complete maximum-zoom viewport beyond every playable edge. Camera clamps and zoom bounds must make the scene appear continuous at every supported viewport and follow position.
- Curated lived-in detail is required where it makes scale and place credible: awnings, restrained planters, bins, civic signs, kiosks, utilities, drainage, barriers, and parked service vehicles. Random filler, repetition, and navigation-obscuring clutter are rejected.
- The v6 hero's bounded clutter layer concentrates on the life street and junction: source-traceable storefront/roof detail plus project-authored stalls, awnings, vending machines, poles, catenary wires, bins, planters, roadside cabinets, small shop boards, and non-emissive district-wayfinding fixtures. Most street-facing parcels carry one restrained identity cue, but authored route-state content remains GET-214-owned. Every object records provenance and a building-identity, navigation, surveillance, human-scale, or civic-atmosphere purpose; no detail may intrude into a protected route or staging sight wedge.
- The long-term city contract uses small authored civilian/service groups rather than a simulated crowd. During the GET-205 v6 rebuild, `GDR-CIV-003` removes random ambient allocation but retains a bounded mission-stage minimum: two seated plus one standing transit passenger, two seated café patrons, one public restricted-area guard, and Needle. These presentations are runtime-owned, occupy the exact plan slots, and never enter environment plates. `blend.public_queue` is valid only while its actual group and schedule are active; `blend.delivery_activity` remains unavailable until GET-208 authors it.

### Color and value

- Core palette: blue-black, charcoal, cold slate, muted teal, bone, and localized sodium amber.
- Amber is confined to visible windows, entrances, and lamp falloff. It cannot carry the frame as a global grade.
- Technology cyan identifies declared screens, cameras, terminals, Hidzu Corporation technology, and a small named set of non-directional building-integrated facade identity seams. It is scarce and never becomes wayfinding, a route marker, street-edge lighting, a floating panel, or generic architectural neon.
- Dirty crimson identifies confirmed threat and Pursuit, not neutral architecture.
- Lighting direction remains consistently upper-left for baked assets.
- Midtones remain readable. Curfew cannot collapse actors, road edges, entrances, and building bases into one black band.
- Roads and sidewalks are rain-darkened source materials with crisp specular response, roughness breakup, and authored puddle masks. Bloom, ripple blur, and post-render reflection compositing cannot supply the wetness contract.
- Camera readability uses the same wet material truth: a small status LED, IR glint, and restrained pavement sheen/reflection indicate nearby discovered hardware without painting a universal cone. Exact discovered geometry remains an Observation layer.
- Needle's neutral patrol lamp is warm-white or restrained amber. Crimson appears on Needle only during active verification or `Pursuit`, then returns visibly to neutral; a red idle lamp is a rejection condition.
- The public transit shelter provides the physical base for `blend.public_queue`. Its bench visibly supports two or three seats and records the exact seat count; a separate standing envelope records its own capacity. Art never implies more occupants than the geometry can honestly hold.
- Practical lights must be anchored to visible sources and respect the aligned environment state.

### Block 1 wet light (`GDR-ART-024`)

- The accepted block receives the 2026-08-10 wet recipe (`art/blender/get205/manifests/wet-blue-black-v4.json`): wet asphalt and sidewalks from source-rendered Cycles reflections, cool facade grading, cyan only on devices, red only on threats, amber only in windows, entrances, and lamps.
- The pass recolours existing lights only. Geometry and camera are frozen by fingerprint; no light is added, moved, or turned.
- Colour target (step B, saturated by requester decision 2026-10-19): at most 55% neutral pixels and a 69–75% cool share of chromatic pixels, measured by the frozen ruler `docs/specs/block-1/tools/palette_balance.py`. Only the requester changes the ruler.
- The requester accepted the W1 look 19r1 outside that target (2026-10-20): 63.4% neutral, 7.9% warm, 28.4% cool, 78.3% cool share. Street objects of B1-W2 keep each value within 2 points of 19r1 (requester decision 2026-10-22); nobody re-cools the world to reach the original target.
- Plates ship at 1× (1586×992) for DPR 1 and 2× (3172×1984) for DPR 2.
- Lit/dim/off windows 15/15/70 is provisional until the requester's visual review.
- The trees of the 2026-08-10 bake are objects, not light; they belong to block staging (B1-W3), not to this pass (F0 §11).
- Light keeps the meaning of block law 6 (`GDR-SET-009`): warm is windows, the café, and shop windows; cyan is screens and terminals; red is HIDZU alarm; blue night is the base.
- Exact material, light, and render values live in the work-package specification `docs/specs/block-1/W1-wet-light.md` (B1-W1).

### Active GET-205 production path

`GDR-ART-023` replaces the compact/v8 spatial and delivery freezes. Preserve mission semantics, named civic context, natural Neo Tokyo 2 architecture, dimensional HIDZU, the approved reference relationships, and rendering/state/cutout/publication machinery. Rebuild streets, placement, camera framing, and actor presentation together in a representative playable encounter. Historical coordinates, cameras, actor pixel targets, and composition counts are comparison evidence, not authority over the approved human/door/sidewalk/street/building proportions. Final proof uses the ordinary default New Game build.

- The accepted GET-204 recipe, recoverable `get205-four-block-baked-v3`, wet-blue-black v4, rejected v5/v6/r9j, committed dense-r1/dense-r2, and rejected composed-r3/r4 evidence remain immutable. The recovery layout is `get205-reference-native-v8`; its later runtime identity is `get205-reference-native-production-v8`. No prior identity is mutated or silently republished.
- The protected baseline is mission grammar, semantic IDs, direct-gate/bypass/reset outcomes, exactly seven authored roles, Neo Tokyo 2 provenance, natural source proportions, dimensional HIDZU geometry, look, and delivery machinery. V8 regenerates every exact street, anchor, collision region, probe coordinate, and camera value.
- Historical v6/dense/composed/v8/compact camera constants and absolute actor pixel targets remain comparison evidence. Derive candidate camera/actor scale from the approved reference proportions; record measured relationships before judging the candidate.
- Normal play preserves the approved human/door/street/building proportions and existing HUD/world balance. Maximum zoom-out is the widest edge-safe complete-neighborhood view. Tall buildings may crop; no supported frame may show a plate edge, floor diamond, void run, road terminus, or unassigned exterior.
- After layout lock, v8 uses separate source-traceable building identities and ray-tested cutout/depth anchors. Every placed building that can occlude an actor across the full camera/zoom domain receives its own layer; continuous walls may not be merged and no fixed cutout count may omit a real occluder.
- A Blender catalog probe measures every Neo Tokyo 2 building once: immutable source hash, structural footprint/height, canonical `3 m/u` footprint, street-facing sides, corner capability, style/material family, and height class. The composer places those buildings with one uniform X/Y/Z normalization. Non-uniform fitting, axis squeeze, height-only stretch, structural cropping, and parcel-shaped replacement bodies fail.
- After live layout lock, each production block is fitted frontage-by-frontage with natural-width source buildings. Ordinary blocks form the Reference 2 low/mid-rise street wall; only authored skyline slots may exceed it, with HIDZU dominant. The accepted live geometry may adjust within its frozen clearance envelope to receive natural source footprints, but source buildings are never axis-fitted to arbitrary boxes.
- Every v8 production parcel must visibly resolve to an actual Neo Tokyo 2 building or kit-bashed source assembly. The manifest names the KB3D source collection, retained objects/materials, measured native bounds, street-face orientation, uniform transform, block/style/zoning assignment, placed bounds, and authored modifications per parcel. No donor collection repeats inside one supported rendered view. Camera-visible proxy bodies, low filler slabs, painted window rectangles, emissive decals, or generated facades cannot satisfy this gate.
- Historical GET-204/v4/v5 donor masters remain read-only. The new versioned v6 master may append from them, but it owns the durable repair: remap every used image to the local licensed cache or pack it into the derived scene, save, reopen, and prove zero missing external images before any render. A runtime remap count is diagnostic only; unresolved images or mutation of a donor master fail the gate.
- Real facade relief is compared with the accepted composed plan's structural footprints and street-wall masks. Bounded relief admits modeled frames, balconies, ledges, storefronts, crowns, pipes, and roof equipment; it does not permit source scaling, street-wall drift, or movement of a protected route, anchor, fixture, gate, bypass, or clearance.
- The barrier is a real dynamic navigation boundary across the HIDZU-controlled street. Private space lies beyond it. The eastern sneak seam remains permanently traversable; detection/trespass behavior remains GET-208-owned.
- HIDZU identity is built geometry, not a camera cheat. The tower uses a projecting vertical steel sign assembly with facade brackets, mount rails, a dark sign box/returns, the hex mark, and dimensional extruded letters with restrained emissive faces; the checkpoint uses the same construction language for its box sign and small unit plates. Banner planes, image decals, and post-render signs are prohibited. The final modeled wordmark uses a high-quality condensed industrial face in the Reference 2 family; every required preview must read `HIDZU` forward, with an unmistakable `D`, before the full hero render.
- After the internal live review verifies the recovery layout, source/facade work adds detailed warm and cold windows, controlled cool-white/cyan fixtures, sparse red threat sources, rich labels, one dominant HIDZU tower, the restricted entrance, and authored transit/café presence. Random ambient allocation remains prohibited. Dressing must rerun the mission-legibility masks: keep the sneak mouth unlit and high-contrast against the gate, preserve the transit group's declared bench slots and readable shelter screen, and keep Needle visibly tied to the gate approach.
- The v8 photographic finish is applied only after real source geometry, clutter, materials, lighting, and mission reads pass: restrained depth fog for aerial separation, physically motivated practical falloff, the established AgX/Filmic wet-blue-black grade, and subtle neutral grain. It is not a tint layer, bloom substitute, reflection composite, or concealment method; reference pixels never enter production.
- The blue-hour gate uses the accepted v8 camera at normal play and maximum zoom-out, with live current-HUD evidence at `1440×900`, plus `reference | candidate | delta notes`, a `200%` facade crop, and a `200%` road/reflection crop. No offline crop or old hero pin substitutes for the live result.
- After internal hero verification, render aligned people-free dusk, blue-hour, and curfew masters from the immutable accepted v8 geometry/camera registrations at edge-safety-derived, tile-aligned dimensions. Rebuild desktop/mobile backgrounds, ray-tested per-identity foregrounds, collision, placement/depth metadata, hashes, and position tests from that recipe.
- Build every state/profile derivative into staging, validate the complete matrix, then atomically replace the public asset root. A failed render, budget, hash, topology, or publication check leaves current production assets intact. The production manifest remains schema v2 with state-nested file data and one typed phase resolver; no parallel legacy schema is supported.
- Page-stable profile selection, explicit `?visualTreatment=get204-1` diagnostics, current-phase-only preload, `19:50`/`21:50` prefetch, `20:00`/`22:00` boundaries, generation-token stale-load rejection, `750 ms` complete-set crossfade, retained-current-state failure behavior, and post-transition GameObject/texture disposal remain required. Environment tint/atmosphere overlays do not regain color authority.
- Production v5's `7 MiB` desktop / `2.5 MiB` mobile transfer ceilings and `200 MiB`/`50 MiB` one-set decoded-residency targets remain planning evidence, not automatic v8 acceptance. After the camera/canvas/cutout domain freezes, report measured per-state transfer and one-/two-set residency and resolve any required budget change through `OPEN-PERF-001` before export promotion.

Rejected-as-final but retained pipeline evidence (2026-08-25): dense-r2 proved immutable scene handling, three aligned states, schema-v2 publication, camera clamps, 19 ray-tested foreground identities, the complete live route, and green closeout checks. It did not prove a good city. The source scene used 57 arbitrary parcel envelopes and independently fit source X/Y/Z to them; saved transforms visibly distort buildings to roughly one quarter or one third of native width. The requester therefore rejected dense-r2's block composition while retaining its mission geography, real source catalog, HIDZU, wet-noir look, and render/runtime machinery. Commit `54dfdeae` remains the rollback baseline only.

Rejected implementation evidence (2026-08-11): the wet-blue-black v4 pipeline and three-state runtime remain recoverable, but the requester rejected the live result as too dark, too sparse, weak in window/facade identity, over-open between buildings, and cluttered by randomly allocated NPCs. The fixed comparison measured `52.05%` near-black pixels and `2.68%` detail-edge coverage in the live blue-hour frame versus `39.93%` and `4.29%` in the locked blend. The v4 assets, state transition work, and validators are technical salvage only; they do not satisfy the new massing or visual gate and do not authorize an implementation commit.

### Historical GET-205 pipeline evidence

The following records describe the earlier pre-four-block GET-205 generator and remain useful for selective salvage. Its manifest, Blender builder, Node runner, validator, mutation runner, and seven package entrypoints were retired from the active tree on 2026-08-10 and remain recoverable from commit `7a6bba7`. They are not the active runtime, do not constrain the accepted GET-204 composition, and do not satisfy current visual acceptance.

- `art/blender/get205/manifests/hidzu-visual-grammar.json` is the single palette, semantic-role, device-shape, civic-message, and color-independent-cue grammar consumed by validation and Blender generation.
- The retired `hidzu-treatment.json` hash-locked the then-current GET-204 source manifest, scene recipe, layout contract, master-scene metadata, base transforms, camera, canvas, anchors, and semantic-mask inventory.
- The historical `level0-tokyo-unchanged-kit-v2` and `level0-tokyo-hidzu-treatment-v1` identities describe that retired nine-block evidence only; neither is an active runtime or validation contract.
- The provisional treatment declares nine placement-scoped material overrides, 24 gameplay/civic additions, six practical-light sites with visible emitters, three geometry-identical schedule states, and a fixed 17-capture review matrix.
- Semantic masks and exported anchors are immutable T4 inputs. GET-205 copies the validated T4 mask derivatives byte-for-byte and validates every anchor value rather than repainting gameplay topology.
- The treatment pins the exact T4 art-manifest hash and a canonical semantic registration digest. T5 validation compares mask identity, path, cell, pixel origin, dimensions, bytes, and content hash to T4 rather than accepting matching mask names alone.
- Palette tokens, schedule values, material transforms, public-message assignments, grammar identities, and surveillance-state cues are Blender inputs rather than descriptive metadata. Generated evidence records their canonical digests, object bindings, visible text ownership and actual wrapped font-body hashes, color-independent state silhouettes, measured palette coverage, material ownership, and per-addition world bounds; anchor additions must remain inside their declared semantic clearance, while facade additions must remain on their measured source placement.
- The Node runner holds a generation lock and renders only into an ignored run-scoped staging root. A complete `all` run is validated as one directory, moved into an immutable version directory, validated again, and exposed through an atomically replaced `current` symlink. A post-swap readback is part of publication and restores the prior pointer before rejecting the new run. Partial runs are retained as noncanonical trials and cannot replace `current`; any prerequisite, Blender, validation, publication, or readback failure leaves the prior complete pointer intact unless the filesystem itself rejects rollback, in which case the new immutable run is retained rather than leaving a dangling pointer.
- Generated `.blend` files remain ignored. Earlier tiled layers, captures, and `runtimeReady: false` evidence remain historical diagnostics; accepted GET-204 flattened derivatives must enter the complete live runtime and may be versioned after requester approval.
- Suspicious and Pursuit captures in this ticket are visual presentation hooks, not proof of the GET-208 surveillance mechanics.

### Projection and runtime

- Runtime base projection: `64×32`, `2:1` isometric.
- Normal play uses a close 2:1 isometric frame with the protagonist in the lower-center lead area and the dock of `GDR-UI-008`: 186 of 1080 pixels at 1920×1080, scaled by the HUD unit at other sizes. Under `GDR-ART-023`, derive body scale from the locked blend’s relative proportions rather than a historical absolute pixel target. All human actors share one base scale; zoom changes the world uniformly without counter-scaling actors.
- Maximum manual zoom-out reaches a deliberately composed complete mission-neighborhood overview while source-backed city continues one full viewport beyond every visible edge. The dense-city reference supplies the coherence/density relationship without expanding the playable level scope.
- Building, collision, entrance, mask, and depth anchors derive from the shared layout contract and export metadata.
- Generated environment layers must not be upscaled blurry composites, mismatched-angle plates, or per-building collage assembled independently in Phaser.
- Normal play hides the district boundary. Manual minimum zoom may reveal the whole authored composition, but never missing city edges, repeated plates, floating bases, clipping, voids, or corruption.
- Foreground buildings use selective fade only when they occlude the protagonist or a required interaction; broad translucency and x-ray duplication remain prohibited.

### Actors and portraits

- Twelve grounded actor identities keep the GET-206 roles: four protagonists, Lira, Naila, the courier Ban, two Hidzu Corporation security archetypes, and three civilian archetypes. The city is Japanese, the contacts are people the system does not see, and wardrobe follows the near-future Tokyo rules recorded in [[48 Actors & Portraits]] (`GDR-SET-008`).
- Characters are rendered in Blender with the city's camera and light, so they carry its shadow on the asphalt and the glow of lamps and screens. Walking uses eight directions with 8–12 frames, driven by real displacement; standing people have an idle pose; the demo poses are sitting, leaning, phone, coffee, trolley, and guard post (`GDR-ART-025`). No attack animation is required.
- Identities are approved from two or three portrait concepts per character (B1-C1).
- Foot anchors remain stable within two pixels.
- Actor presentation is calibrated with the reference-native mission camera so the protagonist, nearby civilians, contacts, and security reproduce the human/door/sidewalk/street/building relationship in the locked KitBash blend. One shared runtime scalar may be derived to meet that relationship; it is an implementation value, not a second visual authority.
- Actors sample authored `ActorLightRegion` metadata at their foot anchor and ease a subtle semantic amber/cyan tint. `OPEN-ART-005` owns final tint strength/feathering; its reversible baseline is strongest-region-only blending, `250 ms` easing, and restrained intensity.
- World sprite, portrait, dialogue identity, and role silhouette must match.
- Takahiro Kobayashi receives a propaganda/broadcast portrait; George receives separate AR orb presentation art derived from the recovered pre-rewrite identity, never a human face or bust.

### GET-206 provisional actor implementation inventory

- Source references are versioned under `art/actors/get206/`: the twelve-figure grounded cast board, the matching portrait board, and deterministic recipe `get206-grounded-actor-v2`.
- The tracked generator publishes through an isolated staging/swap boundary and emits 12 actor directories, 288 state/direction sheets, 1,152 frames, 12 identity portraits, Takahiro's broadcast portrait, George's transparent AR base, pixel metrics, integrity hashes, and four proof boards. Exact reproduction is checked separately from publication.
- Runtime identity is manifest-driven. Stable ownership is limited to `player`, `contact`, `security`, or `civilian`; the active Level 0 scene loads only the selected protagonist plus Lira, Naila, and Ban. Missing or corrupt production art uses a neutral diagnostic figure and fails production acceptance; removed fantasy sheets are never fallback.
- Live fixed-viewport evidence proves the four protagonist selections and three contact anchors without permanent labels. The portraits are coherent and readable, while the normalized world sprites remain deliberately simple/provisional and are not accepted production-quality character art merely because their matrix validates.
- Security and civilian records are reusable visual archetypes only. T8/T10 retain names, counts, schedules, placement, detection, and mission ownership.
- This inventory implements the superseded `GDR-ART-005` contract. `GDR-ART-025` sets its replacement (B1-C1, B1-C2).

### HUD

- The persistent bottom dock follows the May 2026 structure (commit `40b94f13`) in the current palette: a rounded dark-glass dock with four glass cards 1.2/1/1.05/1.05, pills, and labelled bars — district minimap, protagonist (cover, Paranoia bar, abilities), George (cyan orb and message card), current step (five-step progress). The world is not visible under the dock (`GDR-UI-008`).
- The dock is 186 of 1080 pixels tall at 1920×1080 and scales with the HUD unit at other sizes (`GDR-UI-008`). The evening timeline sits top centre; Paranoia stays in the protagonist card; below 0.8 scale the HUD uses compact mode.
- Visual language (`GDR-UI-007`): blue is the base, Paranoia, system, and buttons — steel `#5c97d6`, buttons `#2f63a2`, glass `rgba(15,21,31,.84)`, lines `rgba(81,118,151,.45)`, muted text `#8d97a6`, text `#e6e9ef`. Amber `#eaa243` marks only the current step, time, and action cost. Red `#ee3c2f` means danger. Cyan `#6bd1ea` is George and city screens only. Every colour is a semantic token.
- Type (`GDR-UI-007`): DM Sans and DM Mono for Latin, Onest and IBM Plex Mono for Cyrillic, all bundled locally.
- Panels are dark glass (`GDR-UI-007`): `rgba(15,21,31,.84)` with a 10 px backdrop blur, 10 px corner radius, fine rules in the line colour, and restrained shadows.
- World labels share the HUD style: DM Mono 14 CSS pixels on dark glass, constant on-screen size at any zoom, rendered at device pixel ratio. Places are marked by labels and objects, never by rings on the asphalt (`GDR-UI-009`).
- No viewfinder corners, no turquoise, no amber theme (`GDR-UI-007`).
- No broad glow, glossy reflections, blur stronger than 10 px, oversized cards, decorative scanlines, viewfinder corners, or world-obscuring chrome.

## 7. Inputs from other systems

- [[11 Level 0 Vertical Slice Contract]] defines mission flow and player-facing priority.
- [[41 Movement, Interaction & Observation]] defines camera, zoom, focus, interaction, and occlusion needs.
- [[42 Surveillance, Security & Civilian Behavior]] defines truthful surveillance geometry and device states.
- [[45 HUD & Information Architecture]] defines persistent and modal information.
- [[48 Actors & Portraits]] owns actor-specific art/content requirements.
- [[49 Audio]] defines audiovisual transition pairing.
- [[95 MVP Readiness Checklist]] defines evidence states and fixed captures.
- [[04 Engineering/Building Positioning Runbook]] governs measured alignment after the new layout is accepted; it does not preserve rejected topology.

## 8. Effects on other systems

- Semantic masks define runtime walkable/blocked classification, device/entrance/hiding anchors, and validation evidence without overriding authored gameplay rules.
- Urban composition makes route, line-of-sight, hiding, and blending decisions readable.
- Actor scale and value hierarchy determine whether surveillance play is human-centered.
- Lighting layers select schedule atmosphere but do not change detection geometry.
- Actor-light tint is presentation-only and does not change detection, movement, collision, checks, schedules, or civilian behavior.
- HUD styling communicates objective, neutral information, technology, time, and danger consistently through the semantic tokens of `GDR-UI-007`.
- Prop and landmark selection determines what the minimap and dossier can reference credibly.

## 9. UI, world, audio, and George feedback

- Current objective/action has strongest local emphasis; actors and active observation/threat come next; traversal and entrances next; architecture next; ambience last.
- Camera coverage is a restrained ground/world layer and never paints whole buildings cyan.
- Foreground treatment may temporarily clarify a required actor or interaction but cannot make the city broadly translucent or lift duplicate actors over roofs.
- Known devices share a repeated Hidzu Corporation visual grammar across world, minimap, terminal, and HUD.
- Propaganda, screens, transit notices, and civic messaging express institutional control without replacing playable information.
- Audio cues are anchored to visible camera, drone, terminal, curfew, entrance, and interaction sources.
- George’s floating AR orb is private, light, and subordinate to the protagonist. World and HUD versions preserve the same dark circular body, cyan concentric core, axial markers, central point, and restrained framing; it cannot become a human portrait/bust, resemble an armed companion, or obscure route geometry.

## 10. Failure, recovery, and Restart Attempt behavior

- A missing/invalid initial production state fails visibly with diagnostics; it cannot show a partial state or silently substitute another state. A transition failure retains the current complete state, discards partial target assets, emits an observable diagnostic, and retries at the next synchronization or reload.
- Zoom corruption, seam exposure, anchor drift, detached shadows, unreadable curfew values, or required-object occlusion fails the visual gate.
- The pipeline must reproduce a known export from versioned recipe/manifests without committing raw licensed geometry.
- Restart Attempt, New Game, direct Wait jumps, and hydration rewinds must select the correct aligned visual state from world-clock state without stale layers from a previous run. A generation token prevents late asynchronous loads from displaying the wrong state.
- Restart Attempt and scene rebuild clear transient actor-tint interpolation and resample the restored foot anchors deterministically.
- If visual and gameplay geometry disagree, preserve the mission skeleton, identify the accepted visual geometry, and back-propagate it into the single layout/collision/mask/anchor contract. Neither hidden collision nor a visually weak legacy block may remain authoritative by accident.

## 11. Content-authoring requirements

- Maintain a source/provenance manifest for every Neo Tokyo asset used and keep all raw vendor files outside Git. Record requester-confirmed ownership honestly; do not invent a receipt or license tier.
- For v8 production, provenance is building-complete rather than count-only: every core/perimeter building names its Neo Tokyo 2 source collection, retained mesh objects, source materials, measured native bounds, street-face orientation, uniform transform, block/style/zoning assignment, placed bounds, mesh complexity/hash evidence, and non-structural closure work. The validator fails on a missing record, repeated donor inside one supported view, non-uniform scale, structural crop, empty retained source geometry, low filler, camera-visible procedural envelope, or a manifest claim unsupported by the saved Blender scene.
- Record the derived v8 scene's image-dependency inventory and durability mode. The render preflight must reject every unpacked image whose resolved path is absent; after save and reopen the same inventory must report zero missing images. Never repair this by overwriting a recoverable donor master.
- Maintain the Level 0 master-scene recipe, camera/projection settings, transforms, material treatment, light rig, export layers, masks, anchors, and validation checks.
- For GET-205 v8, first commit the live-composition authority amendment, then add red outcome tests and build one live Phaser greybox at normal play, full overview, and mobile using real collision, interactions, HUD, and runtime actors. Do not begin Blender until the candidate clears the composition and continuous-route gates and internal live review verifies it.
- After layout approval, place the accepted real-source v6/r9j/dense-r2 assemblies and measured catalog buildings into the verified candidate city with uniform transforms, then approve one live blue-hour candidate before generating any state/runtime matrix. Next render states, derive cutouts through ray tests, regenerate schema-v2 profiles/collision/position contracts and measured budgets, publish through staging, and prove one complete live route before the implementation commit.
- Maintain versioned fixed-frame shadow, road, amber, and cyan masks for the reference-delta validator. Against `canvas-quality-target.png`, require shadow mean Lab `b* < 0` and no more than `+2` warmer, amber fraction no greater than `115%`, cyan/emissive fraction within `85–140%`, road specular coverage at least `85%`, luminance `p95–p05` spread within `90–160%`, and luminance `p05` at least `50%` of reference. The accepted blue-hour hero remains the visual anchor, but its `2.15×` spread and `0.064×` black floor may not propagate into state exports. Freeze requester-approved per-state frames as regression baselines; these metrics support but never replace visual judgment.
- Produce live captures for safehouse opening, dusk street, Lira, Naila, Ban, public route, curfew route, camera observation, Suspicious, Pursuit/drone, cache/manifest, minimum zoom, Character screen, dossier, failure, Restart Attempt, debrief, and completion.
- Maintain actor manifests, deterministic generation recipes, pixel-derived metrics, integrity hashes, neutral fallback evidence, and matching portrait references for all required identities.
- Author the pedestrian verification lane's queue rails, ground arrows, eye-height instruction panel, and procedure/verdict/manual-review display as one readable set-piece; none may be repurposed as vehicle-checkpoint dressing.
- Register the transit departures board, verification display, and Hidzu advisory display as three stable single-job fixtures. The advisory layout must hold two readable lines at normal zoom without becoming an oversized billboard.
- During the T5 v5 rebuild, prove that random ambient allocation is absent; the exact three-person transit and two-person café groups occupy declared runtime slots; `blend.public_queue` follows visible occupancy/schedule; and `blend.delivery_activity` reports unavailable without a false prompt. GET-208 later owns the delivery group, broader behavior, and expanded populated-versus-wind-down acceptance.
- Inventory every retained rooftop/public-realm prop against named Neo Tokyo 2 or project-authored gameplay/public-realm provenance. Do not add or preserve clutter only to imitate the concept's synthetic garnish.
- Record the bounded life-street/junction clutter inventory by role and source. Require varied source roof units/tanks/pipes per parcel, small shop/identity boards across the street wall, and the declared public-realm fixtures, while keeping HIDZU dominant, cyan device-bound, protected circulation clear, and the sneak mouth dark.
- Record the HIDZU tower/gate sign assemblies as project-authored geometry with component bounds and readable-glyph evidence. The tower wordmark, hex mark, gate sign, and unit plates must use modeled depth and mounts; no plane/decal substitute may survive the saved-scene validator.
- Author signage and public-screen copy in the approved cultural/language policy once that open decision is resolved. Until then, `未来は今日つくられる` with George's contextual meaning “the future is made today” is a replaceable `OPEN-NAR-014` candidate, not final copy.

## 12. Edge cases and prohibited shortcuts

- No synthetic regeneration of owned architecture into unrelated fantasy or generic cyberpunk buildings.
- No raw licensed geometry in Git.
- No independent building sprites arranged as a city collage, opaque parcel slabs, low filler, floating bases, empty board, visible floor diamond, or unregistered/reachable decorative perimeter. Dense-r1 requires a declared, source-backed, non-walkable perimeter one maximum-zoom viewport beyond every playable edge.
- No protecting rejected greybox geometry merely because it already exists. A topology change must preserve the mission skeleton, update the shared contract, and prove reachability/collision against the accepted city.
- No giant permanent labels, x-ray actors, universal building transparency, broad path lines, debug outlines, or glow as a substitute for composition.
- No cyan wayfinding, route marker, street-edge light, floating panel, generic cyberpunk neon, or full-city multiplicative tint. Existing non-emissive GET-214 route signage remains outside the T5 color authority.
- No baked light that contradicts the upper-left rig or visible practical source.
- No unresolved external image, deleted temporary-cache path, production-only basename remap at render time, mutation of a historical donor master, mirrored required glyph, or plane/decal HIDZU identity.
- No tiny actors against monumental buildings, fantasy-Neo costumes, attack poses, military loadouts, or magical gadgets.
- No actor walking in place without real displacement, and no cast that ignores the Tokyo identities and wardrobe of `GDR-SET-008` (`GDR-ART-025`).
- No added, moved, or turned light source, and no geometry or camera change, in the wet-light pass (`GDR-ART-024`).
- No UI colour outside the semantic tokens, no viewfinder corners, no turquoise, and no amber theme (`GDR-UI-007`).
- No claim of visual success based on checklist completion, generated asset count, configuration, validator output, offline Blender output alone, or an internal/AI rating without live inspected frames.

## 13. Removed behavior

Removed from the active visual direction: painterly-fantasy Neo characters, the old sparse/fenced four-block compound, exact `84×60` nine-block authority, oversized decorative district scope, sparse nine-building board, isolated landmark collage, generated replacement architecture, blurry upscaled composites, flat procedural road board as final presentation, three-lane HUD, attack-sheet requirement, permanent labels, tactical-combat hierarchy, city-wide translucent buildings, random filler clutter, broad cyan glow, local-evidence-only production, and the previous claim that Blender/kit assets were optional experiments rather than the approved city source.

Historic GET-155 and GET-180 assets remain recoverable evidence/fallback only. They are not current production direction.

Superseded 2026-10-18:

- `GDR-ART-005` (superseded by `GDR-ART-025`): four-frame `idle`/`move`/`interact` sheets as the actor animation contract.
- Matte ink HUD panels with bone/brass rules (superseded by `GDR-UI-007`). Warm bone text becomes the cold text token; amber leaves buttons, panel frames, and abilities.

## 14. Post-MVP extensions

Post-MVP may add complex interiors, additional Tokyo districts, Miami art production, more actor/civilian variation, and advanced weather or security presentation. New districts must reuse the projection, semantic-export, visual-hierarchy, and human-acceptance discipline unless a later approved decision supersedes it.

## 15. Human-play acceptance examples

1. At normal zoom, the hero intersection reads at street scale: the protagonist body is roughly `74 px` at `1440×900`; nearby civilians, security, entrances, cameras, and public furniture are immediately legible; substantial buildings frame lower, left, upper, and right edges; tall masses may crop instead of shrinking the player into a board.
2. At maximum manual zoom-out and every camera-clamp extreme, the scene reads as one continuous city with no seams, floating buildings, sparse board, empty perimeter, road terminus, floor-plane diamond, or corruption.
3. The aligned dusk, blue-hour, and curfew strip reads as three uses of the same wet blue-black district: dusk has more localized life, blue hour matches the hero balance, and curfew reduces windows while strengthening surveillance without geometry/crop drift.
4. A camera, its connected terminal, and its current coverage read as one system without debug overlays.
5. Curfew changes atmosphere and surveillance tension while actors, road edges, hiding places, and objectives remain readable. The `19:50`/`21:50` prefetches and `20:00`/`22:00` 750 ms boundaries show no black frame, partial set, stale completion, or leaked old texture.
6. The bottom HUD stays within 18% at target viewports and preserves four clear information lanes.
7. A clean city frame and the same live frame under the current HUD preserve the same world hierarchy; GET-204 does not fake quality by hiding the HUD or redesigning it.
8. Internal review first verifies one live composition at normal play and maximum zoom-out plus mobile, its five-question read, continuous route, seven composition criteria, ground/perimeter/camera report, and identity masks; then one live blue-hour Reference 2 comparison with facade/road crops; then the complete three-state live route. Top-down plans, automated validators, and internal captures support but never replace those live visual gates.
9. At `1280×720`, `1440×900`, `1920×1080`, and `390×844`, inspect the fixed three-state strip, reference A/B, clean world, current HUD, overview, both profiles, three known occlusion sites, actor feet, and the `0.60→3.25` zoom sweep.
10. Initial selection, both prefetches/boundaries, direct jumps, Restart Attempt, hydration rewind, stale completions, failed loads, texture disposal, and single-/double-set residency match the authored state without changing clock, crowd, shutter, surveillance, audio, or HUD behavior.
11. In the T5 candidate, verify no random or stacked actors; exact nonblocking slots for two seated plus one standing transit passenger and two seated café patrons; one public guard plus Needle; `blend.public_queue` eligibility only while its visible group/schedule is active; and explicit unavailability for `blend.delivery_activity`. GET-208 owns broader schedules, delivery population, reactions, and interception behavior.
12. At normal zoom, the pedestrian verification lane reads its flow and commitment rule before entry; the transit board, verification display, and advisory screen keep distinct jobs; discovered camera cues and Needle's lamp communicate their real state without debug labels.
13. New Game at 1920×1080: wet asphalt reflects lamps and windows; windows, entrances, and lamps are warm; cyan sits only on devices and red only on threats; the ruler meets the step-B target; at maximum zoom on DPR 2 the 2× plates show no square pixels; geometry, collision, and occlusion match the accepted block (`GDR-ART-024`).
14. Every UI surface reads in the `GDR-UI-007` tokens: amber only on the current step, time, and action cost; DM Sans/DM Mono and Onest/IBM Plex Mono render on a machine without those fonts installed, in English and Ukrainian.
15. Walking people move their feet with their real displacement, standing people idle, and posed people hold their place; the cast reads as near-future Tokyo (`GDR-ART-025`, `GDR-SET-008`).

## 16. Owning Linear ticket

- Historical city baseline: `T4` (`GET-204`) — recoverable four-block named-KitBash source and collision evidence; superseded as current geography by `GDR-ART-019`.
- Hidzu Corporation treatment: `T5` (`GET-205`) — Hidzu Corporation identity and graphic-surveillance-noir world art.
- Actors: `T6` (`GET-206`) — Grounded actors, portraits, and entry-flow presentation.
- Actor lighting: `T10B` (`GET-215`) — `ActorLightRegion` metadata, runtime foot-anchor sampling/tinting, validators, and live visual acceptance under `T10` (`GET-210`).
- HUD: `T9` (`GET-209`) — Dialogue, George, facts, dossier, social feed, and four-lane HUD.
- Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-W1` (GET-223) — wet light and 2× plates (`GDR-ART-024`); `B1-W2` (GET-227) — replace greybox cubes; `B1-W3` (GET-228) — block staging, café, greenery, safehouse door (`GDR-SET-009`); `B1-C0` (approved cast spec under GET-217), `B1-C1` (GET-226), `B1-C2` (draft, no registered key) — Tokyo cast, portrait concepts, Blender-rendered actors (`GDR-SET-008`, `GDR-ART-025`); `B1-V1` (GET-218) — tokens and fonts (`GDR-UI-007`); `B1-V2a` (GET-219), `B1-V2b` (GET-220) — HUD top and dock (`GDR-UI-008`); `B1-V3` (GET-222) — world labels and crisp canvas (`GDR-UI-009`).
- Canonical current layout: the requester-accepted 2026-10-16 composition (`art/blender/get205/composition-frame/accepted-2026-10-16/acceptance.json`) with the Block 1 staging of `GDR-SET-009`; `GDR-ART-022` and `GDR-ART-023` are superseded; current look/delivery/proportion decisions: `GDR-ART-001`, `GDR-ART-007`, `GDR-ART-011` through `GDR-ART-016`, `GDR-ART-024`, `GDR-ART-025`, `GDR-SET-008`, `GDR-SET-009`, `GDR-SUR-013`, `GDR-UI-001`, `GDR-UI-007`, `GDR-UI-008`, `GDR-GEO-001`, `GDR-REM-011`, and current supersession notes in [[12 Game Design Decision Register]].
