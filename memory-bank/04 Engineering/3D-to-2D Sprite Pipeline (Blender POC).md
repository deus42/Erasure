---
category: engineering
type: historical-reference
status: superseded
---

# 3D → 2D Isometric Asset Pipeline — Historical POC

This note preserves the conclusion of GET-155 and the rejected GET-180/iso-compiler experiments. It is not the current Level 0 production contract.

## What the prototypes proved

- Blender can reproduce the runtime 64×32, 2:1 isometric projection.
- Transparent raster derivatives can be anchored, depth-sorted, and aligned to gameplay-owned collision.
- Source manifests, camera/light recipes, asset provenance, semantic masks, and validation can be deterministic and versioned without committing raw licensed geometry.
- Build and publish should remain separate so incomplete derivatives cannot silently replace a playable runtime bundle.

## What they did not prove

- A collection of separately rendered building sprites does not become a coherent city when assembled in Phaser.
- Numeric footprint validation does not prove correct human scale, street rhythm, lighting, actor readability, or visual quality.
- The sparse/fenced compound, four-block envelopes, prior v6 coordinates, replacement-v7, dense-r2 fitted field, and composed-r4 perimeter ring are not approved Level 0 topology. Current authority is the live v8 recovery in `GDR-ART-022` and [[32 GET-205 Reference-Native Layout Contract]].
- Generated synthetic replacements, opaque parcel plates, and per-building collage are not production art direction.
- Successful commands, validators, tests, or an AI visual rating are not requester acceptance.

## Current replacement

The approved production path is defined in:

- [[01 MVP/30 Art Direction (MVP)]] — graphic surveillance-noir visual rules and two-gate Blender workflow;
- [[Architecture]] — `Level0LayoutContract`, `Level0ArtManifest`, ownership, export data flow, and validation;
- [[Roadmap]] — T3 mission/runtime skeleton → T4 complete live city rebuild → T5 Hidzu Corporation identity → T6 actor follow-up;
- [[Building Positioning Runbook]] — measured alignment after the replacement layout is approved.

The current `GDR-GOV-010` / `GDR-ART-023` path wires the complete mission early and internally verifies a representative playable encounter with real source architecture, actors, preserved HUD, surveillance, and audio before expanding production. Preserve the Blender-to-Phaser source/state/cutout/publication pipeline. Per-stage requester locks are replaced by internal live gates for this Goal; final default-game proof and requester acceptance remain mandatory.

## Historical artifact boundary

Old compiler commands, manifests, rendered atlases, and layout constants may be recovered from Git history and the verified GET-139 archive. They may be selectively salvaged under T2 only when they implement the new specification. Their presence in the worktree or archive gives them no current design authority.
