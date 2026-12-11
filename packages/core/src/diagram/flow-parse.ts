// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type {
  FlowDirection,
  FlowEdge,
  FlowGraph,
  FlowGroup,
  FlowNode,
  FlowShape,
} from './flow-types';

/**
 * Reads the flowchart subset of Mermaid that pnyx draws itself: nodes with the common shapes,
 * edges with labels, `&` lists and chains, subgraphs with their own `direction`. Anything else
 * returns a reason, and the build hands the source to Mermaid instead.
 */
export type FlowParse =
  | { readonly ok: true; readonly graph: FlowGraph }
  | { readonly ok: false; readonly reason: string };

type Shape = readonly [open: string, closers: readonly string[], shape: FlowShape];

/** Bracket pairs, longest opener first, so `([` wins over `(`. */
const SHAPES: readonly Shape[] = [
  ['([', ['])'], 'stadium'],
  ['[(', [')]'], 'cylinder'],
  ['[[', [']]'], 'subroutine'],
  ['((', ['))'], 'circle'],
  ['{{', ['}}'], 'hexagon'],
  ['[/', ['/]', '\\]'], 'rect'],
  ['[\\', ['\\]', '/]'], 'rect'],
  ['[', [']'], 'rect'],
  ['(', [')'], 'round'],
  ['{', ['}'], 'diamond'],
  ['>', [']'], 'rect'],
];

const ID = /^[\p{L}\p{N}_]+(?:[-.][\p{L}\p{N}_]+)*/u;
const HEAD = String.raw`(>|[ox](?![\p{L}\p{N}_]))?`;
const WORD = /[\p{L}\p{N}_]/u;
/**
 * `-- text -->`, `== text ==>`, `-. text .->`: the label sits inside the arrow. Each entry is the
 * opener, the characters that may not follow it, the closer and the character its run repeats.
 * They are read by hand: a pattern with whitespace on both sides of a lazy label backtracks badly.
 */
const TEXT_EDGES: readonly (readonly [string, string, string, string, FlowEdge['line']])[] = [
  ['--', '->.', '--', '-', 'solid'],
  ['==', '=>', '==', '=', 'thick'],
  ['-.', '-.', '.-', '-', 'dotted'],
];
/** `-->`, `---`, `==>`, `-.->`, `<-->`, each with an optional `|label|`. */
const PIPE_EDGE = new RegExp(String.raw`^(<)?(-{2,}|={2,}|-\.+-)${HEAD}(?:\s*\|([^|]*)\|)?`, 'u');
const DIRECTIONS = new Set(['TB', 'TD', 'BT', 'RL', 'LR']);
const UNSUPPORTED = /^(?:style|classDef|class|click|linkStyle|callback)\b/;

const direction = (word: string | undefined): FlowDirection =>
  word === 'LR' || word === 'RL' || word === 'BT' ? word : 'TB';

/** Mermaid quotes and markdown strings: the label is the text inside them. */
const cleanLabel = (raw: string): string =>
  raw
    .trim()
    .replace(/^"([\s\S]*)"$/, '$1')
    .replace(/^`([\s\S]*)`$/, '$1')
    .replace(/\s+/g, ' ')
    .trim();

interface Builder {
  dir: FlowDirection;
  readonly nodes: Map<string, { label: string; shape: FlowShape; group: string | undefined }>;
  readonly groups: Map<string, { label: string; parent: string | undefined; dir?: FlowDirection }>;
  readonly edges: FlowEdge[];
  readonly stack: string[];
}

/** One node reference at `pos`: its id, an optional shape and label, and where it ends. */
function readNode(
  line: string,
  pos: number,
): { id: string; label?: string; shape?: FlowShape; end: number } | undefined {
  const id = ID.exec(line.slice(pos))?.[0];
  if (id === undefined) return undefined;
  let at = pos + id.length;
  const shape = SHAPES.find(([open]) => line.startsWith(open, at));
  if (shape === undefined) return { id, end: at };
  at += shape[0].length;
  const quoted = line[at] === '"' ? line.indexOf('"', at + 1) : -1;
  const from = quoted >= 0 ? quoted + 1 : at;
  const close = shape[1]
    .map((closer) => ({ closer, index: line.indexOf(closer, from) }))
    .filter((c) => c.index >= 0)
    .sort((a, b) => a.index - b.index)[0];
  if (close === undefined) return undefined;
  const label = cleanLabel(line.slice(at, close.index));
  return { id, label, shape: shape[2], end: close.index + close.closer.length };
}

interface Link {
  readonly label: string | undefined;
  readonly line: FlowEdge['line'];
  readonly head: FlowEdge['head'];
  readonly end: number;
}

/** A link with its label inside the arrow, such as `-- text -->`, read in one pass. */
function readTextLink(rest: string, pos: number): Link | undefined {
  const start = rest.startsWith('<') ? 1 : 0;
  for (const [open, notNext, close, run, style] of TEXT_EDGES) {
    if (!rest.startsWith(open, start) || notNext.includes(rest[start + 2] ?? '')) continue;
    const at = rest.indexOf(close, start + 2);
    if (at < 0) continue;
    const label = cleanLabel(rest.slice(start + 2, at));
    if (label === '') continue;
    let end = at + close.length;
    while (rest[end] === run) end += 1;
    const next = rest[end] ?? '';
    const head =
      next === '>' || ((next === 'o' || next === 'x') && !WORD.test(rest[end + 1] ?? ''));
    return {
      label,
      line: style,
      head: { start: start === 1, end: head },
      end: pos + end + (head ? 1 : 0),
    };
  }
  return undefined;
}

function readLink(line: string, pos: number): Link | undefined {
  const rest = line.slice(pos);
  const text = readTextLink(rest, pos);
  if (text !== undefined) return text;
  const m = PIPE_EDGE.exec(rest);
  if (m === null) return undefined;
  const body = m[2] ?? '';
  const label = m[4] === undefined ? undefined : cleanLabel(m[4]);
  return {
    label: label === '' ? undefined : label,
    line: body.startsWith('=') ? 'thick' : body.includes('.') ? 'dotted' : 'solid',
    head: { start: m[1] !== undefined, end: m[3] !== undefined },
    end: pos + m[0].length,
  };
}

const skip = (line: string, pos: number): number => {
  let at = pos;
  while (at < line.length && /\s/.test(line[at] ?? '')) at += 1;
  return at;
};

/** Records a mentioned node. The first group a node is named in keeps it. */
function mention(b: Builder, ref: { id: string; label?: string; shape?: FlowShape }): void {
  const group = b.stack.at(-1);
  const known = b.nodes.get(ref.id);
  if (known === undefined) {
    b.nodes.set(ref.id, { label: ref.label ?? ref.id, shape: ref.shape ?? 'rect', group });
    return;
  }
  if (ref.label !== undefined) known.label = ref.label;
  if (ref.shape !== undefined) known.shape = ref.shape;
  known.group ??= group;
}

/** A list of nodes joined by `&`. */
function readList(b: Builder, line: string, pos: number): { ids: string[]; end: number } | string {
  const ids: string[] = [];
  let at = pos;
  for (;;) {
    const ref = readNode(line, skip(line, at));
    if (ref === undefined) return `cannot read a node at "${line.slice(at).trim().slice(0, 24)}"`;
    mention(b, ref);
    ids.push(ref.id);
    at = skip(line, ref.end);
    if (line[at] !== '&') return { ids, end: at };
    at += 1;
  }
}

/** One statement: a node list, then any number of links each followed by a node list. */
function readStatement(b: Builder, line: string): string | undefined {
  let list = readList(b, line, 0);
  if (typeof list === 'string') return list;
  for (;;) {
    const at = skip(line, list.end);
    if (at >= line.length) return undefined;
    if (line[at] === ';') {
      const rest = line.slice(at + 1).trim();
      return rest === '' ? undefined : readStatement(b, rest);
    }
    const link = readLink(line, at);
    if (link === undefined) return `cannot read "${line.slice(at).slice(0, 24)}"`;
    const next = readList(b, line, link.end);
    if (typeof next === 'string') return next;
    for (const from of list.ids)
      for (const to of next.ids)
        b.edges.push({ from, to, label: link.label, line: link.line, head: link.head });
    list = next;
  }
}

/** `id[Label]` or `id [Label]` of a subgraph line, read without backtracking. */
function namedGroup(rest: string): { id: string; label: string } | undefined {
  const id = /^[\p{L}\p{N}_-]+/u.exec(rest)?.[0];
  if (id === undefined) return undefined;
  const after = rest.slice(id.length).trimStart();
  if (!after.startsWith('[') || !after.endsWith(']')) return undefined;
  return { id, label: cleanLabel(after.slice(1, -1)) };
}

function openGroup(b: Builder, rest: string): void {
  const named = namedGroup(rest);
  const id = named?.id ?? cleanLabel(rest);
  const label = named === undefined ? cleanLabel(rest) : named.label;
  b.groups.set(id, { label: label === '' ? id : label, parent: b.stack.at(-1) });
  b.stack.push(id);
}

function readLine(b: Builder, line: string): string | undefined {
  if (UNSUPPORTED.test(line)) return `"${line.split(/\s/)[0] ?? ''}" lines`;
  const word = line.split(/\s/, 1)[0];
  if (word === 'subgraph' && line.length > word.length) {
    openGroup(b, line.slice(word.length).trim());
    return undefined;
  }
  if (/^end\s*;?$/.test(line))
    return b.stack.pop() === undefined ? 'an "end" without subgraph' : undefined;
  const dir = /^direction\s+(TB|TD|BT|RL|LR)\s*;?$/.exec(line);
  if (dir === null) return readStatement(b, line);
  const group = b.groups.get(b.stack.at(-1) ?? '');
  if (group === undefined) b.dir = direction(dir[1]);
  else group.dir = direction(dir[1]);
  return undefined;
}

function finish(b: Builder): FlowGraph {
  const nodes: FlowNode[] = [...b.nodes]
    .filter(([id]) => !b.groups.has(id))
    .map(([id, n]) => ({ id, label: n.label, shape: n.shape, group: n.group }));
  const groups: FlowGroup[] = [...b.groups].map(([id, g]) => ({
    id,
    label: g.label,
    parent: g.parent,
    direction: g.dir,
  }));
  return { direction: b.dir, nodes, groups, edges: b.edges };
}

/** Parses a flowchart source into plain data, or says why it is not in the drawn subset. */
export function parseFlow(source: string): FlowParse {
  const lines = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('%%'));
  const header = (lines[0] ?? '').replace(/;$/, '').trim().split(/\s+/);
  const dir = header[1];
  const known = header[0] === 'flowchart' && header.length <= 2;
  if (!known || (dir !== undefined && !DIRECTIONS.has(dir)))
    return { ok: false, reason: 'not a flowchart' };
  const b: Builder = {
    dir: direction(dir),
    nodes: new Map(),
    groups: new Map(),
    edges: [],
    stack: [],
  };
  for (const line of lines.slice(1)) {
    const problem = readLine(b, line);
    if (problem !== undefined) return { ok: false, reason: problem };
  }
  if (b.stack.length > 0) return { ok: false, reason: 'a subgraph without "end"' };
  const graph = finish(b);
  if (graph.nodes.length === 0) return { ok: false, reason: 'no nodes' };
  if (graph.nodes.length + graph.groups.length > DEFAULTS.visuals.diagram.maxNodes)
    return { ok: false, reason: 'too many nodes' };
  return { ok: true, graph };
}
