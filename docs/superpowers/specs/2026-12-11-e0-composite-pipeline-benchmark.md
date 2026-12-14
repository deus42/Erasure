# E0 composite pipeline benchmark on the real corner

- **Date:** 2026-12-11
- **Requested by:** Deus («комплексний пайплайн — інтерфейс, графіку і т. д. розділимо, і кожна модель робитиме свою частину; глибинне дослідження; судді різні»)
- **Decisions (Deus 2026-12-11):**
  - run on the real KitBash3D corner, not a synthetic scene;
  - judge without Neon for now, using only judges from other families plus objective metrics;
  - test all combinations, and start without Neon because it is unavailable.
- **Parent:** Slice E0 (master spec `2026-12-11-slice-e0-godot4-sota-architecture-and-pipeline.md`); follows the 6-model lane benchmark (Vault `36 Agents/Godot 4 GameDev Model Matrix Benchmark 2026-12-11`).

## Question

Does a pipeline that gives each lane to its best model beat one strong model doing everything? What do the handoffs cost?

## Mini-slice every pipeline builds

These are the same inputs, contract and content for every pipeline (`output/benchmarks/2026-12-11-godot4-pipeline/CONTRACT.md`):

- the `wet.blend` Neo Tokyo corner exported to Godot with collisions;
- two rigged MPFB characters (hero, Lira) with Idle/Walk/Jog;
- a night-rain look with an isometric orbit camera;
- a navmesh with click/jog/WASD movement and zero penetrations;
- the D1-style HUD and one dialogue block;
- 3 clues revealed by Observe (Tab), and Lira's dialogue;
- the Bench API, so an external evaluator can drive the game through the player's own code paths.

## Stages

| Stage | Owns | Output |
|---|---|---|
| S1 | Assets: corner + cast export | `assets/`, `tools/export/` |
| S2 | Lookdev & camera | `lookdev/` |
| S3 | Navigation & motion | `gameplay/` |
| S4 | UI & detective layer | `ui/`, `detective/` |
| S5 | Integration | `main.tscn`, seams log |
| S6 | Cross-family review | `review/REVIEW.md` |
| S7 | Fix | `docs/S7-fixes.md` |

## Pipelines

Claude models run at `high` effort, Codex models at `xhigh`.

| ID | Shape | S1 | S2 | S3 | S4 | S5 | S6 review | S7 fix | Tests |
|---|---|---|---|---|---|---|---|---|---|
| P1 | Solo session | Sonnet (one session, S1→S5) | ← | ← | ← | ← | Sol | Sonnet | Does splitting into sessions cost or help? (P1 vs P2) |
| P2 | Sonnet relay | Sonnet | Sonnet | Sonnet | Sonnet | Sonnet | Sol | Sonnet | Baseline relay |
| P3 | Specialists | = P2 (fork after S2) | = P2 | Fable | Opus | Sonnet | Sol | Sonnet | Specialist effect, controlled: same S1/S2 as P2 |
| P4 | Economy | Sol | Sonnet | Astra | Sol | Astra | Opus | Astra | Codex-heavy, Claude only on the biggest gap (lookdev) |
| P5 | Codex relay | Sol | Sol | Sol | Sol | Sol | Opus | Sol | Family control |
| P6 | Specialists + art director | Deferred: Neon writes the look brief before S2 once Antigravity quota returns | | | | | | | |

## Judging

- **Objective metrics (harness-owned, identical for all pipelines):**
  - import and runtime errors;
  - an automated playthrough through the Bench API (random navmesh targets, targets inside obstacles, every clue, observe, dialogue);
  - hero penetrations counted by the evaluator every physics frame;
  - frame time at 2560×1440 on Metal;
  - fixed screenshots (default view, observe, dialogue) at 2560×1440 and 1280×720;
  - the S5 seam count;
  - S6 P1/P2 findings left after S7;
  - tokens and wall time.
- **Blind judges:** J1 `claude-opus-5-5 xhigh` and J2 `gpt-6.2-sol xhigh`.
  - Each judge runs twice on different shuffles to measure judge noise.
  - **Same-family scores are dropped at aggregation:** a stage built by family X is never scored by X's judge.
  - Whole-pipeline scores are reported both all-judge and foreign-only.
- **Final call:** Deus picks blind from the screenshots and short videos.

## Deep research

A sourced report on single-agent vs multi-agent pipelines, mixed-family teams, LLM-judge bias and mitigations, and studio pipeline splits: `research/REPORT.md` in the benchmark folder. The findings go into the Vault note.

## Done when

- [ ] All five pipelines are built, evaluated, blinded and judged.
- [ ] The results, routing and traps are added to the Vault matrix note.
- [ ] The pipeline shape for the E0 tickets (S1–S5 roles) is decided by Deus.
- [ ] The winning build is offered as the starting point for `godot-app/`, with Deus's OK.
- [ ] Nothing is committed without Deus.

## Limits

- `n = 1` per pipeline.
- The P3 fork shares S1 and S2 with P2 by design.
- There is no Gemini judge until the quota resets.
- Cost is roughly 150–200 M total tokens, mostly cache reads.
