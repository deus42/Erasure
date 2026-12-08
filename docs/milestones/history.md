# Milestone and process history

Chronicle moved out of `AGENTS.md` on 2026-12-07 (Meta-Swarm Phase 1) so the live guide stays small. Nothing here is current policy unless `AGENTS.md` §1 points to it; the text below is copied from `AGENTS.md` at `29d1af7a` (machine paths replaced by `<repo-root>` / `<vault-tec-checkout>`). Full prior wording: `git show 29d1af7a:AGENTS.md`.

## Closed milestones and baselines (former §1)

- **Done: Clean slate — speed up development** (closed 2026-11-22, see the note) (Deus 2026-11-22: «спочатку давай спростимо максимально і вичистимо старі артефакти системи і тд, все що нам заважатиме, воно залишиться в історії … хочеться зробити максимально чисто … ціль спочатку пришвидшити розробку, а потім перейти до слайсу»). Plan: [docs/milestones/clean-slate.md](docs/milestones/clean-slate.md).
- **Demo 0.1 is frozen as the baseline at `6778466f`.** Deus plays it when he is ready. The `demo-0.1` tag goes on that commit after his answer.
- **Milestone (baseline): Demo 0.1 — the playable HIDZU evening.** From New Game to every ending, in the current look, with nothing broken. Checklist: [docs/milestones/demo-0.1.md](docs/milestones/demo-0.1.md). Approved by Deus 2026-11-22 («Yes, approve»: this process, and Demo 0.1 with Claude as lead).
- **Done: Untagged slice (`demo-0.2` baseline at `e82ac696`)** — tagged `demo-0.2` on 2026-12-02 after HUD overhaul and gameplay feel pass. Plan & log: [docs/milestones/untagged-slice.md](docs/milestones/untagged-slice.md).
- **Done: Slice A — Full Vertical Slice (`A0 → A1 → A2 → A3`, closed at `4559c17e`)** — `A0` `demo-0.2` (`e82ac696`), `A1` tactile stealth (`5647b1a7`), `A2` 2D warehouse interior (`9252b98d`), `A3` interactive reconciliation board, hero crouch/interact sprites, `paper-stamp.mp3`, `visibilitychange` audio pause, Vonnegut voice rewrite, street text declutter, hologram orb removal, unnamed burner Phone (`phone.png`), and `ERAS` live preview (`4559c17e`, local `main`, no push). Spec: [docs/superpowers/specs/2026-12-02-slice-a-vertical-design.md](docs/superpowers/specs/2026-12-02-slice-a-vertical-design.md); checklist: [docs/milestones/slice-a-vertical.md](docs/milestones/slice-a-vertical.md).
- **Done: Slice B — Standout Demo Elevation (`B1 → B2 → B3`, closed at `demo-0.3`, 2026-12-07)** (Deus 2026-12-06: «мені здається можна краще» — approved all 6 elevation pillars across 3 waves, local `A3` checkpoint `4559c17e`, and locked Phone identity: «Автоматичний бот/агент у телефоні без імені (сухі короткі системні репліки й логи)»; Deus 2026-12-07: «redacted давай поки» and «далі» accepting `B3` + local `demo-0.3` release tag, no push). `B1` (`49d5ce59`): closer cinematic camera, consolidated whisper-light HUD perimeter, enriched 2D warehouse interior plate, 2-step crouch-walk sneak cycle, 7-band gradient vision cones, puddle ripples, mist & guard telegraphs. `B2` (`91979578`): unnamed automated pocket-phone bot voice (EN/UK), lock-screen phone slip & narrow OLED `G` terminal, shuffled deductive reconciliation board with 2 consistent decoy rows (`2–8 °C`, `Bay 04`), and safe-zone label fixes. `B3` (`demo-0.3` local tag, no push): locked title **`REDACTED`** (keeping municipal `UNTAGGED` status distinct), widened `1180×760` clock-to-goal gap (`26.54 px`), clean ending backdrop (`0` clipped `civicDisplays`), `6/6` routes + all `5` endings verified live, fresh `REDACTED` UK video, published at `https://untagged.exmachina/review/2026-12-07-slice-b3/`. Spec: [docs/superpowers/specs/2026-12-06-slice-b-elevation-design.md](docs/superpowers/specs/2026-12-06-slice-b-elevation-design.md); checklist: [docs/milestones/slice-b-elevation.md](docs/milestones/slice-b-elevation.md).
- **Next milestone (awaiting Deus direction):** `demo-0.3` (`REDACTED`) is live on `https://redacted.exmachina`; next-stage planning thread launched after `demo-0.3` governance closeout.

## Team routing decisions (former §1)

- **Combined multi-agent team & strict role routing** (Deus 2026-11-22: «оновимо інструкції згідно з цим, щоб будь який агент/чат Кодекс/Клод/Антігравіті підхоплювали саме тільки свою частину, іншу делегували правильному агенту/харнесу — гру треба збирати зусиллями комбінованими усіх агентів, та дуже виваженого процесу»):
  - **Claude (Opus)** — Milestone lead, coordinator, EN/UK narrative & dialogue craft, fine UI/CSS polish, detail reviews, review gates & commits (when §1 allows).
  - **Antigravity (Gemini 4 Neon)** — Creative & technical director: game design & core-loop evaluation, art direction & visual-reference audits, architecture cuts, unsticking stalled milestones, and direct prototyping when Deus assigns it.
  - **Codex (`gpt-6.2-astra` at `xhigh`)** — Bounded executor (hands) for bulk/mechanical tasks on written briefs (Deus 2026-11-22: «ти будеш координувати роботу, але всі задачі хай виконує кодекс … щоб ми не жгли токени Клода»; «використовуй Астра … скоро там закінчиться підписка і треба по максимуму використати»).
    - **Codex executes again** (Deus 2026-11-23: «продовжуй і віддавай кодексу в роботу»), after a short spell when Claude executed because Codex was out of usage («кодекс ліміти підписки закінчились пробуй сам поки»).
  - Every agent/chat picks up **only** its own lane (§2) and delegates the rest through handoff files and/or harness CLIs (§8).
  - Antigravity is not a fallback executor (Deus 2026-11-22: «Антігравіті прописан як гейм-дизайнер а не виконавець»; «Так, прибери» on removing a self-added quota-fallback rule). If Codex seems capped, test it with a one-word prompt first. If it really is capped, record the reset time in the milestone note. Execution waits for Codex unless Deus assigns Antigravity a prototype himself. Agents do not add process rules to this file without Deus's words.

## Working title, premise and playtest directions (former §1)

- **Working title: Untagged** (未登録), replacing The Getaway (Deus 2026-11-22: «так, бери Untagged і переписуй задум»). New premise in Deus's words: «Людина якої не існує. Проти системи. Пройти квест, зламати режим … я не хочу бігти кудись або збігати. Треба міняти.»
  - The hero was in the registry once and someone erased the record (Deus 2026-11-22: «Круче якщо стерли»).
  - **2026-11-28 playtest direction** (Deus 2026-11-28: «фігурки досі уйобищні треба зробити гарних персонажей … NPC всі застиглі, стоять не зрозуміло де, повинна бути композиція … оце меню незрозуміле … unobserved що це значить … що це за іїрогліфи … зліва вверху час іде — не зрозуміло … на весь екран вискакує повідомлення погано … не вистачає фоновой музики … курсор миші треба зробити кльово і клік-маркер без pathfinding'a … мені не подобається ні the getaway ні untagged»): cohesive painterly 2D cast with relaxed idle/4-step walk and living street staging; zero Japanese kanji in UI/menus/banners; self-explanatory labeled action bar with mute; hide clear/unobserved status pill; clear midnight deadline clock; non-blocking top stage toast; noir ambient background music; custom neo-noir cursors + tactile direct click-to-move feedback (no pathfinding); working title rename pending Deus's pick.
  - **2026-12-04 playtest direction** (Deus 2026-12-04: «натикано дуже багато тексту … George повинен бути без імені, без кульки літаючої, просто як телефон давай просто ближче і понятно бо голограми це шось відстале … може ERAS гра щоб нічого точного не було коротко і з натяком»): eliminate overlapping world-text pileups outside Observation (remove central `WorldCue` banner duplicating bottom-left toast, keep civic display callouts inside Observation `O` and endings only, hide cover labels once already in cover and cap alert-time cover labels to 1 nearest, cap ambient nearby place labels to 1); remove the floating cyan hologram orb from the world and replace named `George` with an unnamed grounded burner **Phone / Телефон**; test title **`ERAS`** live in `brand.ts` & `index.html` (pending Deus's confirmation while municipal registry tag `UNTAGGED` remains distinct).
  - **2026-12-06 elevation direction** (Deus 2026-12-06: «мені здається можна краще»): keep **Phone / Телефон** as an **unnamed automated local bot/agent** inside the pocket phone firing dry, short, clinical system lines and logs (no first-person human buddy voice, no floating hologram); replace preview title `ERAS` with a stronger final pick in `Slice B · B3`.
  - **2026-12-07 title lock (`demo-0.3`):** Deus locked **`REDACTED`** («redacted давай поки») as the playable demo title in `brand.ts` & `index.html`, keeping municipal registry status **`UNTAGGED` / `НЕЗАРЕЄСТРОВАНИЙ`** distinct; accepted `Slice B` and local `demo-0.3` release tag («далі», no push).
  - The concept lives in `docs/concept/untagged.md`. Demo 0.1 keeps the old story as baseline `6778466f`.

## Frozen list during Clean slate (closed, former §1)

- **Frozen during Clean slate (closed)** — kept for the record; the Untagged slice unfreezes the items below:
  - block geometry, collisions and camera;
  - the current HUD: dock, timeline, dialogue window, ending scenes;
  - cast identities;
  - mission rules and the evening timetable.
  - *Unfrozen once the Untagged slice starts:* 2D plates/paint-over/hybrid art, light HUD, camera zoom, scene geometry (if the plate switches), timetable, stealth rules, Paranoia balance and story text (`docs/milestones/untagged-slice.md`).

## Direct CLI delegation and handoff contract (former §8, replaced by T3 `delegate_task` on 2026-12-07)

- **Agents talk through files, not through Deus:** `output/handoff/<YYYY-MM-DD>-<from>-to-<to>-<topic>.md` (use `claude`, `antigravity`, `codex`). Every brief states: **Goal**, **Context / files to read**, **Owned paths**, **Constraints**, **Done when**, and a `## Receipt` section where the receiver replies.
- **Shared project skills & auto-pickup hooks (all three harnesses):** canonical skills live in `.agents/skills/` (`phaser3-iso-2d`, `game-core-architecture`, `harness-handoff` — auto-discovered by Codex and Antigravity) and are symlinked into `.claude/skills/` for Claude Code. Open briefs in `output/handoff/` are surfaced automatically via `scripts/check-handoffs.mjs` (`.claude/settings.json` for Claude; `.agents/hooks.json` for Antigravity; run `node scripts/check-handoffs.mjs codex` for Codex).
- **Direct CLI delegation (verified on this Mac, 2026-11-22):** when your harness can run local commands outside a restricted sandbox, invoke the target harness directly with the handoff path:
  - **Codex (Executor):** `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec -m gpt-6.2-astra -C "<repo-root>" … < /dev/null` *(always close stdin in background runs; older CLIs in `~/.local/bin` and Homebrew reject current models)*.
  - **Claude Code (Lead / Narrative / UI):** `/opt/homebrew/bin/claude -p "Read output/handoff/<file>.md and execute your part."` *(run from `<repo-root>`)*.
  - **Antigravity (Creative & Technical Director):** `~/.local/bin/agy --mode accept-edits --settings .agents/agy-headless-readonly.json -p "Read output/handoff/<file>.md and execute your part."` *(run from `<repo-root>`; check `agy models` before overriding model)*.
- **Sandbox fallback:** if your harness runs in a sandbox that blocks launching another CLI, **never bypass the sandbox** — write the handoff file cleanly and give Deus one short Ukrainian line naming the handoff file and target harness.
- **Concurrency and ownership:**
  - The milestone note and active handoffs list owned paths; other agents must not edit those paths while a task is in flight.
  - Never commit while another agent has unfinished edits in the working tree.
  - **One active milestone.** Parked work stays parked, and §1 says why.
  - **Clean slate protection:** keep §§1, 2, 8 and 11 (including this three-harness routing contract) intact when trimming `AGENTS.md`.

## Vault preload wording (former §11)

- Freshness gate: before each new task/session, same-task follow-up or compaction/resume, run `node <vault-tec-checkout>/scripts/vault-preflight.mjs` from this workspace and read the complete output; stop project changes if it fails. Apply the Vault OS `Mandatory Current Vault and Writeback` contract before handoff.
- Before repository work, read `<vault-tec-checkout>/00 Agent Memory.md`.
- From that entrypoint, preload `<vault-tec-checkout>/35 Context/Agent Operating System.md`.
- Then read this repo's Source Project overlay: `<vault-tec-checkout>/90 Admin/Workstream Registry/Source Projects/local-the-getaway.md`.
- Then read this repo's Project Workspace record: `<vault-tec-checkout>/90 Admin/Workstream Registry/Project Workspaces/the-getaway.md`.
- Before each new session or same-task resume, re-open the Project Workspace record, this file and the active milestone note.
- After compaction or resume, also re-open the Agent Operating System and Source Project overlay.
- Local overrides to Vault defaults: work on `main` in the shared workspace unless Deus asks for a branch; prove live behaviour before closeout; commit only with Deus's permission; Linear `Done` only after Deus verifies.
