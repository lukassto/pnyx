// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

const D = DEFAULTS.visuals.diagram;

/** The Mermaid diagram kinds that pnyx accepts. */
export type DiagramKind = (typeof D.kinds)[number];

/** The outcome of checking a diagram source. */
export interface DiagramCheck {
  readonly kind: DiagramKind | undefined;
  /** Rough count of nodes, entities, actors, states or entries. */
  readonly nodes: number;
  readonly problems: readonly {
    readonly code: 'KIND' | 'FORBIDDEN' | 'TOO_BIG';
    readonly detail: string;
  }[];
}

/**
 * Directives and statements that would let a diagram set its own theme, load a script, open a
 * link or paint outside the deck tokens. The deck decides how a diagram looks, never its source.
 */
const FORBIDDEN: readonly { readonly pattern: RegExp; readonly what: string }[] = [
  { pattern: /%%\s*\{/, what: 'a %%{ directive (init, theme or securityLevel)' },
  { pattern: /^\s*---\s*$/m, what: 'a front matter block' },
  {
    pattern: /^\s*(?:click|callback|call|link|links)\s/im,
    what: 'a click, link or callback statement',
  },
  {
    pattern: /^\s*(?:style|classDef|linkStyle|themeCSS)\s/im,
    what: 'a style or classDef statement',
  },
  { pattern: /:::/, what: 'a ::: style class' },
  {
    pattern: /\b(?:theme|themeVariables|securityLevel|themeCSS)\b\s*[:=]/i,
    what: 'a theme or security setting',
  },
  { pattern: /<\s*\/?\s*[a-z!]/i, what: 'HTML tags' },
  { pattern: /javascript:|data:[a-z]+\/|https?:\/\//i, what: 'a URL or script scheme' },
];

const SEPARATORS =
  /\s*(?:[-=.~]+[>xo]{1,2}|<[-=.]+>?|[-=.]{2,}|\|[^|]*\||&|;|,|:|\{|\}|\[|\]|\(|\))\s*/;
const HEADER = new RegExp(`^(${D.kinds.join('|')}|graph)\\b`);

const NOT_AN_ID = /^(?:subgraph|end|direction|note|state|class|as|TB|TD|BT|RL|LR)$/;
const ID_KINDS: readonly (DiagramKind | undefined)[] = [
  'flowchart',
  'stateDiagram-v2',
  'classDiagram',
  'erDiagram',
];
type Problem = DiagramCheck['problems'][number];

/** The distinct node, state, class or entity names the lines mention. */
function countIds(lines: readonly string[]): number {
  const ids = new Set<string>();
  for (const line of lines)
    for (const part of line.split(SEPARATORS)) {
      const id = /^[A-Za-z_][\w-]*/.exec(part.trim())?.[0];
      if (id !== undefined && !NOT_AN_ID.test(id)) ids.add(id);
    }
  return ids.size;
}

/** The kind of the first line, with the problems that line causes. */
function readKind(header: string): { kind: DiagramKind | undefined; problems: Problem[] } {
  const match = HEADER.exec(header);
  const word = match?.[1];
  const kind = word === 'graph' ? 'flowchart' : (word as DiagramKind | undefined);
  const problems: Problem[] = [];
  if (match === null)
    problems.push({ code: 'KIND', detail: header.split(/\s/)[0]?.slice(0, 30) ?? '' });
  if (word === 'graph') problems.push({ code: 'KIND', detail: 'graph (write "flowchart")' });
  return { kind, problems };
}

/** Checks a Mermaid definition without running Mermaid: kind, forbidden statements, size. */
export function checkDiagramSource(source: string): DiagramCheck {
  const body = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !(line.startsWith('%%') && !line.startsWith('%%{')));
  const { kind, problems } = readKind(body[0] ?? '');
  for (const { pattern, what } of FORBIDDEN)
    if (pattern.test(source)) problems.push({ code: 'FORBIDDEN', detail: what });
  if (body.length > D.maxLines)
    problems.push({ code: 'TOO_BIG', detail: `${body.length} lines, the limit is ${D.maxLines}` });
  const rest = body.slice(1);
  const nodes = ID_KINDS.includes(kind) ? countIds(rest) : rest.length;
  if (nodes > D.maxNodes)
    problems.push({ code: 'TOO_BIG', detail: `about ${nodes} nodes, the limit is ${D.maxNodes}` });
  return { kind, nodes, problems };
}
