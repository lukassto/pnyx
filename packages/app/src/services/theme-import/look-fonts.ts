// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { FONT_MANIFEST } from '@pnyx/render';
import { splitTop } from './css-parse';
import { hasToken, pickLast } from './sheet';
import type { Picked, Sheet } from './sheet';
import { ROOT, STAGE } from './look-colors';

export type FontRole = 'body' | 'heading' | 'mono';
type FontClass = 'sans' | 'serif' | 'mono';

/** The font a role gets: a bundled family, and whether it is the one the page named. */
export interface FontChoice {
  readonly family: string;
  readonly cls: FontClass;
  /** `exact` when the page named a bundled family, `class` when it was matched by kind. */
  readonly match: 'exact' | 'class';
  /** The first family of the page's stack, for the report. */
  readonly named: string;
  readonly from: string;
}

/** The bundled family that stands for each kind of font. */
const BY_CLASS: Readonly<Record<FontClass, string>> = {
  sans: 'Inter',
  serif: 'Source Serif 4',
  mono: 'JetBrains Mono',
};

const MONO_WORD = /mono|consolas|courier|menlo|monaco|code|typewriter/i;
const SERIF_WORD =
  /garamond|georgia|times|palatino|baskerville|merriweather|playfair|lora|cambria|didot/i;

/** The family names of a `font-family` value, unquoted, without custom property leftovers. */
function familyStack(value: string): string[] {
  return splitTop(value, ',').map((name) => name.replace(/^["']|["']$/g, '').trim());
}

/** The kind of a stack: its generic keyword wins, then the names. Sans when nothing says more. */
function classOf(stack: readonly string[]): FontClass {
  const lower = stack.map((n) => n.toLowerCase());
  if (lower.includes('monospace') || stack.some((n) => MONO_WORD.test(n))) return 'mono';
  if (lower.includes('sans-serif') || lower.includes('system-ui')) return 'sans';
  if (lower.includes('serif') || stack.some((n) => SERIF_WORD.test(n))) return 'serif';
  return 'sans';
}

/** Chooses a bundled family for a stack. A font file of the page is never read or copied. */
export function chooseFont(stack: readonly string[], from: string): FontChoice | undefined {
  const named = stack[0];
  if (named === undefined || named === '') return undefined;
  const exact = stack
    .map((n) => FONT_MANIFEST.find((f) => f.family.toLowerCase() === n.toLowerCase()))
    .find((f) => f !== undefined);
  const cls = classOf(stack);
  if (exact !== undefined) return { family: exact.family, cls, match: 'exact', named, from };
  return { family: BY_CLASS[cls], cls, match: 'class', named, from };
}

const FONT_PROPS = ['font-family', 'font'] as const;

const SIZE_PREFIX = /^(?:[\w-]+\s+)*\d+(?:\.\d+)?(?:px|rem|em|pt)(?:\/\S+)?\s+/;
const KEYWORDS = new Set(['inherit', 'initial', 'unset', 'revert']);

function stackOf(found: Picked<string> | undefined): { stack: string[]; from: string } | undefined {
  if (found === undefined) return undefined;
  // The `font` shorthand ends with the family list, after the size.
  const stack = familyStack(found.value.replace(SIZE_PREFIX, ''));
  return KEYWORDS.has((stack[0] ?? '').toLowerCase()) ? undefined : { stack, from: found.from };
}

/** Reads the three roles from the page's own rules. A missing role is left out. */
export function readFonts(sheet: Sheet): Partial<Record<FontRole, FontChoice>> {
  const family = (test: Parameters<typeof pickLast>[1]): ReturnType<typeof stackOf> =>
    stackOf(pickLast(sheet, test, FONT_PROPS));
  const body = family(STAGE) ?? family(ROOT);
  const heading = family(hasToken('h1', 'h2', '.title', '.heading', '.h1'));
  const mono = family(hasToken('code', 'pre', 'kbd', 'samp', '.mono'));
  const out: Partial<Record<FontRole, FontChoice>> = {};
  const roles: [FontRole, ReturnType<typeof stackOf>][] = [
    ['body', body],
    ['heading', heading],
    ['mono', mono],
  ];
  for (const [role, found] of roles) {
    const choice = found === undefined ? undefined : chooseFont(found.stack, found.from);
    if (choice !== undefined) out[role] = choice;
  }
  return out;
}
