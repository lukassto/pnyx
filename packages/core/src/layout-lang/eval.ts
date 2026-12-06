// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { escapeHtml } from '../text/escape';
import { TemplateError, parseTemplate } from './parse';
import type { Arg, Node, TemplateData, TemplateHost, TemplateProblem } from './types';

const L = DEFAULTS.layoutLang;
const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);

interface Frame {
  readonly value: unknown;
  readonly index: number;
}

const own = (obj: unknown, key: string): unknown =>
  typeof obj === 'object' && obj !== null && !BLOCKED.has(key) && Object.hasOwn(obj, key)
    ? (obj as Record<string, unknown>)[key]
    : undefined;

const truthy = (value: unknown): boolean =>
  Array.isArray(value)
    ? value.length > 0
    : value !== undefined && value !== null && value !== false && value !== '';

const textOf = (value: unknown): string =>
  typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';

/** Resolves `a.b.c` against the innermost frame that has `a`. */
function lookupDotted(path: string, frames: readonly Frame[]): unknown {
  const [head = '', ...rest] = path.split('.');
  for (let i = frames.length - 1; i >= 0; i -= 1) {
    let value = own(frames[i]?.value, head);
    if (value === undefined) continue;
    for (const key of rest) value = own(value, key);
    return value;
  }
  return undefined;
}

/** The markup of a rendered template and what went wrong while rendering. */
export interface RenderedTemplate {
  readonly html: string;
  readonly problems: readonly TemplateProblem[];
}

class Run {
  out = '';
  iterations = 0;
  readonly problems: TemplateProblem[] = [];
  private readonly cache = new Map<string, Node[]>();

  constructor(private readonly host: TemplateHost) {}

  private emit(text: string): void {
    this.out += text;
    if (this.out.length > L.maxOutput)
      throw new TemplateError({
        code: 'E_TEMPLATE_LIMIT',
        params: { detail: `output over ${L.maxOutput} characters` },
      });
  }

  private lookup(path: string, frames: readonly Frame[]): unknown {
    const top = frames[frames.length - 1];
    if (path === 'this') return top?.value;
    if (path === '@index') return top?.index;
    if (path === '@number') return (top?.index ?? 0) + 1;
    return lookupDotted(path, frames);
  }

  private argument(arg: Arg, frames: readonly Frame[]): string {
    return 'lit' in arg ? arg.lit : textOf(this.lookup(arg.path, frames));
  }

  private resource(kind: 'icon' | 'asset', name: string): string {
    const found = kind === 'icon' ? this.host.icon(name) : this.host.asset(name);
    if (found === undefined)
      this.problems.push({
        code: 'E_TEMPLATE_RESOURCE',
        params: { kind, name: name.slice(0, 60) },
      });
    return found ?? '';
  }

  private partial(
    node: Extract<Node, { t: 'partial' }>,
    frames: readonly Frame[],
    depth: number,
  ): void {
    const source = this.host.partial(node.name);
    if (source === undefined || depth >= L.maxPartialDepth) {
      this.problems.push({ code: 'E_TEMPLATE_PARTIAL', params: { name: node.name } });
      return;
    }
    let ast = this.cache.get(node.name);
    if (ast === undefined) {
      ast = parseTemplate(source);
      this.cache.set(node.name, ast);
    }
    const props: Record<string, unknown> = {};
    for (const [key, arg] of Object.entries(node.args))
      props[key] = 'lit' in arg ? arg.lit : this.lookup(arg.path, frames);
    this.walk(ast, [{ value: props, index: 0 }], depth + 1);
  }

  private each(node: Extract<Node, { t: 'each' }>, frames: readonly Frame[], depth: number): void {
    const list = this.lookup(node.path, frames);
    if (!Array.isArray(list) || list.length === 0) {
      this.walk(node.alt, frames, depth);
      return;
    }
    list.forEach((value: unknown, index) => {
      this.iterations += 1;
      if (this.iterations > L.maxIterations)
        throw new TemplateError({
          code: 'E_TEMPLATE_LIMIT',
          params: { detail: `more than ${L.maxIterations} loop passes` },
        });
      this.walk(node.body, [...frames, { value, index }], depth);
    });
  }

  private renderNode(node: Node, frames: readonly Frame[], depth: number): void {
    switch (node.t) {
      case 'text':
        this.emit(node.v);
        break;
      case 'var':
        this.emit(escapeHtml(textOf(this.lookup(node.path, frames))));
        break;
      case 'md':
        this.emit(this.host.md(textOf(this.lookup(node.path, frames))));
        break;
      case 'icon':
        this.emit(this.resource('icon', this.argument(node.arg, frames)));
        break;
      case 'asset':
        this.emit(escapeHtml(this.resource('asset', this.argument(node.arg, frames))));
        break;
      case 'partial':
        this.partial(node, frames, depth);
        break;
      case 'if':
        this.walk(
          truthy(this.lookup(node.path, frames)) !== node.negate ? node.body : node.alt,
          frames,
          depth,
        );
        break;
      case 'each':
        this.each(node, frames, depth);
        break;
    }
  }

  walk(nodes: readonly Node[], frames: readonly Frame[], depth = 0): void {
    for (const node of nodes) this.renderNode(node, frames, depth);
  }
}

/**
 * Renders a layout template with data. Text is escaped, `md` goes through the host, and the only
 * other output is what the host returns for icons and assets. There is no way to run code: the
 * language has no expressions, helpers or filters, and depth, loop passes and output are capped,
 * so every template ends.
 */
export function renderTemplate(
  source: string,
  data: TemplateData,
  host: TemplateHost,
): RenderedTemplate {
  const run = new Run(host);
  try {
    run.walk(parseTemplate(source), [{ value: data, index: 0 }]);
  } catch (error) {
    if (error instanceof TemplateError)
      return { html: '', problems: [...run.problems, error.problem] };
    throw error;
  }
  return { html: run.out, problems: run.problems };
}
