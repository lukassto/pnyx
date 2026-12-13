// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Writes llms-agents.txt, the one file an agent reads to make decks: the skill, the slide types and
// the MCP tools. Error codes stay out: every error arrives with its own fix, so listing them all
// here only costs context. It is built from the generated references, so it cannot drift from them.
// `--check` fails when the file differs. Run `pnpm docs:generate` after the references changed.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const out = resolve(root, 'llms-agents.txt');

/** The body of a markdown file below its YAML front matter. */
const body = (text) => text.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/<!--.*?-->\n/g, '');

/** The tools of the MCP reference: name, then its description, without the field tables. */
function tools(text) {
  const parts = text.split(/^### `(deck_\w+)`\n/m).slice(1);
  const lines = [];
  for (let i = 0; i < parts.length; i += 2) {
    const [description, , annotations] = parts[i + 1].split('\n\n');
    const fields = [...parts[i + 1].matchAll(/^\| `(\w+)` \|/gm)].map((m) => m[1]);
    lines.push(
      `- \`${parts[i]}\`: ${description}`,
      `  ${annotations}`,
      `  Arguments: ${fields.join(', ')}.`,
    );
  }
  return lines.join('\n');
}

const mcp = read('docs/reference/mcp-tools.md');
const text = `# pnyx for agents

> Make slide decks as structured data. One \`deck.md\` becomes a self-contained HTML deck and a synced speaker-notes page. This file holds the skill, every slide type and the MCP tools. With a shell, the skill alone is enough: \`pnyx layout show <type>\` prints one type on demand. Every error carries its fix; the full list is docs/reference/error-codes.md. Generated: do not edit it by hand, run \`pnpm docs:generate\`. Full docs: llms.txt.

## Skill

${body(read('skills/pnyx/SKILL.md')).trim()}

## Slide types, fields and limits

${body(read('skills/pnyx/reference/layouts.md'))
  .replace(/^# Layouts\n/, '')
  .replace(/^Generated from.*\n/m, '')
  .trim()}

## MCP tools

${tools(mcp)}
`;

if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(out, 'utf8');
  } catch {
    // missing file counts as a difference
  }
  if (current !== text) {
    console.error('llms-agents.txt is out of date. Run: pnpm docs:generate');
    process.exit(1);
  }
} else {
  writeFileSync(out, text);
  console.log('wrote llms-agents.txt');
}
