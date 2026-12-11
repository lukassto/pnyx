// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { parseColor } from '@pnyx/render';
import { scanTop, splitTop } from './css-parse';
import { IMPORT_LIMITS as L } from './limits';

/** A colour with channels 0 to 255 and alpha 0 to 1, as the shared colour parser returns it. */
export type Rgba = NonNullable<ReturnType<typeof parseColor>>;

/** Custom properties by name, the last declaration wins. */
export type Vars = ReadonlyMap<string, string>;

/** Index of the paren that closes the one at `open`, or -1. */
export function closeParen(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text.charAt(i);
    if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return i;
  }
  return -1;
}

interface Walk {
  steps: number;
  readonly stack: string[];
}

function substitute(value: string, vars: Vars, walk: Walk, depth: number): string | undefined {
  if (depth > L.maxVarDepth || value.length > L.maxValueChars) return undefined;
  let out = '';
  let at = 0;
  for (;;) {
    const open = value.indexOf('var(', at);
    if (open < 0) break;
    const close = closeParen(value, open + 3);
    if (close < 0 || ++walk.steps > L.maxVarSteps) return undefined;
    const [name = '', ...rest] = splitTop(value.slice(open + 4, close), ',').map((s) => s.trim());
    const own = vars.get(name);
    let got: string | undefined;
    if (own !== undefined && !walk.stack.includes(name)) {
      walk.stack.push(name);
      got = substitute(own, vars, walk, depth + 1);
      walk.stack.pop();
    }
    if (got === undefined && rest.length > 0)
      got = substitute(
        value.slice(value.indexOf(',', open) + 1, close).trim(),
        vars,
        walk,
        depth + 1,
      );
    if (got === undefined) return undefined;
    out += value.slice(at, open) + got;
    at = close + 1;
    if (out.length > L.maxValueChars) return undefined;
  }
  return out + value.slice(at);
}

/**
 * Replaces every `var()` by its value. A reference without value or fallback, a cycle, a chain
 * deeper than the limit or a value that grows past the limit gives undefined.
 */
export function resolveVars(value: string, vars: Vars): string | undefined {
  return value.includes('var(') ? substitute(value, vars, { steps: 0, stack: [] }, 0) : value;
}

/** Named colours that pages use, as channel values. Transparent has alpha zero. */
const NAMED: Readonly<Record<string, readonly [number, number, number, number]>> = {
  white: [255, 255, 255, 1],
  black: [0, 0, 0, 1],
  red: [255, 0, 0, 1],
  green: [0, 128, 0, 1],
  blue: [0, 0, 255, 1],
  orange: [255, 165, 0, 1],
  yellow: [255, 255, 0, 1],
  purple: [128, 0, 128, 1],
  gray: [128, 128, 128, 1],
  grey: [128, 128, 128, 1],
  silver: [192, 192, 192, 1],
  navy: [0, 0, 128, 1],
  teal: [0, 128, 128, 1],
  transparent: [0, 0, 0, 0],
};

const COLOR_FUNCTIONS = new Set(['rgb', 'rgba', 'hsl', 'hsla']);
const OPAQUE_FUNCTIONS = new Set(['color-mix', 'oklch', 'oklab', 'lch', 'lab', 'color', 'hwb']);

/** What a value holds: the colours the shared parser reads, and the ones it cannot. */
export interface ColorsFound {
  readonly colors: Rgba[];
  readonly unsupported: number;
}

function parseFunction(name: string, inner: string): Rgba | undefined {
  const color = parseColor(`${name}(${inner})`);
  const finite = color !== undefined && [color.r, color.g, color.b, color.a].every(Number.isFinite);
  return finite ? color : undefined;
}

const merge = (into: ColorsFound & { colors: Rgba[] }, from: ColorsFound): ColorsFound => {
  into.colors.push(...from.colors);
  return { colors: into.colors, unsupported: into.unsupported + from.unsupported };
};

/** A colour function or any other function at `word`, read to its closing paren. */
function readFunction(
  value: string,
  word: string,
  open: number,
  depth: number,
): { found: ColorsFound; end: number } {
  const close = closeParen(value, open);
  const end = close < 0 ? value.length : close;
  const inner = value.slice(open + 1, end);
  if (COLOR_FUNCTIONS.has(word)) {
    const color = parseFunction(word, inner);
    return {
      found: {
        colors: color === undefined ? [] : [color],
        unsupported: color === undefined ? 1 : 0,
      },
      end: end + 1,
    };
  }
  if (OPAQUE_FUNCTIONS.has(word)) return { found: { colors: [], unsupported: 1 }, end: end + 1 };
  if (word === 'url' || depth >= L.maxVarDepth)
    return { found: { colors: [], unsupported: 0 }, end: end + 1 };
  return { found: colorsIn(inner, depth + 1), end: end + 1 };
}

/** A hex colour at `at`, and the index after the `#` token. */
function readHex(value: string, at: number): { color: Rgba | undefined; end: number } {
  const m = /^#[0-9a-fA-F]{3,8}\b/.exec(value.slice(at, at + 10));
  return m === null
    ? { color: undefined, end: at + 1 }
    : { color: parseColor(m[0]), end: at + m[0].length };
}

/** Scans a text for colour tokens in source order. Quoted text and `url()` are skipped. */
export function colorsIn(value: string, depth = 0): ColorsFound {
  let acc: ColorsFound = { colors: [], unsupported: 0 };
  let i = 0;
  while (i < value.length) {
    const c = value.charAt(i);
    if (c === '"' || c === "'") {
      const close = value.indexOf(c, i + 1);
      i = close < 0 ? value.length : close + 1;
    } else if (c === '#') {
      const hex = readHex(value, i);
      if (hex.color !== undefined) acc.colors.push(hex.color);
      i = hex.end;
    } else if (/[a-zA-Z]/.test(c) && !/[\w-]/.test(value.charAt(i - 1))) {
      let j = i;
      while (j < value.length && /[\w-]/.test(value.charAt(j))) j++;
      const word = value.slice(i, j).toLowerCase();
      if (value.charAt(j) === '(') {
        const read = readFunction(value, word, j, depth);
        acc = merge(acc, read.found);
        i = read.end;
      } else {
        const named = NAMED[word];
        if (named !== undefined)
          acc.colors.push({ r: named[0], g: named[1], b: named[2], a: named[3] });
        i = j;
      }
    } else i++;
  }
  return acc;
}

/** The first colour of a value, or undefined. */
export const firstColor = (value: string): Rgba | undefined => colorsIn(value).colors[0];

/** A value without its `url()` and gradient functions: what is left is the plain colour part. */
export function plainPart(value: string): string {
  let out = value;
  for (;;) {
    const m = /(?:url|(?:repeating-)?(?:linear|radial|conic)-gradient)\(/i.exec(out);
    if (m === null) return out;
    const close = closeParen(out, m.index + m[0].length - 1);
    out = out.slice(0, m.index) + (close < 0 ? '' : out.slice(close + 1));
  }
}

/** Top-level words of a value, split at spaces outside functions. */
export function words(value: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (;;) {
    const at = scanTop(value, from, ' ');
    if (at < 0) break;
    out.push(value.slice(from, at));
    from = at + 1;
  }
  out.push(value.slice(from));
  return out.filter((w) => w !== '');
}
