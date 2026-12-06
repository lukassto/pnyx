// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Arg, Node, TemplateProblem } from './types';

const L = DEFAULTS.layoutLang;
const PATH = String.raw`(?:this|@index|@number|[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)`;
const ARG = String.raw`(?:"[^"\\{}]{0,200}"|${PATH})`;

/** A template problem that stops parsing or rendering. Callers turn it into an issue. */
export class TemplateError extends Error {
  constructor(readonly problem: TemplateProblem) {
    super(problem.code);
  }
}

const syntax = (position: number, detail: string): TemplateError =>
  new TemplateError({ code: 'E_TEMPLATE_SYNTAX', params: { position, detail } });

const arg = (raw: string): Arg => (raw.startsWith('"') ? { lit: raw.slice(1, -1) } : { path: raw });

const PATTERNS = {
  path: new RegExp(`^${PATH}$`),
  call: new RegExp(`^(icon|asset)\\s+(${ARG})$`),
  block: new RegExp(`^#(each|if|unless)\\s+(${PATH})$`),
  partial: new RegExp(`^>\\s*([a-z][a-z0-9-]{0,31})((?:\\s+[a-z]\\w*=${ARG})*)$`),
  triple: new RegExp(`^md\\s+(${PATH})$`),
};

interface Open {
  readonly kind: 'each' | 'if';
  readonly node: Extract<Node, { t: 'each' | 'if' }>;
  inAlt: boolean;
}

const limit = (detail: string): TemplateError =>
  new TemplateError({ code: 'E_TEMPLATE_LIMIT', params: { detail } });

/** The open blocks and the nodes collected so far, with the node and depth limits enforced. */
class Builder {
  readonly root: Node[] = [];
  readonly stack: Open[] = [];
  private count = 0;

  get top(): Open | undefined {
    return this.stack[this.stack.length - 1];
  }

  push(node: Node): void {
    this.count += 1;
    if (this.count > L.maxNodes) throw limit(`more than ${L.maxNodes} nodes`);
    const top = this.top;
    (top === undefined ? this.root : top.inAlt ? top.node.alt : top.node.body).push(node);
  }

  open(node: Open['node']): void {
    if (this.stack.length >= L.maxDepth) throw limit(`blocks nested deeper than ${L.maxDepth}`);
    this.push(node);
    this.stack.push({ kind: node.t, node, inAlt: false });
  }

  startAlternative(at: number): void {
    const top = this.top;
    if (top === undefined || top.inAlt) throw syntax(at, '{{else}} without an open block');
    top.inAlt = true;
  }

  close(at: number, inner: string): void {
    const top = this.stack.pop();
    const name = inner.slice(1);
    if (top === undefined || (top.kind !== name && !(name === 'unless' && top.kind === 'if')))
      throw syntax(at, `unexpected {{${inner}}}`);
  }
}

function partialArgs(raw: string): Record<string, Arg> {
  const args: Record<string, Arg> = {};
  for (const m of raw.matchAll(/([a-z]\w*)=(\S+)/g))
    if (m[1] !== undefined && m[2] !== undefined) args[m[1]] = arg(m[2]);
  return args;
}

/** Handles the inside of a `{{ ... }}` tag that is not a variable, comment, else or close. */
function directive(builder: Builder, at: number, inner: string): void {
  const block = PATTERNS.block.exec(inner);
  if (block?.[1] !== undefined && block[2] !== undefined) {
    builder.open(
      block[1] === 'each'
        ? { t: 'each', path: block[2], body: [], alt: [] }
        : { t: 'if', path: block[2], negate: block[1] === 'unless', body: [], alt: [] },
    );
    return;
  }
  const call = PATTERNS.call.exec(inner);
  if (call?.[1] !== undefined && call[2] !== undefined) {
    builder.push({ t: call[1] as 'icon' | 'asset', arg: arg(call[2]) });
    return;
  }
  const partial = PATTERNS.partial.exec(inner);
  if (partial?.[1] !== undefined) {
    builder.push({ t: 'partial', name: partial[1], args: partialArgs(partial[2] ?? '') });
    return;
  }
  throw syntax(at, `"${inner.slice(0, 40)}" is not part of the template language`);
}

/** Handles one double-brace tag. */
function tag(builder: Builder, at: number, inner: string): void {
  if (inner.startsWith('!')) return;
  if (inner === 'else') builder.startAlternative(at);
  else if (PATTERNS.path.test(inner)) builder.push({ t: 'var', path: inner });
  else if (inner.startsWith('/')) builder.close(at, inner);
  else directive(builder, at, inner);
}

/** Handles `{{{md field}}}`. */
function rawMarkdown(builder: Builder, at: number, inner: string): void {
  const md = PATTERNS.triple.exec(inner);
  if (md?.[1] === undefined) throw syntax(at, 'triple braces take "md field"');
  builder.push({ t: 'md', path: md[1] });
}

/** Parses a layout template. Throws `TemplateError` for syntax and limit problems. */
export function parseTemplate(source: string): Node[] {
  if (source.length > L.maxSource) throw limit(`source over ${L.maxSource} characters`);
  const builder = new Builder();
  let i = 0;
  while (i < source.length) {
    const open = source.indexOf('{{', i);
    if (open < 0) {
      builder.push({ t: 'text', v: source.slice(i) });
      break;
    }
    if (open > i) builder.push({ t: 'text', v: source.slice(i, open) });
    const triple = source.startsWith('{{{', open);
    const width = triple ? 3 : 2;
    const close = source.indexOf(triple ? '}}}' : '}}', open + 2);
    if (close < 0) throw syntax(open, 'a tag is not closed');
    const inner = source.slice(open + width, close).trim();
    i = close + width;
    if (triple) rawMarkdown(builder, open, inner);
    else tag(builder, open, inner);
  }
  if (builder.stack.length > 0) throw syntax(source.length, 'a block is not closed');
  return builder.root;
}
