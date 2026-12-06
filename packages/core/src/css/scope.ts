// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { ExtendCode } from '../messages/codes';
import { parseBlocks, splitTop, stripComments } from './parse';
import type { Block } from './parse';
import { checkDeclaration } from './declaration';

const C = DEFAULTS.css;

/** A rule or declaration that was dropped, or a size limit that was hit. */
export interface CssProblem {
  readonly code: Extract<ExtendCode, 'E_TRUST_CSS_REJECTED' | 'E_TRUST_CSS_LIMIT'>;
  readonly detail: string;
}

/** Where the rules go and how the scoper is bounded. */
export interface ScopeOptions {
  /** Selector that every rule is placed under, such as `.pnx-stage`. `:scope` stands for it. */
  readonly scope: string;
  /** Prefix for renamed `@keyframes`, so two scopes cannot clash. */
  readonly keyframePrefix: string;
  readonly maxBytes?: number;
  readonly maxRules?: number;
}

/** The scoped stylesheet with what was dropped. */
export interface ScopeResult {
  /** Only rules that passed. Safe to put in a `<style>` element. */
  readonly css: string;
  /** Size of the input and number of rules kept, recorded in the deck data. */
  readonly bytes: number;
  readonly rules: number;
  readonly problems: readonly CssProblem[];
}

// `url(` has no place in a selector, and an unclosed one swallows the rest of the stylesheet.
const BAD_SELECTOR = /[@\\;{}<]|url\s*\(|(?:^|[\s>+~(,])(?:html|body|head|:root|:host)(?![\w-])/i;
/**
 * Selectors that name or could pick out the pnyx mark: its class and data attribute, and class
 * attribute selectors with a substring operator. The mark also carries `!important` inline styles,
 * so this rule gives an author a clear error, it is not the only defence.
 */
const MARK_SELECTOR = /pnx-watermark|data-pnx|\[\s*class\s*[*^$|]=/i;
const SELECTOR_CHARS = /^[\w\s.#\-[\]="'~|^$*:()>+,%]+$/;
const FRAME_SELECTOR = /^(?:from|to|\d{1,3}(?:\.\d+)?%)(?:\s*,\s*(?:from|to|\d{1,3}(?:\.\d+)?%))*$/;
const MEDIA = /^[a-z0-9\s():,.\-/*]+$/i;
const IDENT = /^[a-zA-Z_][\w-]{0,47}$/;

class Scoper {
  readonly problems: CssProblem[] = [];
  rules = 0;
  private readonly frames = new Map<string, string>();

  constructor(private readonly options: ScopeOptions) {}

  private reject(detail: string): void {
    this.problems.push({ code: 'E_TRUST_CSS_REJECTED', detail });
  }

  private declarations(body: string, frames: boolean): string {
    const kept: string[] = [];
    for (const part of splitTop(body, ';')) {
      const checked = checkDeclaration(part, (name) => this.frames.get(name));
      if ('reason' in checked) this.reject(checked.reason);
      else kept.push(checked.value);
      if (frames && part.includes('{')) this.reject('nested rules are not supported');
    }
    return kept.join(';');
  }

  private selector(raw: string): string | undefined {
    if (!SELECTOR_CHARS.test(raw) || BAD_SELECTOR.test(raw)) {
      this.reject(`selector "${raw.slice(0, 60)}" is not allowed`);
      return undefined;
    }
    if (MARK_SELECTOR.test(raw)) {
      this.reject(`selector "${raw.slice(0, 60)}" targets the pnyx mark, which stays as it is`);
      return undefined;
    }
    const { scope } = this.options;
    return raw.includes(':scope') ? raw.replace(/:scope/g, scope) : `${scope} ${raw}`;
  }

  private rule(block: Block, depth: number): string {
    const { prelude, body } = block;
    if (body === undefined) {
      this.reject(`statement "${prelude.slice(0, 40)}" is not allowed`);
      return '';
    }
    if (prelude.startsWith('@')) return this.atRule(block, body, depth);
    if (body.includes('{')) {
      this.reject('nested rules are not supported');
      return '';
    }
    const selectors = splitTop(prelude, ',').map((s) => this.selector(s));
    if (selectors.length === 0 || selectors.some((s) => s === undefined)) return '';
    const decls = this.declarations(body, false);
    this.rules += 1;
    return decls === '' ? '' : `${selectors.join(',')}{${decls}}`;
  }

  private media(arg: string, body: string, depth: number): string {
    const inner = this.blocks(body, depth + 1);
    return inner === '' ? '' : `@media ${arg}{${inner}}`;
  }

  private keyframes(arg: string, body: string): string {
    const frames = parseBlocks(body).blocks.filter(
      (b) => b.body !== undefined && FRAME_SELECTOR.test(b.prelude),
    );
    const text = frames.map((b) => `${b.prelude}{${this.declarations(b.body ?? '', true)}}`);
    this.rules += 1;
    return `@keyframes ${this.frames.get(arg) ?? arg}{${text.join('')}}`;
  }

  private atRule(block: Block, body: string, depth: number): string {
    const head = /^@([a-z-]+)\s*(.*)$/is.exec(block.prelude);
    const name = (head?.[1] ?? '').toLowerCase();
    const arg = (head?.[2] ?? '').trim();
    if (name === 'media' && MEDIA.test(arg) && depth < C.maxDepth)
      return this.media(arg, body, depth);
    if (name.endsWith('keyframes') && IDENT.test(arg)) return this.keyframes(arg, body);
    this.reject(`@${name} is not allowed`);
    return '';
  }

  blocks(css: string, depth: number): string {
    const parsed = parseBlocks(css);
    if (!parsed.balanced) this.reject('unbalanced braces');
    return parsed.blocks.map((block) => this.rule(block, depth)).join('\n');
  }

  /** Keyframe names are known before any rule uses them, whatever the order in the file. */
  collectFrames(css: string): void {
    for (const block of parseBlocks(css).blocks) {
      const match = /^@(?:-webkit-)?keyframes\s+([a-zA-Z_][\w-]{0,47})$/i.exec(block.prelude);
      if (match?.[1] !== undefined)
        this.frames.set(match[1], `${this.options.keyframePrefix}${match[1]}`);
    }
  }
}

/**
 * Checks a stylesheet and puts every rule under a scope selector. Rules that fail are dropped and
 * reported. `@import`, `@font-face`, external `url()`, `expression()`, `position: fixed` and
 * selectors on html, body or :root never get through, so a stylesheet cannot reach outside the
 * deck stage or load anything.
 */
export function scopeCss(source: string, options: ScopeOptions): ScopeResult {
  const maxBytes = options.maxBytes ?? C.maxBytes;
  const maxRules = options.maxRules ?? C.maxRules;
  if (source.length > maxBytes) {
    const detail = `${source.length} bytes, the limit is ${maxBytes}`;
    return {
      css: '',
      bytes: source.length,
      rules: 0,
      problems: [{ code: 'E_TRUST_CSS_LIMIT', detail }],
    };
  }
  const scoper = new Scoper(options);
  const clean = stripComments(source);
  scoper.collectFrames(clean);
  const css = scoper.blocks(clean, 0);
  const problems = [...scoper.problems];
  if (scoper.rules > maxRules)
    problems.push({
      code: 'E_TRUST_CSS_LIMIT',
      detail: `${scoper.rules} rules, the limit is ${maxRules}`,
    });
  return {
    css: scoper.rules > maxRules ? '' : css,
    bytes: source.length,
    rules: scoper.rules,
    problems,
  };
}
