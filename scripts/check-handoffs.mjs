#!/usr/bin/env node
/**
 * Scan output/handoff/ for open Handover Cards addressed to a target harness
 * (claude | antigravity | codex).
 *
 * Usage:
 *   node scripts/check-handoffs.mjs <claude|antigravity|codex> [--format text|agy-hook]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const VALID_TARGETS = new Set(['claude', 'antigravity', 'codex']);
const args = process.argv.slice(2);
const target = (args[0] || '').toLowerCase();
const formatIdx = args.indexOf('--format');
const format = formatIdx !== -1 ? (args[formatIdx + 1] || 'text') : 'text';

function emit(lines) {
  if (format === 'agy-hook') {
    if (lines.length === 0) {
      process.stdout.write('{"injectSteps":[]}\n');
      return;
    }
    const payload = {
      injectSteps: [
        {
          systemMessage: {
            systemMessage: lines.join('\n'),
          },
        },
      ],
    };
    process.stdout.write(`${JSON.stringify(payload)}\n`);
    return;
  }

  if (lines.length > 0) {
    process.stdout.write(`${lines.join('\n')}\n`);
  }
}

if (!VALID_TARGETS.has(target)) {
  if (format === 'agy-hook') {
    emit([]);
    process.exit(0);
  }
  process.stderr.write('Usage: node scripts/check-handoffs.mjs <claude|antigravity|codex> [--format text|agy-hook]\n');
  process.exit(1);
}

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const handoffDir = path.join(repoRoot, 'output', 'handoff');

if (!fs.existsSync(handoffDir)) {
  emit([]);
  process.exit(0);
}

function stripCommentsAndBlankLines(text) {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line !== '---');
}

function isOpenHandoff(content, receiver) {
  const statusMatch = content.match(/^Status:\s*(open|closed|done)\b/im);
  if (statusMatch) {
    return statusMatch[1].toLowerCase() === 'open';
  }

  const receiptMatches = [...content.matchAll(/^##\s+(?:T\d+\s+)?Receipt\b.*$/gim)];
  if (receiptMatches.length === 0) {
    return true;
  }

  const lastHeading = receiptMatches[receiptMatches.length - 1];
  const afterReceipt = content.slice(lastHeading.index + lastHeading[0].length);
  const lines = stripCommentsAndBlankLines(afterReceipt);

  if (lines.length === 0) {
    return true;
  }

  const joined = lines.join('\n');
  if (/^(_pending_|pending|tbd|\(pending\))$/i.test(joined)) {
    return true;
  }

  // If the only note under Receipt is a lead fallback saying the handoff is
  // waiting for the receiver/Deus to open it, keep it flagged as open.
  const hasWaitingLeadNote =
    lines.length === 1 &&
    /^\*\*Lead note\b/i.test(lines[0]) &&
    /ready for Deus to open|waiting for/i.test(lines[0]) &&
    !new RegExp(`\\*\\*${receiver}\\b`, 'i').test(joined);

  return hasWaitingLeadNote;
}

function extractSummary(content) {
  const topic = content.match(/^Topic:\s*(.+)$/im)?.[1]?.trim();
  if (topic) return topic;
  const heading = content.match(/^#\s+(.+)$/m)?.[1]?.trim();
  return heading || 'Open handoff';
}

const filePattern = new RegExp(`-to-${target}(?:-|\\.md$)`, 'i');
const entries = fs
  .readdirSync(handoffDir)
  .filter((name) => name.endsWith('.md') && filePattern.test(name))
  .sort();

const openCards = [];
for (const name of entries) {
  const fullPath = path.join(handoffDir, name);
  const content = fs.readFileSync(fullPath, 'utf8');
  if (isOpenHandoff(content, target)) {
    openCards.push({
      relPath: `output/handoff/${name}`,
      summary: extractSummary(content),
    });
  }
}

if (openCards.length === 0) {
  emit([]);
  process.exit(0);
}

const outputLines = [
  `[Handoff Inbox: ${openCards.length} open brief(s) for ${target}]`,
  ...openCards.map((card) => `- ${card.relPath}: ${card.summary}`),
  `Read the open brief(s) above, execute only your owned paths (AGENTS.md §2/§8), and record your factual reply under "## Receipt".`,
];

emit(outputLines);
