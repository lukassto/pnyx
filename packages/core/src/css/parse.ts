// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** A tiny CSS block parser: enough structure to scope and check rules, no full grammar. */

/** One top-level rule or statement of a stylesheet. */
export interface Block {
  /** Selector list or at-rule head, trimmed. */
  readonly prelude: string;
  /** Text inside the braces, or undefined for a statement such as `@import url(x);`. */
  readonly body: string | undefined;
}

/** Removes comments. Quotes are respected so `"/*"` in a string survives. */
export function stripComments(css: string): string {
  let out = '';
  let quote = '';
  for (let i = 0; i < css.length; i += 1) {
    const char = css.charAt(i);
    if (quote !== '') {
      out += char;
      if (char === quote) quote = '';
    } else if (char === '"' || char === "'") {
      quote = char;
      out += char;
    } else if (char === '/' && css.charAt(i + 1) === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end < 0 ? css.length : end + 1;
      out += ' ';
    } else out += char;
  }
  return out;
}

/** The quote state after `char`: the open quote character, or '' outside quotes. */
function nextQuote(quote: string, char: string): string {
  if (quote !== '') return char === quote ? '' : quote;
  return char === '"' || char === "'" ? char : '';
}

/** Splits at a separator that is not inside quotes or parentheses. */
export function splitTop(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const char = text.charAt(i);
    const quoted = quote !== '';
    quote = nextQuote(quote, char);
    if (quoted || quote !== '') continue;
    if (char === '(' || char === '[') depth += 1;
    else if (char === ')' || char === ']') depth = Math.max(0, depth - 1);
    else if (char === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.trim()).filter((part) => part !== '');
}

/** The index after the `}` that closes the block opened just before `from`, or -1. */
function blockEnd(css: string, from: number): number {
  let depth = 1;
  let quote = '';
  let j = from;
  for (; j < css.length && depth > 0; j += 1) {
    const c = css.charAt(j);
    const quoted = quote !== '';
    quote = nextQuote(quote, c);
    if (quoted || quote !== '') continue;
    if (c === '{') depth += 1;
    else if (c === '}') depth -= 1;
  }
  return depth > 0 ? -1 : j;
}

/** Reads the top-level blocks. An unbalanced brace makes the rest of the text one broken block. */
export function parseBlocks(css: string): { blocks: Block[]; balanced: boolean } {
  const blocks: Block[] = [];
  let start = 0;
  let quote = '';
  for (let i = 0; i < css.length; i += 1) {
    const char = css.charAt(i);
    const quoted = quote !== '';
    quote = nextQuote(quote, char);
    if (quoted || quote !== '') continue;
    if (char === ';') {
      blocks.push({ prelude: css.slice(start, i).trim(), body: undefined });
      start = i + 1;
    } else if (char === '{') {
      const end = blockEnd(css, i + 1);
      if (end < 0) return { blocks, balanced: false };
      blocks.push({ prelude: css.slice(start, i).trim(), body: css.slice(i + 1, end - 1) });
      start = end;
      i = end - 1;
    } else if (char === '}') return { blocks, balanced: false };
  }
  return { blocks, balanced: css.slice(start).trim() === '' };
}
