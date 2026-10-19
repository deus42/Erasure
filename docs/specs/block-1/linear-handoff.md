# Linear: Block 1 tickets to create

For Astra, who has the Linear integration. Claude's session has no Linear tools.

Do this only after the D0 documentation commit exists.

## Create

Project: MVP. Parent: GET-139. State: Todo.

| Alias | Title | Label | Description = full copy of |
| --- | --- | --- | --- |
| B1 | Block 1: HIDZU block to demo quality | Improvement | `docs/specs/block-1/README.md`, then `F0-core-time-and-paranoia.md` |
| B1-V1 | Tokens, fonts and a colder interface | Improvement | Section 7 of `docs/superpowers/plans/2026-10-18-block-1-implementation-plan.md` |
| B1-V2a | HUD top: evening timeline, Paranoia panel, stage moments, PA | Feature | `V2-hud.md`: «Общие правила» and «V2a» |
| B1-V2b | HUD dock and current step | Improvement | `V2-hud.md`: «Общие правила» and «V2b» |
| B1-V2c | Main menu and Character screen | Improvement | `V2-hud.md`: «Общие правила» and «V2c» |
| B1-V3 | World labels and a crisp canvas | Improvement | `V3-world-labels.md` |
| B1-W1 | Wet light on the accepted block | Improvement | `W1-wet-light.md` |

B1-V1 to B1-W1 are children of B1. Blocking relations: B1-V1 blocks B1-V2a; B1-V2a blocks B1-V2b; B1-V2b blocks B1-V2c and B1-V3.

Copy the full text. A link is not a substitute (AGENTS.md). Read each description back and compare it with the source; only Linear's own Markdown normalisation may differ.

## Comment on existing tickets

- GET-205: "Block 1 (2026-10-19): world light moves to B1-W1 under `GDR-ART-024`; block staging to B1-W3. Geometry and camera of the accepted 2026-10-16 composition stay frozen."
- GET-206: "Block 1 (2026-10-19): `GDR-ART-025` supersedes `GDR-ART-005`; the cast is redesigned for Tokyo under `GDR-SET-008` (B1-C0 to B1-C2)."

## Re-copy existing descriptions

D0 added a "Block 1 override" paragraph under the heading of these ticket sections in `memory-bank/01 MVP/15 Linear Implementation Program.md`. Re-copy each full section into its Linear description and read it back:

GET-139, GET-201 (T1), GET-203 (T3), GET-204 (T4), GET-206 (T6), GET-209 (T9), GET-210 (T10), GET-216 (T7A), GET-179 (H1), GET-213 (T9A), GET-214 (T10A).

## After creating

Write each exact key into:

- the alias table of `memory-bank/01 MVP/12 Game Design Decision Register.md`;
- the «Block 1 work packages» table of `memory-bank/01 MVP/15 Linear Implementation Program.md`.

Commit that as `docs(GET-139): record Block 1 Linear keys`. Report the keys to Deus.
