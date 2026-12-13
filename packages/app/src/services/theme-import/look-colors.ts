// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { splitTop } from './css-parse';
import { colorsIn, firstColor, plainPart, resolveVars } from './css-values';
import type { Rgba } from './css-values';
import { parseGradients } from './gradient';
import type { Gradient } from './gradient';
import { hasName, hasToken, pick, pickLast } from './sheet';
import type { Picked, Sheet } from './sheet';

/** The colour tokens of a theme. */
export type ColorToken =
  | 'bg'
  | 'bgAlt'
  | 'surface'
  | 'ink'
  | 'muted'
  | 'dim'
  | 'accent'
  | 'accentAlt'
  | 'good'
  | 'bad'
  | 'line';

/** A colour read from the page and where it came from. */
export interface ColorHit {
  readonly color: Rgba;
  readonly from: string;
}

/** The `from` of a colour that was chosen by how much the page uses it, not by a selector. */
const SALIENT = 'salient';

export type Hits = Partial<Record<ColorToken, ColorHit>>;

/** Names of custom properties that stand for a token, without dashes and a `color` word. */
const ALIASES: Readonly<Record<ColorToken, readonly string[]>> = {
  bg: ['bg', 'background', 'page', 'canvas', 'base', 'bg-primary', 'bg-main', 'body-bg'],
  bgAlt: ['bg-alt', 'bg2', 'bg-2', 'bg-secondary', 'background-alt', 'bg-soft', 'elevated'],
  surface: ['surface', 'card', 'panel', 'box', 'tile', 'bg-card', 'card-bg'],
  ink: ['ink', 'text', 'fg', 'foreground', 'text-primary', 'on-bg', 'body'],
  muted: [
    'muted',
    'text-muted',
    'text-secondary',
    'subtle',
    'text-2',
    'fg-muted',
    'secondary-text',
    'mute',
  ],
  dim: ['dim', 'faint', 'text-dim', 'text-faint', 'tertiary', 'text-3', 'disabled'],
  accent: ['accent', 'a', 'primary', 'brand', 'highlight', 'accent-1', 'main'],
  accentAlt: ['accent-alt', 'b', 'accent-2', 'accent2', 'secondary', 'accent-secondary', 'brand-2'],
  good: ['good', 'success', 'positive', 'green', 'ok'],
  bad: ['bad', 'danger', 'error', 'negative', 'red'],
  line: ['line', 'border', 'divider', 'stroke', 'rule', 'hairline', 'outline'],
};

const normalise = (name: string): string =>
  name
    .slice(2)
    .toLowerCase()
    .replace(/^(?:color|clr|c)-/, '')
    .replace(/-(?:color|clr)$/, '');

/** Colours of custom properties whose name says what they are for. */
export function colorsByVariable(sheet: Sheet): Hits {
  const hits: Partial<Record<ColorToken, ColorHit>> = {};
  const byKey = new Map<string, string>();
  for (const name of sheet.vars.keys())
    if (!byKey.has(normalise(name))) byKey.set(normalise(name), name);
  for (const token of Object.keys(ALIASES) as ColorToken[])
    // The aliases are listed best first, so `--accent` wins over `--main`.
    for (const alias of ALIASES[token]) {
      const name = byKey.get(alias);
      const raw = name === undefined ? undefined : sheet.vars.get(name);
      const value = raw === undefined ? undefined : resolveVars(raw, sheet.vars);
      const color = value === undefined ? undefined : firstColor(plainPart(value));
      if (name !== undefined && color !== undefined) {
        hits[token] = { color, from: name };
        break;
      }
    }
  return hits;
}

/** What a background declaration holds: a plain colour, gradients and picture references. */
export interface Backgrounds {
  readonly solid?: Picked<Rgba>;
  readonly gradients: Picked<Gradient>[];
  readonly urls: Picked<string>[];
}

const BG_PROPS = ['background', 'background-color', 'background-image'] as const;
const URL_IN = /url\(\s*(["']?)(.*?)\1\s*\)/gi;

/** Reads the backgrounds of the rules a test selects. Later declarations replace earlier ones. */
export function backgroundsOf(sheet: Sheet, test: Parameters<typeof pick>[1]): Backgrounds {
  let solid: Picked<Rgba> | undefined;
  let gradients: Picked<Gradient>[] = [];
  let urls: Picked<string>[] = [];
  for (const { value, from } of pick(sheet, test, BG_PROPS)) {
    const color = splitTop(value, ',')
      .map((layer) => firstColor(plainPart(layer)))
      .find((c) => c !== undefined);
    if (color !== undefined) solid = { value: color, from };
    const found = parseGradients(value);
    if (found.length > 0) gradients = found.map((g) => ({ value: g, from }));
    const refs = [...value.matchAll(URL_IN)].map((m) => m[2] ?? '').filter((u) => u !== '');
    if (refs.length > 0) urls = refs.map((u) => ({ value: u, from }));
  }
  return { ...(solid === undefined ? {} : { solid }), gradients, urls };
}

export const STAGE = hasToken(
  '.slide',
  'section',
  '.slides',
  '.stage',
  '.deck',
  '.reveal',
  'main',
  '.page',
);
export const ROOT = hasToken(':root', 'html', 'body');
const CARD = hasName(/card|panel|tile|box|surface/);

const colorOf = (found: Picked<string> | undefined): ColorHit | undefined => {
  const color = found === undefined ? undefined : firstColor(plainPart(found.value));
  return color === undefined || found === undefined ? undefined : { color, from: found.from };
};

const ACCENT_PROPS = ['color', 'background', 'background-color'];
/** Elements that carry the accent, most telling first: the first group with a colour wins. */
const ACCENT_GROUPS = [['.accent', '.highlight'], ['a'], ['.btn', 'button']];
/** Inline emphasis says little about the brand colour, so it only counts when nothing else does. */
const WEAK_ACCENT = ['strong', 'em'];

function accentOf(sheet: Sheet): ColorHit | undefined {
  for (const group of ACCENT_GROUPS) {
    const hit = colorOf(pickLast(sheet, hasToken(...group), ACCENT_PROPS));
    if (hit !== undefined) return hit;
  }
  return undefined;
}

/** The colour of a bare `small` rule. One inside a legend or a badge is a label colour, not the muted text. */
const plainSmall = (sheet: Sheet): ColorHit | undefined =>
  colorOf(
    pick(sheet, hasToken('small'), ['color']).findLast(
      (p) => p.from.trim().toLowerCase() === 'small',
    ),
  );

/** The colour of `strong` or `em`, the last resort for an accent. */
export const weakAccentOf = (sheet: Sheet): ColorHit | undefined =>
  colorOf(pickLast(sheet, hasToken(...WEAK_ACCENT), ACCENT_PROPS));

/** Matches a class or id that has the word as a whole part of its name: `.bad` and `.is-bad`, not `.badge`. */
const named = (words: string): RegExp => new RegExp(`(?:^|[-_.#])(?:${words})(?:$|[-_])`);

/** Colours from the rules of typical elements: the stage, headings, cards, links and captions. */
export function colorsBySelector(sheet: Sheet): Hits {
  const stage = (props: string[]): ColorHit | undefined =>
    colorOf(pickLast(sheet, STAGE, props)) ?? colorOf(pickLast(sheet, ROOT, props));
  const card = pick(sheet, CARD, ['background', 'background-color']);
  const border = pick(sheet, CARD, ['border', 'border-color']);
  const entries: [ColorToken, ColorHit | undefined][] = [
    ['ink', stage(['color'])],
    [
      'muted',
      colorOf(
        pickLast(sheet, hasToken('.muted', '.sub', '.subtitle', '.caption', '.lead', '.meta'), [
          'color',
        ]),
      ) ?? plainSmall(sheet),
    ],
    ['accent', accentOf(sheet)],
    [
      'good',
      colorOf(
        pickLast(sheet, hasName(named('good|success|positive')), [
          'color',
          'background',
          'background-color',
        ]),
      ),
    ],
    [
      'bad',
      colorOf(
        pickLast(sheet, hasName(named('bad|error|danger|negative')), [
          'color',
          'background',
          'background-color',
        ]),
      ),
    ],
    ['surface', colorOf(card.at(-1))],
    ['line', colorOf(border.at(-1))],
  ];
  return Object.fromEntries(entries.filter(([, hit]) => hit !== undefined));
}

/** Hue in degrees and saturation from 0 to 1. */
export function hueSat({ r, g, b }: Rgba): { h: number; s: number } {
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = max - min;
  if (d === 0) return { h: 0, s: 0 };
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: d / max };
}

const COLOR_PROPS =
  /^(?:color|background(?:-color|-image)?|border(?:-color)?|fill|stroke|--[\w-]+)$/;

const LARGE_TEXT =
  /(?:^|[\s,>])(?:h[1-3]|[.#][\w-]*(?:title|hero|big|stat|num|value|kpi|headline)[\w-]*)/i;
const SMALL_PART =
  /(?:^|[\s,>])(?:strong|em|small|[.#][\w-]*(?:badge|legend|tag|chip|pill)[\w-]*)/i;
const AREA_PROPS = /^(?:background(?:-color)?|fill)$/;

/** How much a declaration says about the brand: large text and large areas count most, labels least. */
function weightOf(selector: string, prop: string): number {
  if (SMALL_PART.test(selector)) return 0.2;
  if (LARGE_TEXT.test(selector) && prop === 'color') return 3;
  return AREA_PROPS.test(prop) ? 2 : 1;
}

/** Saturated colours of the whole page, strongest first: the pool for `accent` and `accentAlt`. */
export function salientColors(sheet: Sheet): ColorHit[] {
  const tally = new Map<string, { color: Rgba; weight: number }>();
  for (const rule of sheet.rules)
    for (const decl of rule.decls) {
      if (!COLOR_PROPS.test(decl.prop)) continue;
      const value = resolveVars(decl.value, sheet.vars);
      if (value === undefined) continue;
      for (const color of colorsIn(value).colors) {
        const { s } = hueSat(color);
        if (s < 0.35 || color.a < 0.5) continue;
        const key = [color.r, color.g, color.b].map(Math.round).join(',');
        const seen = tally.get(key);
        tally.set(key, {
          color,
          weight: (seen?.weight ?? 0) + s * weightOf(rule.selector, decl.prop),
        });
      }
    }
  return [...tally.values()]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 6)
    .map(({ color }) => ({ color, from: SALIENT }));
}

/** Counts the colour values the import had to skip: a syntax it cannot read, or an open `var()`. */
export function skippedValues(sheet: Sheet): { unsupported: number; unresolved: number } {
  let unsupported = 0;
  let unresolved = 0;
  for (const rule of sheet.rules)
    for (const decl of rule.decls) {
      if (!COLOR_PROPS.test(decl.prop)) continue;
      const value = resolveVars(decl.value, sheet.vars);
      if (value === undefined) {
        if (!decl.prop.startsWith('--')) unresolved++;
      } else unsupported += colorsIn(value).unsupported;
    }
  return { unsupported, unresolved };
}
