# H3 coherent color and interface refinement

2026-10-23. Concept only. Input: the last v7 ambient-balanced street frame. Deus found it better but dull/grey, disliked the cyan beside the hero, portrait and lower UI colors, and requested a balanced, beautiful result from that exact frame.

Use a cohesive art-direction pass: richer local material colors, maintained readability and subdued reflections; ink/ivory/silver with restrained champagne HUD accents; a quiet pearl/platinum ORB; human cool-lit skin rather than either warm studio skin or uniform metallic blue. Preserve street composition, information, actors, Lira's anchor and the absence of foot marks.

Visual proof targets: richer color without global tint or added glare; companion and lower UI free of electric cyan; portrait matches the game and remains human; visible people/routes; restrained warm/cool balance. No implementation, canonical design, Linear or commit work.

## Result

[H3 balanced](H3-balanced.png), 1672×941. Visually inspected against the v7 input. The lower UI is now graphite/ivory with restrained champagne accents; the companion has a graphite body and pale pearl core; the portrait has neutral human skin under cool scene lighting. Local blue/olive/amber separation restores color. The frame includes stronger local warm window/cafe accents than v7, while the central route remains comparatively matte and legible. No artificial foot marks were introduced. Exact UI and lighting fidelity remains conceptual.

The result is a visual-review candidate, not requester acceptance. Generated with built-in image_gen and copied without image processing; exact prompt, source path, dimensions and checksum are recorded beside it. No code, production assets, canonical specifications, tracker state or commits changed during generation.

## Requested gameplay-world follow-up — 2026-10-23

Deus subsequently requested a ticket to make gameplay graphics like this frame, explicitly excluding menus, HUDs and other overlays. [GET-231](https://linear.app/the-getaway/issue/GET-231/match-gameplay-world-graphics-to-the-h3-balanced-reference) records that scope as an MVP Improvement in Todo, with this exact PNG attached. `GDR-ART-028` and `docs/specs/block-1/W4-h3-world-graphics.md` define its world-only authority and live acceptance. This request selects a future visual target; it does not accept a runtime build, promote the depicted UI or authorize implementation in this conversation.
