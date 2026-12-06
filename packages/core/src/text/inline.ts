// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { findEmphasisEnd, matchIcon, matchLink } from './inline-match';
import { isSafeUrl } from './url';

/** Small inline AST. Renderers turn it into markup and escape every string themselves. */
export type InlineNode =
  | { t: 'text'; v: string }
  | { t: 'code'; v: string }
  /** An icon from the registry: `:icon{lucide:rocket}` or `:icon{rocket}`. Existence is checked at render time. */
  | { t: 'icon'; pack?: string; name: string }
  | { t: 'strong'; c: InlineNode[] }
  | { t: 'em'; c: InlineNode[] }
  | { t: 'link'; href: string; c: InlineNode[] };

/** Something in inline text that is refused or reported. */
export interface InlineProblem {
  code: 'E_SCHEMA_HTML_NOT_ALLOWED' | 'E_SCHEMA_UNSAFE_LINK' | 'E_SCHEMA_ICON_INVALID';
  /** The refused link target for UNSAFE_LINK, or the refused icon text for ICON_INVALID. */
  href?: string;
}

/** The parsed inline text with its problems. */
export interface InlineResult {
  nodes: InlineNode[];
  problems: InlineProblem[];
}

const ESCAPABLE = '\\`*_[]()<>';
const HTML_START = /^<[A-Za-z/!?]/;
const WORD_CHAR = /[\p{L}\p{N}]/u;

/** The state of one scan: the source, what has been read, and the text not yet flushed. */
interface Scan {
  readonly s: string;
  readonly allowLink: boolean;
  readonly problems: InlineProblem[];
  readonly nodes: InlineNode[];
  buffer: string;
}

/** A rule reads at `i` and returns the index after what it consumed, or undefined to pass. */
type Rule = (scan: Scan, i: number) => number | undefined;

const flush = (scan: Scan): void => {
  if (scan.buffer !== '') scan.nodes.push({ t: 'text', v: scan.buffer });
  scan.buffer = '';
};

const emit = (scan: Scan, node: InlineNode): void => {
  flush(scan);
  scan.nodes.push(node);
};

const nested = (scan: Scan, text: string, allowLink: boolean): InlineNode[] =>
  parseSegment(text, allowLink, scan.problems);

const escapeRule: Rule = (scan, i) => {
  const next = scan.s.charAt(i + 1);
  if (scan.s.charAt(i) !== '\\' || next === '' || !ESCAPABLE.includes(next)) return undefined;
  scan.buffer += next;
  return i + 2;
};

const htmlRule: Rule = (scan, i) => {
  if (scan.s.charAt(i) !== '<' || !HTML_START.test(scan.s.slice(i, i + 2))) return undefined;
  scan.problems.push({ code: 'E_SCHEMA_HTML_NOT_ALLOWED' });
  scan.buffer += '<';
  return i + 1;
};

const iconRule: Rule = (scan, i) => {
  if (!scan.s.startsWith(':icon{', i)) return undefined;
  const icon = matchIcon(scan.s, i);
  if (icon === undefined) return undefined;
  if (icon.node === undefined) {
    scan.problems.push({ code: 'E_SCHEMA_ICON_INVALID', href: icon.raw });
    scan.buffer += scan.s.slice(i, icon.end);
  } else emit(scan, icon.node);
  return icon.end;
};

const codeRule: Rule = (scan, i) => {
  if (scan.s.charAt(i) !== '`') return undefined;
  const end = scan.s.indexOf('`', i + 1);
  if (end <= i + 1) return undefined;
  emit(scan, { t: 'code', v: scan.s.slice(i + 1, end) });
  return end + 1;
};

const linkRule: Rule = (scan, i) => {
  if (scan.s.charAt(i) !== '[' || !scan.allowLink) return undefined;
  const link = matchLink(scan.s, i);
  if (link === undefined) return undefined;
  flush(scan);
  const children = nested(scan, link.label, false);
  if (isSafeUrl(link.href)) scan.nodes.push({ t: 'link', href: link.href, c: children });
  else {
    scan.problems.push({ code: 'E_SCHEMA_UNSAFE_LINK', href: link.href });
    scan.nodes.push(...children);
  }
  return link.end;
};

const strongRule: Rule = (scan, i) => {
  if (!scan.s.startsWith('**', i)) return undefined;
  const end = scan.s.indexOf('**', i + 2);
  if (end <= i + 2) return undefined;
  flush(scan);
  scan.nodes.push({ t: 'strong', c: nested(scan, scan.s.slice(i + 2, end), scan.allowLink) });
  return end + 2;
};

const emphasisRule: Rule = (scan, i) => {
  const ch = scan.s.charAt(i);
  const wordBefore = i > 0 && WORD_CHAR.test(scan.s.charAt(i - 1));
  if (ch !== '*' && !(ch === '_' && !wordBefore)) return undefined;
  const end = findEmphasisEnd(scan.s, i, ch);
  if (end <= 0) return undefined;
  flush(scan);
  scan.nodes.push({ t: 'em', c: nested(scan, scan.s.slice(i + 1, end), scan.allowLink) });
  return end + 1;
};

/** In the order they are tried: escapes and raw HTML first, then the constructs. */
const RULES: readonly Rule[] = [
  escapeRule,
  htmlRule,
  iconRule,
  codeRule,
  linkRule,
  strongRule,
  emphasisRule,
];

function parseSegment(s: string, allowLink: boolean, problems: InlineProblem[]): InlineNode[] {
  const scan: Scan = { s, allowLink, problems, nodes: [], buffer: '' };
  let i = 0;
  while (i < s.length) {
    let next: number | undefined;
    for (const rule of RULES) {
      next = rule(scan, i);
      if (next !== undefined) break;
    }
    if (next === undefined) {
      scan.buffer += s.charAt(i);
      next = i + 1;
    }
    i = next;
  }
  flush(scan);
  return scan.nodes;
}

/**
 * Parses the Markdown-light subset: **bold**, *italic* or _italic_, `code` and [text](url).
 * Never produces HTML. Raw HTML stays literal text and is reported as a problem, and a link with a
 * target other than https, mailto or relative is reduced to its label and reported.
 */
export function parseInline(text: string): InlineResult {
  const problems: InlineProblem[] = [];
  return { nodes: parseSegment(text, true, problems), problems };
}

/** The visible text of an AST, used for empty checks and slugs. */
export function inlineToPlain(nodes: readonly InlineNode[]): string {
  return nodes
    .map((node) =>
      node.t === 'text' || node.t === 'code'
        ? node.v
        : node.t === 'icon'
          ? ''
          : inlineToPlain(node.c),
    )
    .join('');
}
