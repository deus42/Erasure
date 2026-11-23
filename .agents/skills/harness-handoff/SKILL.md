---
name: harness-handoff
description: >-
  Cross-harness delegation, structured Handover Cards, automatic inbox pickup,
  and fallback rules between Claude (Opus), Antigravity (Gemini 4 Neon),
  and Codex (gpt-6.2-astra). Use when delegating work outside your harness lane,
  checking open briefs in output/handoff/, or writing a completion receipt.
---

# Cross-Harness Handoff & Inbox Pickup (Claude · Antigravity · Codex)

Authoritative role split lives in `AGENTS.md` §2 and §8. Never improvise outside your harness lane just because a prompt arrived in your chat.

## 1. Check Your Inbox First

Run the repo inbox checker for your harness (Claude and Antigravity also run this automatically via project hooks):

```sh
node scripts/check-handoffs.mjs <claude|antigravity|codex>
```

- Exit `0` with empty stdout means no open handoffs for your harness.
- If open handoffs are listed, inspect them before starting overlapping work.

## 2. Handover Card Format

Write briefs to `output/handoff/YYYY-MM-DD-<from>-to-<to>-<topic>.md` in English (use `claude`, `antigravity`, `codex`):

```markdown
# Handoff — <From> to <To>, YYYY-MM-DD

Topic: <one-line summary>
Status: open

## Goal
<Concrete outcome and user-visible finish line>

## Context / files to read
- `<exact repo paths>`

## Owned paths
- `<exact paths the receiver may modify; receiver touches nothing else>`

## Constraints
- <Scope limits, frozen items, no commit/push/5174 rules>

## Done when
- <Measurable acceptance criteria and verification commands>

## Receipt (<To> writes below)
```

When finishing a brief, flip `Status: open` to `Status: done` (if present) and append a dated, factual receipt under `## Receipt` listing changed files, exact verification run, and any `not checked` / `blocked` items.

## 3. Direct CLI Delegation (Verified on This Mac)

Run from `/Users/deus/Projects/The Getaway`:

- **Codex (Executor):**
  `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec -m gpt-6.2-astra -C "/Users/deus/Projects/The Getaway" "Read output/handoff/<file>.md and execute your part." < /dev/null`
- **Claude Code (Lead / Narrative / UI):**
  `/opt/homebrew/bin/claude -p "Read output/handoff/<file>.md and execute your part."`
- **Antigravity (Creative & Technical Director, read-only + receipt):**
  `/Users/deus/.local/bin/agy --mode accept-edits --settings .agents/agy-headless-readonly.json -p "Read output/handoff/<file>.md and execute your part."`

## 4. Fallbacks (Sandbox or Quota Exhausted)

- **Sandboxed harness:** never bypass sandbox boundaries. Write the handoff file cleanly — `.claude/settings.json` and `.agents/hooks.json` will surface it automatically on the target harness's next session/turn. Mention the path to Deus in one short Ukrainian line only if immediate action is needed.
- **Codex seems capped:** test it with a one-word prompt first (`codex exec -m gpt-6.2-astra ... "Reply with OK" < /dev/null`). If it really is capped, record the reset time in the active milestone note. Execution waits for Codex. Antigravity is not a fallback executor and writes code only when Deus assigns it a prototype himself (AGENTS.md §1, Deus 2026-11-22).
- **Concurrency:** never edit another active handoff's owned paths, and never commit while another harness has unfinished edits in the working tree.
