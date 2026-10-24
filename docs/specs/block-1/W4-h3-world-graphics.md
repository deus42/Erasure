# B1-W4 — Match gameplay world graphics to the H3 balanced reference

Requested by Deus on 2026-10-23: “make graphics like here”, excluding menus, HUDs and everything overlaid on gameplay. This task delivers the in-world visual treatment. Deus prioritized implementation on 2026-10-24 after parking W3; no W4 production build has been accepted.

Authority: `GDR-ART-028`; Art Direction §1, §3, §11–12 and §15; source identity `GDR-ART-015/026`; accepted cast `GDR-SET-008/014` and `GDR-ART-025`. Package specification: `docs/specs/block-1/W4-h3-world-graphics.md`.

## 1. Player promise

The playable HIDZU block should have the reference's polished, restrained surveillance-noir appearance: a readable cold city with rich local color, believable damp materials, cohesive people and a visible corporate surveillance presence.

## 2. Player-visible verbs

Walking, observing, finding contacts, reading entrances and recognizing surveillance remain legible through the world itself. Their mechanics and inputs do not change.

## 3. Starting state and frame contract

Use the accepted delivered Block 1 world: W1 lighting (GET-223, `6238ad1a`) and W2 sourced props (GET-227, `f20a5df9`). Deus parked W3 (GET-228) on 2026-10-24: W4 does not wait for it or import its unfinished cafe, trees, lamp, bins, shrine, menu board or Ban/trolley placement. Record the actual source/runtime revision before work; preserve the parked W3 source and ongoing cast work.

Reference: `art/references/b1-v10/h3-balanced-v8/H3-balanced.png`, 1672×941, SHA-256 `302b89e5a485bba0ba2caf44cd9317ed4f50a61f9a1106e506780b817aee237b`. The identical PNG is attached to this issue.

The frame governs world rendering quality, material/color relationships, contrast, lighting restraint and environmental surveillance mood. It does not replace accepted geometry, camera, human scale, source provenance, named identities or gameplay. Ignore its clock, status panel, Lira label, portrait, lower dock, buttons and floating companion graphic.

## 4. Complete delivery flow

1. Capture the current live world and record a reference-versus-runtime gap list at the same comparison size. Separate material, lighting, prop/detail and actor-integration gaps.
2. Tune one variable class per pass in the existing source/export pipeline. Preserve the baseline for comparison and rollback.
3. Integrate the whole candidate into ordinary New Game. Inspect movement, depth, occlusion and interaction readability, not only an offline still.
4. Review a clean-world frame, the same scene under the unchanged current HUD, an overview and close crops before presenting the candidate.
5. Obtain Deus's live visual acceptance, then run required closeout checks. Commit and final closure require their existing separate authorization/verification.

## 5. States and transitions

Preserve the current evening, surveillance and actor-presence transitions. Cafe open/closed states belong to parked W3 and are absent from this baseline. The treatment must remain coherent in the states currently delivered by the owning packages. This task does not introduce W1b lighting states, new schedules or detection behavior. Restart Attempt must restore the same visuals for the same existing state.

## 6. Visual tuning targets

- **Palette:** ink/navy shadows, cool slate/pewter architecture and steel-blue details; retain olive/green foliage and selective amber windows, entrances and lamps. Avoid a uniform cyan, blue, amber or grey wash.
- **Exposure:** readable midtones, people, doors and paths; depth without crushed shadows, foggy grey flattening or large chalk-white surfaces.
- **Materials:** distinct stone, asphalt, glass, metal and foliage. Damp streets carry restrained, source-rendered reflections with visible roughness variation, not mirror-like glowing lanes.
- **Light:** controlled local practicals; reduce excessive glare, light streaks and emissive clutter. Do not add bloom to manufacture polish.
- **Architecture/props:** clean silhouettes and credible edge/contact detail using the accepted sourced objects. Preserve natural proportions and readable route space.
- **People:** consistent scene lighting, material response, foot contact and shadowing on the approved cast. No warm studio-lit figures pasted into a cold street, uniform blue skin or replacement faces inferred from this concept.
- **Surveillance:** emphasize the existing physical cameras, security fixtures, checkpoint and HIDZU identity through rendering and contrast. Do not add detection areas, patrols, floating warnings or decorative light beams.

Compare at 1672×941; verify normal play at 1920×1080 and 1280×720, plus DPR 2. Exact light/roughness/exposure values are measured implementation outputs, not numbers guessed from the concept. Existing W1/W2 acceptance measurements remain historical baselines; do not silently rewrite their ruler or claim their thresholds passed.

## 7. Inputs and ownership

GET-223 owns delivered W1 lighting; GET-227 owns W2 prop replacement; GET-228 owns W3 staging and is parked. On its resumption, Deus decides whether its source is re-rendered against an accepted W4 look. C0/C2 and GET-206 retain actor identity, model and animation ownership. W4 owns the final world appearance and integration against this frame, not those packages' unfinished structural deliverables. Begin from the delivered W1/W2 baseline; do not make parallel conflicting edits.

## 8. Cross-system effects and allowed changes

Allow scoped material/light recipes, relevant render/export outputs and manifests, plus strictly necessary world/actor presentation integration. Before edits, enumerate exact owned paths in the progress note and hash the protected baseline.

Protect layout/collision/interaction geometry, camera behavior, semantic anchors, actor identities, source masters, schedules, saves, mission logic and every UI component. A needed structural change becomes an explicit separately scoped decision.

## 9. World, UI, audio and companion feedback

Physical world cues gain clarity. Existing UI text, layout, colors and behavior remain outside this task. Audio is unchanged. No George/ORB rename, portrait, companion redesign or AR presentation work is included.

## 10. Failure and recovery

Reject candidates that are too dark, flat/grey, dominated by one hue, overly glossy, or inconsistent between actors and scenery. Restore the last owned baseline and correct the responsible variable class. Missing licensed sources, changes to protected geometry, broken registration or a need to redesign an identity require a scoped decision before proceeding. Do not hide failures with overlays or change the reference to fit the implementation.

## 11. Content and authoring requirements

Keep named source provenance under GDR-ART-015/026. The generated frame is visual guidance, never production geometry or a substitute for licensed assets. Retain reproducible recipes, transforms, hashes, people-free environment layers and separately rendered live actors. Validate source-to-runtime alignment and the existing 1×/2× plate registration.

## 12. Exclusions

No top or bottom HUD, menus, portrait panels, dialogue windows, toolbar, map/dossier screens, status text, objective/name labels, selection rings, AR effects or new foot markers. No gameplay, narrative, population, route, topology, camera or engine redesign. Existing exclusions apply even when an element appears in the reference.

## 13. Removed behavior

None. Earlier rejected dark, grey or glare-heavy concept passes are comparison history, not targets. The full reference's UI is not approved by this task.

## 14. Post-MVP extensions

None added. New districts, renderer migrations and additional visual systems require separate scope.

## 15. Human-play acceptance

1. Start ordinary New Game. At the normal camera, compare the live world side by side with H3 at 1672×941; judge palette separation, exposure, material quality and restrained reflections.
2. Walk Lira → stop shelter → crossing → HIDZU checkpoint/service approach. Confirm people, entrances, obstacles and surveillance hardware remain readable; collision and interactions behave as before.
3. Inspect maximum supported zoom and overview, then 1280×720 and DPR 2. Check sharpness, foot grounding, depth/occlusion and layer seams.
4. Exercise currently delivered evening and actor-presence changes and Restart Attempt. Confirm appearance follows existing states without introducing visual or behavior regressions.
5. Present clean-world, unchanged-HUD and overview captures with the reference and gap list. Deus accepts the live result; generated art or numerical metrics alone cannot satisfy this gate.

After visual acceptance or explicit finalize instruction: relevant asset validators, `yarn sprites:validate` if sprites changed, `yarn lint`, `yarn build`. No new/updated Jest tests or suite/coverage gate for this visual slice. AI Gamer remains advisory at an appropriate milestone.

## 16. Owning Linear task

GET-231 (B1-W4), child of GET-217; MVP / Improvement / Todo. Related: GET-223, GET-227, GET-228 and GET-206. GET-228 is parked, not a prerequisite (Deus, 2026-10-24). Implementation is prioritized; visual acceptance, implementation commit and committed-build verification remain outstanding.
