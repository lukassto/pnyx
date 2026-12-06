// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Pure helpers for Mermaid blocks in Markdown. Shared by `pnpm docs:diagrams` and the site build.

export const MAX_NODES = 15;
export const MAX_CHARS = 1500;

const FENCE = /^( {0,3})(`{3,}|~{3,})\s*([^`\s]*)[^`]*$/;
const KEYWORDS = new Set([
  'subgraph',
  'end',
  'direction',
  'flowchart',
  'graph',
  'TD',
  'TB',
  'LR',
  'RL',
  'BT',
]);

/**
 * Every ```mermaid block of a Markdown text, with its line number and the paragraph that follows it
 * (`after`, empty when there is none). Blocks inside another fence are not blocks.
 * @param {string} markdown
 * @returns {{ source: string, line: number, endLine: number, after: string }[]}
 */
export function extractMermaid(markdown) {
  const lines = markdown.split('\n');
  const found = [];
  let open = null;
  for (let i = 0; i < lines.length; i += 1) {
    const m = FENCE.exec(lines[i] ?? '');
    if (open === null) {
      if (m) open = { marker: m[2][0], size: m[2].length, lang: m[3] ?? '', start: i, body: [] };
    } else if (m && m[2][0] === open.marker && m[2].length >= open.size && (m[3] ?? '') === '') {
      if (open.lang.toLowerCase() === 'mermaid') {
        found.push({
          source: open.body.join('\n'),
          line: open.start + 1,
          endLine: i + 1,
          after: paragraphAfter(lines, i + 1),
        });
      }
      open = null;
    } else open.body.push(lines[i] ?? '');
  }
  return found;
}

/** The first paragraph after a blank line, as one line. Empty when a heading, list, table or fence comes first. */
function paragraphAfter(lines, from) {
  let i = from;
  while (i < lines.length && (lines[i] ?? '').trim() === '') i += 1;
  if (i === from) return '';
  const out = [];
  for (; i < lines.length && (lines[i] ?? '').trim() !== ''; i += 1)
    out.push((lines[i] ?? '').trim());
  const text = out.join(' ');
  return /^([#>|`~]|[-*+] |\d+[.)] |:::)/.test(text) ? '' : text;
}

const stripLabels = (line) =>
  line
    .replace(/"[^"]*"/g, ' ')
    .replace(/\|[^|]*\|/g, ' ')
    .replace(/\[[^\]]*\]|\([^)]*\)|\{[^}]*\}/g, ' ');

const flowchartNodes = (line, ids) => {
  if (/^(subgraph|end|direction)\b/.test(line)) return;
  // Labels are gone, so every word left is a node id (arrows hold no letters).
  for (const id of stripLabels(line).match(/[A-Za-z_]\w*/g) ?? [])
    if (!KEYWORDS.has(id)) ids.add(id);
};

const sequenceNodes = (line, ids) => {
  const p = /^(?:participant|actor)\s+(\S+)/.exec(line);
  if (p) ids.add(p[1]);
  const a = /^(\S+?)\s*(?:--?>>?|--?x|--?\)|-->>|->>)[+-]?\s*(\S+?)\s*:/.exec(line);
  if (a) {
    ids.add(a[1]);
    ids.add(a[2]);
  }
};

const stateNodes = (line, ids) => {
  const t = /^(\S+)\s*-->\s*(\S+?)\s*(?::.*)?$/.exec(line);
  if (t) for (const id of [t[1], t[2]]) if (id !== '[*]') ids.add(id);
};

/** How each diagram kind names its nodes, one line at a time. */
const NODE_COLLECTORS = {
  flowchart: flowchartNodes,
  graph: flowchartNodes,
  sequenceDiagram: sequenceNodes,
  'stateDiagram-v2': stateNodes,
  stateDiagram: stateNodes,
};

/**
 * Rough node count by diagram kind: distinct node ids of a flowchart or state diagram, distinct
 * participants of a sequence diagram. 0 for kinds it does not know.
 * @param {string} source
 */
export function countNodes(source) {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '' && !l.startsWith('%%'));
  const kind = (lines[0] ?? '').split(/\s+/)[0] ?? '';
  const ids = new Set();
  const collect = NODE_COLLECTORS[kind];
  if (collect) for (const line of lines.slice(1)) collect(line, ids);
  return ids.size;
}

/**
 * Problems of one extracted block: size caps and the missing description sentence.
 * @param {{ source: string, after: string }} block
 * @returns {string[]}
 */
export function blockProblems(block) {
  const out = [];
  if (block.source.trim() === '') out.push('the diagram is empty');
  if (block.source.length > MAX_CHARS)
    out.push(`the source has ${block.source.length} characters, the cap is ${MAX_CHARS}`);
  const nodes = countNodes(block.source);
  if (nodes > MAX_NODES) out.push(`the diagram has about ${nodes} nodes, the cap is ${MAX_NODES}`);
  if (block.after === '') out.push('no description paragraph follows the diagram');
  else if (!/[.!?:]$/.test(block.after))
    out.push('the description after the diagram does not end with a full stop');
  return out;
}

/**
 * Paragraph text to a short accessible label: markup removed, one line.
 * @param {string} text
 */
export function plainLabel(text) {
  return text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
