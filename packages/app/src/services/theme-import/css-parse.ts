// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { IMPORT_LIMITS as L } from './limits';

/** One property of a rule, as written. The value still holds `var()` and `!important`. */
export interface Decl {
  readonly prop: string;
  readonly value: string;
}

/** A style rule with its selector list and declarations, at-rules already flattened. */
export interface Rule {
  readonly selector: string;
  readonly decls: readonly Decl[];
}

/** What a tolerant read of a stylesheet found. Nothing in it was run or fetched. */
export interface ParsedCss {
  readonly rules: Rule[];
  readonly keyframes: number;
  readonly imports: number;
  readonly remoteUrls: number;
  readonly truncated: boolean;
}

const REMOTE_URL = /url\(\s*["']?\s*(?:https?:)?\/\//gi;

/** Removes comments. An unterminated one swallows the rest, like in a browser. */
export function stripComments(text: string): string {
  const parts: string[] = [];
  let at = 0;
  for (;;) {
    const open = text.indexOf('/*', at);
    if (open < 0) break;
    parts.push(text.slice(at, open));
    const close = text.indexOf('*/', open + 2);
    if (close < 0) return parts.join('');
    at = close + 2;
  }
  parts.push(text.slice(at));
  return parts.join('');
}

/** Index of the first of `stops` at paren depth 0 outside strings, or -1. Linear. */
export function scanTop(text: string, from: number, stops: string): number {
  let depth = 0;
  let quote = '';
  for (let i = from; i < text.length; i++) {
    const c = text.charAt(i);
    if (quote !== '') {
      if (c === '\\') i++;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth++;
    else if ((c === ')' || c === ']') && depth > 0) depth--;
    else if (depth === 0 && stops.includes(c)) return i;
  }
  return -1;
}

/** Index of the brace that closes the one before `from`, or the end of the text when it is open. */
function closeBrace(text: string, from: number): number {
  let depth = 1;
  let quote = '';
  for (let i = from; i < text.length; i++) {
    const c = text.charAt(i);
    if (quote !== '') {
      if (c === '\\') i++;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i;
  }
  return text.length;
}

/** Splits at a separator on the top level, so commas inside functions stay together. */
export function splitTop(text: string, sep: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (;;) {
    const at = scanTop(text, from, sep);
    if (at < 0) break;
    out.push(text.slice(from, at));
    from = at + 1;
  }
  out.push(text.slice(from));
  return out.map((part) => part.trim()).filter((part) => part !== '');
}

/** The declarations of a block. A segment with a brace is a nested rule and is skipped. */
function parseDecls(body: string): Decl[] {
  const out: Decl[] = [];
  for (const part of splitTop(body, ';')) {
    const colon = part.indexOf(':');
    if (colon <= 0 || part.includes('{')) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    if (!/^-{0,2}[a-z][\w-]*$/.test(prop)) continue;
    const value = part
      .slice(colon + 1)
      .replace(/!\s*important\s*$/i, '')
      .trim();
    if (value !== '' && out.length < L.maxDeclarationsPerRule) out.push({ prop, value });
  }
  return out;
}

const FLATTEN = /^@(?:media|supports|layer|container|document|scope)\b/i;

interface State {
  rules: Rule[];
  keyframes: number;
  imports: number;
  truncated: boolean;
}

function walk(text: string, depth: number, state: State): void {
  let at = 0;
  while (at < text.length) {
    const stop = scanTop(text, at, '{;}');
    if (stop < 0) return;
    const prelude = text.slice(at, stop).trim();
    const c = text.charAt(stop);
    if (c !== '{') {
      if (/^@import\b/i.test(prelude)) state.imports++;
      at = stop + 1;
      continue;
    }
    const end = closeBrace(text, stop + 1);
    const body = text.slice(stop + 1, end);
    at = end + 1;
    if (prelude.startsWith('@')) {
      if (/^@(?:-\w+-)?keyframes\b/i.test(prelude)) state.keyframes++;
      else if (FLATTEN.test(prelude) && !/\bprint\b/i.test(prelude) && depth < L.maxNesting)
        walk(body, depth + 1, state);
    } else if (prelude !== '') {
      if (state.rules.length >= L.maxRules) state.truncated = true;
      else state.rules.push({ selector: prelude, decls: parseDecls(body) });
    }
  }
}

/** Reads a stylesheet leniently: malformed input gives fewer rules, never an exception. */
export function parseCss(source: string): ParsedCss {
  const text = stripComments(source);
  const state: State = { rules: [], keyframes: 0, imports: 0, truncated: false };
  walk(text, 0, state);
  return { ...state, remoteUrls: (text.match(REMOTE_URL) ?? []).length };
}
