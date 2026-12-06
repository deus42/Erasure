# Slice B — Standout Demo Elevation (`B1 → B2 → B3`)

Status: Active (approved by Deus 2026-12-06)
Baseline: `4559c17e` (`Slice A3` + Vonnegut rewrite + burner phone/declutter)
Spec: [docs/superpowers/specs/2026-12-06-slice-b-elevation-design.md](../superpowers/specs/2026-12-06-slice-b-elevation-design.md)

## Decisions

| Date | Decision | Source |
| --- | --- | --- |
| 2026-12-06 | Elevated all 6 quality pillars («мені здається можна краще») into a 3-wave milestone **Slice B (`B1 → B2 → B3`)** after committing verified `A3` locally as `4559c17e` (no push). | Deus (multi-select all 6 + recommended start) |
| 2026-12-06 | Locked **Phone** world identity for `B2`: an **unnamed automated local bot/agent inside the pocket phone** — dry, short, clinical system lines and logs (zero floating hologram, zero named human companion). | Deus («Автоматичний бот/агент у телефоні без імені (сухі короткі системні репліки й логи)») |

## Checklist

- [ ] **B1 — Look, Camera, Warehouse Density, Minimal HUD & Stealth Feel** *(active in fresh session; brief: `output/handoff/2026-12-06-slice-b1-session-brief.md`)*
  - [ ] Closer cinematic camera (`~1.30×` street, `~1.18–1.24×` warehouse with smooth clamped hero-follow; `1.0×` ease-out inside Observation `O`).
  - [ ] Enriched 2D painted warehouse interior plate (`1x/2x/world.png` preserving anchor/walkable geometry, wet tracks, layered props, cooler frost mist, softened outer dark skirt).
  - [ ] True 2-step crouch-walk sneak cycle packed into `hero.png` (`rows 5–6`, preserving indices `0..19`, `182 px` head parity, `0` magenta rim).
  - [ ] Soft multi-band gradient vision cones + alert sweep pulse, outdoor wet-puddle footstep ripples, two-depth slanted rain, subtle cooler mist wisps, crisp guard turn/investigate telegraphs.
  - [ ] Consolidated whisper-light HUD perimeter (drop heavy 4-sided boxes across the 6 perimeter islands; zero hex colors, zero `title`, zero kanji, clean clearance at `1920`, `1280 DPR 2 UK`, `1180 UK`).
  - [ ] Verification & Gate: `yarn lint`, `yarn build`, all 5 `playcheck.mjs` routes, `deus-ui-taste-review` (`>= 9/10`), `grill-me-review`, fresh silent H.264 `playthrough-uk.mp4`, live publish to `https://untagged.exmachina/review/2026-12-06-slice-b1/`.
- [ ] **B2 — True Burner-Phone Agent UI & Real Deductive Reconciliation**
  - [ ] Compact lock-screen phone notification slip + clean pocket-terminal log/chat modal on `G`.
  - [ ] Rewrite companion voice from first-person buddy («я бачив») to unnamed local phone bot/agent (dry short system lines & logs, 65/35 Cold Noir / Brautigan–Vonnegut irony).
  - [ ] Upgrade `Level0ReconciliationPanel` with shuffled extract row order, 2 plausible true decoy rows per document, diagonal/crossed SVG links, and distinct consistent-vs-unrelated feedback.
  - [ ] Live B2 gate + fresh video.
- [ ] **B3 — Final Title Lock & Release Polish**
  - [ ] Naming pass stronger than `ERAS` with rendered title-screen comparisons over the live rainy street.
  - [ ] Lock chosen title in `src/content/brand.ts` & `index.html`, final 5-route check, video, live gate, local commit & tag.

## Progress Log

### 2026-12-06

- Committed verified `Slice A3` checkpoint locally on `main` as `4559c17e` (`feat(GET-217): add A3 reconciliation, hero sprites, phone UI`, 37 files, human identity, no push).
- Created canonical `Slice B` spec, milestone checklist, and Wave B1 handoff brief (`output/handoff/2026-12-06-slice-b1-session-brief.md`); launched Wave B1 in a fresh T3 thread.
