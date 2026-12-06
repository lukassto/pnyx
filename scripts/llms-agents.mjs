// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Writes llms-agents.txt, the one file an agent reads to make decks: the skill, the MCP tools and the
// error codes it meets. It is built from the generated references, so it cannot drift from them.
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

/** Codes an agent meets while writing a deck: one line each with the fix. Browser lint codes stay out. */
function codes(text) {
  const wanted =
    /^(E_SCHEMA_|E_OP_|E_TRUST_|E_THEME_|E_PARSE_|E_MCP_|E_LINT_(MISSING_NOTES|DUPLICATE_ID|EMPTY_TEXT|PLACEHOLDER_TEXT|TIMING))/;
  return text
    .split('\n')
    .filter((line) => /^\| `E_/.test(line))
    .map((line) =>
      line.split(' | ').map((cell) => cell.replace(/^\| | \|$/g, '').replace(/`/g, '')),
    )
    .filter(([code]) => wanted.test(code))
    .map(([code, message, fix]) => `- ${code}: ${message}${fix ? ` Fix: ${fix}` : ''}`)
    .join('\n');
}

const mcp = read('docs/reference/mcp-tools.md');
const mcpCodes = mcp.slice(mcp.indexOf('## MCP server errors'));
const text = `# pnyx for agents

> Make slide decks as structured data. One \`deck.md\` becomes a self-contained HTML deck and a synced speaker-notes page. This file holds the skill, the MCP tools and the error codes. Generated: do not edit it by hand, run \`pnpm docs:generate\`. Full docs: llms.txt.

## Skill

${body(read('skills/pnyx/SKILL.md')).trim()}

## Slide types, fields and limits

${body(read('skills/pnyx/reference/layouts.md'))
  .replace(/^# Layouts\n/, '')
  .replace(/^Generated from.*\n/m, '')
  .trim()}

## MCP tools

${tools(mcp)}

## Error codes

${codes(read('docs/reference/error-codes.md'))}
${codes(mcpCodes)}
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
