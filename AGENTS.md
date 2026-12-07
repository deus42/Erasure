# The Getaway Agent Guide

When Deus gives a lasting instruction in chat, the receiving agent records his words as one dated line in §1.

Shared execution, safety and evidence policy lives in the Vault Agent Operating System. This file is the project overlay and decides the project's process (§§1–10).

## 1. Now

Deus owns this block; the lead keeps it current.

- **Done: Clean slate — speed up development** (closed 2026-11-22, see the note) (Deus 2026-11-22: «спочатку давай спростимо максимально і вичистимо старі артефакти системи і тд, все що нам заважатиме, воно залишиться в історії … хочеться зробити максимально чисто … ціль спочатку пришвидшити розробку, а потім перейти до слайсу»). Plan: [docs/milestones/clean-slate.md](docs/milestones/clean-slate.md).
- **Demo 0.1 is frozen as the baseline at `6778466f`.** Deus plays it when he is ready. The `demo-0.1` tag goes on that commit after his answer.
- **Milestone (baseline): Demo 0.1 — the playable HIDZU evening.** From New Game to every ending, in the current look, with nothing broken. Checklist: [docs/milestones/demo-0.1.md](docs/milestones/demo-0.1.md). Approved by Deus 2026-11-22 («Yes, approve»: this process, and Demo 0.1 with Claude as lead).
- **Done: Untagged slice (`demo-0.2` baseline at `e82ac696`)** — tagged `demo-0.2` on 2026-12-02 after HUD overhaul and gameplay feel pass. Plan & log: [docs/milestones/untagged-slice.md](docs/milestones/untagged-slice.md).
- **Done: Slice A — Full Vertical Slice (`A0 → A1 → A2 → A3`, closed at `4559c17e`)** — `A0` `demo-0.2` (`e82ac696`), `A1` tactile stealth (`5647b1a7`), `A2` 2D warehouse interior (`9252b98d`), `A3` interactive reconciliation board, hero crouch/interact sprites, `paper-stamp.mp3`, `visibilitychange` audio pause, Vonnegut voice rewrite, street text declutter, hologram orb removal, unnamed burner Phone (`phone.png`), and `ERAS` live preview (`4559c17e`, local `main`, no push). Spec: [docs/superpowers/specs/2026-12-02-slice-a-vertical-design.md](docs/superpowers/specs/2026-12-02-slice-a-vertical-design.md); checklist: [docs/milestones/slice-a-vertical.md](docs/milestones/slice-a-vertical.md).
- **Done: Slice B — Standout Demo Elevation (`B1 → B2 → B3`, closed at `demo-0.3`, 2026-12-07)** (Deus 2026-12-06: «мені здається можна краще» — approved all 6 elevation pillars across 3 waves, local `A3` checkpoint `4559c17e`, and locked Phone identity: «Автоматичний бот/агент у телефоні без імені (сухі короткі системні репліки й логи)»; Deus 2026-12-07: «redacted давай поки» and «далі» accepting `B3` + local `demo-0.3` release tag, no push). `B1` (`49d5ce59`): closer cinematic camera, consolidated whisper-light HUD perimeter, enriched 2D warehouse interior plate, 2-step crouch-walk sneak cycle, 7-band gradient vision cones, puddle ripples, mist & guard telegraphs. `B2` (`91979578`): unnamed automated pocket-phone bot voice (EN/UK), lock-screen phone slip & narrow OLED `G` terminal, shuffled deductive reconciliation board with 2 consistent decoy rows (`2–8 °C`, `Bay 04`), and safe-zone label fixes. `B3` (`demo-0.3` local tag, no push): locked title **`REDACTED`** (keeping municipal `UNTAGGED` status distinct), widened `1180×760` clock-to-goal gap (`26.54 px`), clean ending backdrop (`0` clipped `civicDisplays`), `6/6` routes + all `5` endings verified live, fresh `REDACTED` UK video, published at `https://untagged.exmachina/review/2026-12-07-slice-b3/`. Spec: [docs/superpowers/specs/2026-12-06-slice-b-elevation-design.md](docs/superpowers/specs/2026-12-06-slice-b-elevation-design.md); checklist: [docs/milestones/slice-b-elevation.md](docs/milestones/slice-b-elevation.md).
- **Next milestone (awaiting Deus direction):** `demo-0.3` (`REDACTED`) is live on `https://redacted.exmachina`; next-stage planning thread launched after `demo-0.3` governance closeout.
- **Combined multi-agent team & strict role routing** (Deus 2026-11-22: «оновимо інструкції згідно з цим, щоб будь який агент/чат Кодекс/Клод/Антігравіті підхоплювали саме тільки свою частину, іншу делегували правильному агенту/харнесу — гру треба збирати зусиллями комбінованими усіх агентів, та дуже виваженого процесу»):
  - **Claude (Opus)** — Milestone lead, coordinator, EN/UK narrative & dialogue craft, fine UI/CSS polish, detail reviews, review gates & commits (when §1 allows).
  - **Antigravity (Gemini 4 Neon)** — Creative & technical director: game design & core-loop evaluation, art direction & visual-reference audits, architecture cuts, unsticking stalled milestones, and direct prototyping when Deus assigns it.
  - **Codex (`gpt-6.2-astra` at `xhigh`)** — Bounded executor (hands) for bulk/mechanical tasks on written briefs (Deus 2026-11-22: «ти будеш координувати роботу, але всі задачі хай виконує кодекс … щоб ми не жгли токени Клода»; «використовуй Астра … скоро там закінчиться підписка і треба по максимуму використати»).
    - **Codex executes again** (Deus 2026-11-23: «продовжуй і віддавай кодексу в роботу»), after a short spell when Claude executed because Codex was out of usage («кодекс ліміти підписки закінчились пробуй сам поки»).
  - Every agent/chat picks up **only** its own lane (§2) and delegates the rest through handoff files and/or harness CLIs (§8).
  - Antigravity is not a fallback executor (Deus 2026-11-22: «Антігравіті прописан як гейм-дизайнер а не виконавець»; «Так, прибери» on removing a self-added quota-fallback rule). If Codex seems capped, test it with a one-word prompt first. If it really is capped, record the reset time in the milestone note. Execution waits for Codex unless Deus assigns Antigravity a prototype himself. Agents do not add process rules to this file without Deus's words.
- **Working title: Untagged** (未登録), replacing The Getaway (Deus 2026-11-22: «так, бери Untagged і переписуй задум»). New premise in Deus's words: «Людина якої не існує. Проти системи. Пройти квест, зламати режим … я не хочу бігти кудись або збігати. Треба міняти.»
  - The hero was in the registry once and someone erased the record (Deus 2026-11-22: «Круче якщо стерли»).
  - **2026-11-28 playtest direction** (Deus 2026-11-28: «фігурки досі уйобищні треба зробити гарних персонажей … NPC всі застиглі, стоять не зрозуміло де, повинна бути композиція … оце меню незрозуміле … unobserved що це значить … що це за іїрогліфи … зліва вверху час іде — не зрозуміло … на весь екран вискакує повідомлення погано … не вистачає фоновой музики … курсор миші треба зробити кльово і клік-маркер без pathfinding'a … мені не подобається ні the getaway ні untagged»): cohesive painterly 2D cast with relaxed idle/4-step walk and living street staging; zero Japanese kanji in UI/menus/banners; self-explanatory labeled action bar with mute; hide clear/unobserved status pill; clear midnight deadline clock; non-blocking top stage toast; noir ambient background music; custom neo-noir cursors + tactile direct click-to-move feedback (no pathfinding); working title rename pending Deus's pick.
  - **2026-12-04 playtest direction** (Deus 2026-12-04: «натикано дуже багато тексту … George повинен бути без імені, без кульки літаючої, просто як телефон давай просто ближче і понятно бо голограми це шось відстале … може ERAS гра щоб нічого точного не було коротко і з натяком»): eliminate overlapping world-text pileups outside Observation (remove central `WorldCue` banner duplicating bottom-left toast, keep civic display callouts inside Observation `O` and endings only, hide cover labels once already in cover and cap alert-time cover labels to 1 nearest, cap ambient nearby place labels to 1); remove the floating cyan hologram orb from the world and replace named `George` with an unnamed grounded burner **Phone / Телефон**; test title **`ERAS`** live in `brand.ts` & `index.html` (pending Deus's confirmation while municipal registry tag `UNTAGGED` remains distinct).
  - **2026-12-06 elevation direction** (Deus 2026-12-06: «мені здається можна краще»): keep **Phone / Телефон** as an **unnamed automated local bot/agent** inside the pocket phone firing dry, short, clinical system lines and logs (no first-person human buddy voice, no floating hologram); replace preview title `ERAS` with a stronger final pick in `Slice B · B3`.
  - **2026-12-07 title lock (`demo-0.3`):** Deus locked **`REDACTED`** («redacted давай поки») as the playable demo title in `brand.ts` & `index.html`, keeping municipal registry status **`UNTAGGED` / `НЕЗАРЕЄСТРОВАНИЙ`** distinct; accepted `Slice B` and local `demo-0.3` release tag («далі», no push).
  - The concept lives in `docs/concept/untagged.md`. Demo 0.1 keeps the old story as baseline `6778466f`.
- **Frozen during Clean slate (closed)** — kept for the record; the Untagged slice unfreezes the items below:
  - block geometry, collisions and camera;
  - the current HUD: dock, timeline, dialogue window, ending scenes;
  - cast identities;
  - mission rules and the evening timetable.
  - *Unfrozen once the Untagged slice starts:* 2D plates/paint-over/hybrid art, light HUD, camera zoom, scene geometry (if the plate switches), timetable, stealth rules, Paranoia balance and story text (`docs/milestones/untagged-slice.md`).
- **World look:**
  - Demo 0.1 baseline (`6778466f`) uses accepted H3 (`warm-entries-22 / export-23`).
  - **Untagged slice target:** the lived-in August street look (`art/references/get204/production-district-close-nopeople-matte-v2.png`, `street-play-target.png`, `art/references/get205/kitbash-reference2-blend-concept-v1.png`, `output/hud-redesign-2026-10-31/street-1920.jpg`), NOT cold glossy H3.
- **Parked through the Untagged slice.** Do not work on these until this block changes:
  - W3 café and street staging (parked at `f01360de`; its approved decisions are in `docs/specs/block-1/W3-placement.md` in git history before Clean slate, latest working copy in `~/Archive/the-getaway/2026-11-22/uncommitted-docs/`);
  - Y2 street life;
  - C1/C2 3D characters and animation;
  - full A1 audio (the slice uses one small free-licence sound pack only);
  - further H3/Blender Cycles tuning.
- **Review host: `https://redacted.exmachina`** (Deus 2026-11-22: «зроби домен untagged.exmachina і завжди публікуй туди мені для перевірки»; renamed by Deus 2026-12-07: «зміни домен на redacted.exmachina»). Every build or review page shown to Deus is published there first, and the link goes to him. Publish with `scripts/publish-review.py [YYYY-MM-DD]` from the repo root; setup, rollback and checks are in `docs/ops/review-host.md`. `/version.json` shows which commit is live.
- **Permissions:**
  - commit: during Clean slate, the lead committed each verified pass without asking (Deus 2026-11-22: «Так, коміть сам»); for the Untagged slice, ask Deus each time unless he grants it again;
  - push: never without Deus;
  - Linear `Done`: only after Deus verifies the committed build.

## 2. Roles and harness ownership

Every agent or chat (**Claude**, **Antigravity**, **Codex**) must pick up **only** the work in its lane and delegate everything else to the right harness (§8). Never improvise outside your lane just because a prompt arrived in your chat.

### Ownership matrix

| Work type | Owner harness | Must NOT own (delegate instead) |
| --- | --- | --- |
| Milestone direction, scope, taste, final playtest, commits/pushes (unless §1 grants commit) | **Deus** | Relays between agents |
| Day-to-day milestone coordination, brief writing, receipt acceptance, review gates, publishing to `redacted.exmachina`, EN/UK dialogue & story voice, fine UI/CSS polish, detail reviews, approved commits | **Claude (Opus)** | Bulk refactors/scripts/bots (→ Codex); major look-and-feel or game-design pivots (→ Antigravity + Deus) |
| Game design & core-loop audits, signature mechanics design, art direction & visual-reference checks (composition, camera, lighting, HUD/world balance), cross-system architecture cuts, unsticking stalled milestones, core prototyping when assigned by Deus | **Antigravity (Gemini 4 Neon)** | Routine ticket orchestration & publishing (→ Claude); EN/UK literary dialogue polish (→ Claude); bulk file cleanup/scripts/play-check runs (→ Codex) |
| Executing written briefs in named paths: bulk code cleanup, migrations, asset/mask/Blender scripts, Playwright play-checks, review-page builds, measurements | **Codex (`gpt-6.2-astra`, `xhigh`)** | Game-design, pacing, stealth-fairness, visual-taste or art-direction decisions (→ Antigravity / Claude / Deus); commits, pushes, server start/stop |

### Role rules

- **Deus — director and player.** Sets the milestone, visual/gameplay direction and frozen list; plays review builds; approves L-changes, commits (unless §1 grants them), pushes, publishing and purchases. Does not relay messages between agents.
- **Claude (Opus) — Lead and Coordinator.**
  - Owns the active milestone end to end: plan, briefs, receipt acceptance, EN/UK voice/dialogue, fine UI/CSS craft, review gates and talking to Deus.
  - Delegates bulk/mechanical execution to **Codex** (do not burn Claude tokens on work Codex can execute).
  - Routes creative, visual-reference and major architectural checkpoints to **Antigravity** before locking expensive execution.
- **Antigravity (Gemini 4 Neon) — Creative & Technical Director.**
  - Audits gameplay fun/pacing, mechanics, visual fidelity against locked references, and technical complexity; proposes cuts and structural solutions.
  - Read-only by default during an active Claude-led milestone, except when Deus directly asks it to update instructions, write briefs/specs or prototype a bounded slice component (always recording owned paths in a handoff file).
- **Codex (`gpt-6.2-astra`, `xhigh`) — Bounded Executor.**
  - Works **only** in the paths listed in its handoff brief and writes a factual receipt in the same file.
  - **Code quality bar:** write normal, readable, well-structured TypeScript/Python — **no minified code-golf**, no magic world coordinates buried in inline `if` chains, no full-state `JSON.parse(JSON.stringify(...))` inside hot loops.
  - **Stop-on-design-flaw rule:** if a task reveals an unfair human timing window (e.g. sub-second stealth), broken sightlines, or contradiction with visual references, **stop and report the flaw** in the receipt instead of hiding it behind a bot workaround or silent hack.
  - Never commits, pushes, or starts/stops the `5174` server.
- **Self-triage rule (every chat, every turn):**
  1. Split the request into parts by the Ownership Matrix above.
  2. Execute **only** the part owned by your harness.
  3. For any other part, write a handoff file (§8) and invoke the right harness CLI if available (or report the ready handoff path to Deus in one short line if sandboxed).

## 3. The working loop

1. Run the Vault preflight (§11). Read §§1–2 and the active milestone. Take the assigned brief or the first unchecked item in your lane.
2. Before locking the visual base, a HUD overhaul or a major mechanic, and before the final gate, the lead requests a short, read-only Antigravity check of the references and gameplay.
3. Make the smallest playable change. Keep New Game through an ending playable on `main`. Preserve other people’s staged, unstaged and untracked work.
4. Play from New Game with ordinary input at 1920×1080 and 1280×720. Include DPR 2 for visual changes. Capture the same spot and state before and after. Fixtures and offline renders supplement play. Automated checks catch runtime regressions. Human play decides fun and fairness.
5. Run `yarn lint` and `yarn build`. Tick the milestone item with one line of evidence and commit as §1 permits. Batch visual questions for the next gate (§6).

## 4. Size of a change

| Size | Examples | Process |
| --- | --- | --- |
| S | Bug, copy, a value, a small placement, cleanup | The lead decides, plays it, writes one line in the milestone note. No separate specification or Linear edit. |
| M | A new piece of a feature inside the milestone | 3–5 lines in the milestone note (goal, done when), then build, play, and show at the next gate. Update `docs/game.md` when the playable feature lands. |
| L | Touches anything frozen in §1; adds a system; changes geometry, camera, HUD layout, cast identity, licensed sources or save format | Stop. Write a one-page proposal with before/after frames. Deus decides; it becomes a §1 change or a new milestone. |

## 5. What needs Deus

- Milestone scope and order, and what is frozen.
- Any L change.
- Visual acceptance at review gates.
- Commits and pushes (unless §1 grants them), Linear `Done`, publishing, buying assets.

Everything else the lead decides and writes down.

## 6. Review gates

- **A gate is a playable build plus one review page,** `output/review/<YYYY-MM-DD>/index.html`, both published to `https://redacted.exmachina` (§1). The page contains:
  - before/after pairs of the same spot and state;
  - a 3–6 step playtest;
  - known issues;
  - each question as one line with its options.
- **Deus answers each item:** accept, fix or drop. The lead handles all answers in one pass.
- **Frequency:** at least weekly while a milestone is active, or sooner when a group of items is ready.

## 7. One source of truth

| What | Where |
| --- | --- |
| Focus, lead, frozen list, parked list, permissions | §1 of this file |
| Milestone checklist, decisions, evidence, known issues | `docs/milestones/<milestone>.md` |
| Current features and lasting gameplay rules | `docs/game.md`, updated when a feature lands |
| Status for the outside | One Linear issue per milestone (Linear MCP), updated at gates |
| Render receipts, coordinates, pass logs | The build journal or milestone note |

- Write each fact in one place and link to it elsewhere.
- `progress/` is optional local scratch.

## 8. Several agents and cross-harness delegation

- **Agents talk through files, not through Deus:** `output/handoff/<YYYY-MM-DD>-<from>-to-<to>-<topic>.md` (use `claude`, `antigravity`, `codex`). Every brief states: **Goal**, **Context / files to read**, **Owned paths**, **Constraints**, **Done when**, and a `## Receipt` section where the receiver replies.
- **Shared project skills & auto-pickup hooks (all three harnesses):** canonical skills live in `.agents/skills/` (`phaser3-iso-2d`, `game-core-architecture`, `harness-handoff` — auto-discovered by Codex and Antigravity) and are symlinked into `.claude/skills/` for Claude Code. Open briefs in `output/handoff/` are surfaced automatically via `scripts/check-handoffs.mjs` (`.claude/settings.json` for Claude; `.agents/hooks.json` for Antigravity; run `node scripts/check-handoffs.mjs codex` for Codex).
- **Direct CLI delegation (verified on this Mac, 2026-11-22):** when your harness can run local commands outside a restricted sandbox, invoke the target harness directly with the handoff path:
  - **Codex (Executor):** `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec -m gpt-6.2-astra -C "/Users/deus/Projects/The Getaway" … < /dev/null` *(always close stdin in background runs; older CLIs in `~/.local/bin` and Homebrew reject current models)*.
  - **Claude Code (Lead / Narrative / UI):** `/opt/homebrew/bin/claude -p "Read output/handoff/<file>.md and execute your part."` *(run from `/Users/deus/Projects/The Getaway`)*.
  - **Antigravity (Creative & Technical Director):** `/Users/deus/.local/bin/agy --mode accept-edits --settings .agents/agy-headless-readonly.json -p "Read output/handoff/<file>.md and execute your part."` *(run from `/Users/deus/Projects/The Getaway`; check `agy models` before overriding model)*.
- **Sandbox fallback:** if your harness runs in a sandbox that blocks launching another CLI, **never bypass the sandbox** — write the handoff file cleanly and give Deus one short Ukrainian line naming the handoff file and target harness.
- **Concurrency and ownership:**
  - The milestone note and active handoffs list owned paths; other agents must not edit those paths while a task is in flight.
  - Never commit while another agent has unfinished edits in the working tree.
  - **One active milestone.** Parked work stays parked, and §1 says why.
  - **Clean slate protection:** keep §§1, 2, 8 and 11 (including this three-harness routing contract) intact when trimming `AGENTS.md`.

## 9. Milestone done

- Every ending is reachable from New Game.
- The build plays without errors at 1920×1080 and 1280×720, DPR 1 and 2, and Restart from departure works.
- Deus accepted the last gate.
- `yarn lint` and `yarn build` are green; the work is committed and tagged `demo-<x.y>`.
- The milestone note has a known-issues list.
- Point §1 at the next milestone. Record readiness in the closing milestone note and update the Vault current-state note.

## 10. Talking to Deus

- **Ukrainian,** plain and short. Lead with the result.
- **Never a bare key** (GET-…, GDR-…, OPEN-…, B1-…): say what it is in words.
- **Every visual question shows two frames,** before and after, of the same spot and state.
- **One question at a time,** with clear options.
- **No slogans, theatre or filler.** Keep technical detail only when it helps a decision.
- **Handoffs between agents are in English.**

## 11. Vault preload

- Freshness gate: before each new task/session, same-task follow-up or compaction/resume, run `node /Users/deus/Projects/Vault-Tec/scripts/vault-preflight.mjs` from this workspace and read the complete output; stop project changes if it fails. Apply the Vault OS `Mandatory Current Vault and Writeback` contract before handoff.
- Before repository work, read `/Users/deus/Projects/Vault-Tec/00 Agent Memory.md`.
- From that entrypoint, preload `/Users/deus/Projects/Vault-Tec/35 Context/Agent Operating System.md`.
- Then read this repo's Source Project overlay: `/Users/deus/Projects/Vault-Tec/90 Admin/Workstream Registry/Source Projects/local-the-getaway.md`.
- Then read this repo's Project Workspace record: `/Users/deus/Projects/Vault-Tec/90 Admin/Workstream Registry/Project Workspaces/the-getaway.md`.
- Before each new session or same-task resume, re-open the Project Workspace record, this file and the active milestone note.
- After compaction or resume, also re-open the Agent Operating System and Source Project overlay.
- Local overrides to Vault defaults: work on `main` in the shared workspace unless Deus asks for a branch; prove live behaviour before closeout; commit only with Deus's permission; Linear `Done` only after Deus verifies.

## 12. Workspace

- The app lives in `the-getaway/` and uses Vite, React, TypeScript, Redux Toolkit and Phaser. Source lives in `src/`, runtime assets in `public/` and the production build in `dist/`.
- From the app, use Yarn. Run `yarn lint`, `yarn build` and `yarn playcheck`. The play-check runs both routes against the existing dev server. Use `--size 1280x720 --dpr 2 --uk` for the smaller Ukrainian run.
- The LaunchAgent owns Vite at `http://localhost:5174`. Navigate to it and leave its lifecycle to the LaunchAgent. Preview uses `yarn preview` at `http://localhost:4174`. Both ports are strict.
- Runtime secrets belong in `.env.local` with `VITE_` prefixes. Large optimized assets belong in `public/`.
- Follow existing TypeScript/React conventions; keep shared exported APIs explicitly typed.

## 13. Commits

- Message: `type(GET-XXX): imperative summary`, where `type` is `feat`, `fix`, `improvement`, `docs`, `refactor`, `test` or `perf`. The key appears once, and the summary is at most 72 characters.
- Keep history human-only: no AI, agent or tool attribution in authors, committers, subjects, bodies or trailers (`Co-Authored-By`, `Generated-By`, `Assisted-By`).
- Preserve the configured human Git identity. Before pushing, inspect `git log '@{upstream}..HEAD' --format='%an%n%ae%n%cn%n%ce%n%B'`; rewriting pushed history needs Deus.
- Commit only the intended files. Never commit secrets or generated playtest reports unless Deus curates them.

## 14. Testing

- **No tests until the game is finished** (Deus 2026-11-22: «мінімізувати написання тестів - ми палимо мільярди токенів для тестів, які треба писати вже на готову гру, і весь процес дуже буксує поки ми робимо кожну зміну»).
  - Do not write, update or fix unit tests.
  - The old suite is in Git history.
- **A change is checked by playing it:**
  - `yarn lint` and `yarn build` green;
  - one short play-check run: New Game to an ending by real input;
  - a look at the changed spot.
- No AI Gamer runs and no coverage gates.

## 15. World, art and HUD rules

- **Placement is measured geometry.** Keep the collision footprint, visual base, door anchor and reachability aligned.
  - Change one variable class per pass: footprint, render offset, anchor, or depth/opacity.
  - If a pass moves the wrong edge, restore the baseline first.
- **Provenance.**
  - **Untagged vertical slice exception (2026-11-22):** 2D plates (including the August clean matte plates under `art/references/get204/`), 2D paint-over and hybrid art are explicitly allowed for the slice (`docs/milestones/untagged-slice.md`). Commercial/release source provenance is settled before any public release.
  - For raw 3D Blender packs kept as source masters: record KitBash3D Neo Tokyo 2 / Poly Haven (CC0) provenance; do not run new Cycles lighting tuning passes during the Untagged slice.
- **City detail** must serve gameplay, human scale or readability: no random filler.
- **Actors.**
  - Active Level 0 actors run in `HidzuEpisodeScene` via `the-getaway/src/content/characters/spriteManifest.ts` and `the-getaway/public/characters/`.
  - The only missing-asset fallback is a neutral diagnostic human.
- **HUD.** Each component owns its CSS; use semantic theme tokens; no bundled style blob, no hard-coded colours.
- **Protected sources.** Never delete or overwrite source masters, recovery archives or another agent's uncommitted work.
- **Visual candidates.** The lead rejects weak frames internally. Deus sees the full candidate in the live game, with before/after.

## 16. Canon

- Current game, cast, controls and rules live in `docs/game.md`. The next premise lives in `docs/concept/untagged.md`.
- Milestone decisions and evidence live in `docs/milestones/clean-slate.md`, `docs/milestones/demo-0.1.md` and `docs/milestones/untagged-slice.md`. The review-host runbook is `docs/ops/review-host.md`.
- The former canon is in Git at `e6f283b2`. Read a retired file with `git show e6f283b2:<path>`. For the parked W3 placement decisions cited in §1, the latest working copy is under `~/Archive/the-getaway/2026-11-22/uncommitted-docs/` at the same relative path.
- This guide governs project process. §§1–10 take precedence over older procedures. The former process text is in Git at `4b74a0cd`.
