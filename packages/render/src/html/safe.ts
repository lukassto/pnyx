// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

declare const safeBrand: unique symbol;

/** Markup that is known to be safe. Only `esc`-based helpers and static templates create it. */
export type Html = string & { readonly [safeBrand]: true };

const ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

/** The one escape function. Every piece of text reaches the page through here. */
export function esc(value: string): string {
  return value.replace(/[&<>"'`]/g, (char) => ENTITIES[char] ?? char);
}

const trusted = (value: string): Html => value as Html;

/** Escaped text as markup. Use it for text nodes and attribute values. */
export const text = (value: string): Html => trusted(esc(value));

/** The empty markup. */
export const NONE: Html = trusted('');

/** Joins safe fragments. */
export const join = (parts: readonly Html[], separator = ''): Html =>
  trusted(parts.join(separator));

/** Scanner state that survives the interpolation points of one template. */
interface TidyState {
  inTag: boolean;
  quote: string;
}

/** Cache of tidied templates. The key is the frozen strings array of a call site, so it never grows. */
const tidied = new WeakMap<TemplateStringsArray, readonly string[]>();

/** Moves the scanner over one non-space character and reports what it saw. */
function scanChar(state: TidyState, char: string, next: string): void {
  if (state.quote !== '') {
    if (char === state.quote) state.quote = '';
  } else if (state.inTag && (char === '"' || char === "'")) state.quote = char;
  else if (!state.inTag && char === '<' && /[a-zA-Z/!]/.test(next)) state.inTag = true;
  else if (state.inTag && char === '>') state.inTag = false;
}

/** One fixed part of a template, with line-break whitespace dropped or turned into one space. */
function tidyPart(part: string, state: TidyState): string {
  let out = '';
  for (let i = 0; i < part.length; i += 1) {
    const char = part.charAt(i);
    if (/\s/.test(char)) {
      let end = i;
      while (end < part.length && /\s/.test(part.charAt(end))) end += 1;
      const run = part.slice(i, end);
      const layout = run.includes('\n') && state.quote === '';
      out += layout ? (state.inTag ? ' ' : '') : run;
      i = end - 1;
      continue;
    }
    scanChar(state, char, part.charAt(i + 1));
    out += char;
  }
  return out;
}

/**
 * Whitespace that contains a line break is layout in the source, not content. It becomes one space
 * between attributes of a tag and disappears everywhere else. The scan carries "inside a tag" and
 * "inside a quote" across the interpolation points.
 */
function tidy(strings: TemplateStringsArray): readonly string[] {
  const cached = tidied.get(strings);
  if (cached !== undefined) return cached;
  const state: TidyState = { inTag: false, quote: '' };
  const parts = strings.map((part) => tidyPart(part, state));
  tidied.set(strings, parts);
  return parts;
}

/**
 * Tagged template for markup. The fixed parts are trusted source code, every value must already be
 * `Html` or a number, so unescaped text cannot get in by accident.
 */
export function html(strings: TemplateStringsArray, ...values: readonly (Html | number)[]): Html {
  const parts = tidy(strings);
  let out = parts[0] ?? '';
  values.forEach((value, index) => {
    out += String(value) + (parts[index + 1] ?? '');
  });
  return trusted(out);
}

/** Markup from a constant defined in this repository, such as an inline SVG. Never pass user text. */
export const staticHtml = trusted;
