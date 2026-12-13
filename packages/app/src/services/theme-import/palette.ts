// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { BUILTIN_THEMES, checkContrast, contrastRatio, parseColor } from '@pnyx/render';
import type { Rgba } from './css-values';
import { hexOf } from './gradient-svg';
import { IMPORT_LIMITS as L } from './limits';
import { hueSat } from './look-colors';
import type { ColorHit, ColorToken, Hits } from './look-colors';
import type { NoteKey } from '../../messages/theme-import';
import type { Reporter } from './report';

type Colors = Theme['colors'];

const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };
const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };

const mix = (from: Rgba, to: Rgba, t: number): Rgba => ({
  r: from.r + (to.r - from.r) * t,
  g: from.g + (to.g - from.g) * t,
  b: from.b + (to.b - from.b) * t,
  a: from.a,
});

/** A colour as the theme schema writes it: hex when opaque, else a space-separated rgb with alpha. */
function colorText(c: Rgba): string {
  if (c.a >= 0.995) return hexOf(c);
  const ch = [c.r, c.g, c.b].map((v) => Math.round(Math.min(255, Math.max(0, v)))).join(' ');
  return `rgb(${ch} / ${Number(c.a.toFixed(2))})`;
}

/** The inputs of the palette: what the page said, by variable name, by rule and by background. */
export interface PaletteInput {
  readonly vars: Hits;
  readonly rules: Hits;
  readonly background: ColorHit | undefined;
  /** Set when the background colour is the first stop of a gradient. */
  readonly backgroundIsGradient: boolean;
  readonly salient: readonly ColorHit[];
  /** The colour of `strong` or `em`, used for the accent only when nothing else names one. */
  readonly weakAccent?: ColorHit | undefined;
}

export interface Palette {
  readonly colors: Colors;
  readonly mode: 'light' | 'dark';
  readonly fallbackTheme: string;
}

const parsed = (value: string): Rgba => parseColor(value) ?? BLACK;

type Source = 'vars' | 'rules' | 'derived' | 'kept' | 'salient' | 'background' | 'gradient';

/** The accent when the page names none: its most telling saturated colour, else the colour of `strong`. */
function accentFallback(
  salient: readonly ColorHit[],
  weak: ColorHit | undefined,
  bg: Rgba,
): [Rgba, Source] | [Rgba, Source, ColorHit] | undefined {
  if (salient[0]) return [salient[0].color, 'salient'];
  return weak !== undefined && contrastRatio(weak.color, bg) >= L.minAccentContrast
    ? [weak.color, 'rules', weak]
    : undefined;
}

/** Picks the colours of the page, derives what is missing and repairs the contrast pairs. */
export function buildPalette(input: PaletteInput, report: Reporter): Palette {
  const bgHit = input.vars.bg ?? input.background;
  const probe = bgHit?.color ?? parsed(BUILTIN_THEMES['clean-light'].colors.bg);
  const dark = contrastRatio(probe, WHITE) > contrastRatio(probe, BLACK);
  const mode = bgHit === undefined ? 'light' : dark ? 'dark' : 'light';
  const fallbackTheme = mode === 'dark' ? 'cyan-mint' : 'clean-light';
  const base = BUILTIN_THEMES[fallbackTheme].colors;
  const out = {} as Record<ColorToken, Rgba>;
  const note = (token: ColorToken, source: Source, hit?: ColorHit): void => {
    const value = colorText(out[token]);
    const keys: Record<Source, [NoteKey, Record<string, string>]> = {
      vars: ['colorVar', { from: hit?.from ?? '', value }],
      rules: ['colorRule', { from: hit?.from ?? '', value }],
      background: ['colorBackground', { from: hit?.from ?? '', value }],
      gradient: ['colorGradient', { value }],
      salient: ['colorSalient', { value }],
      derived: ['colorDerived', { value }],
      kept: ['colorKept', { theme: fallbackTheme, value }],
    };
    const [key, params] = keys[source];
    const status =
      source === 'vars' || source === 'rules' || source === 'background' ? 'taken' : 'approximated';
    report.add(status, `colors.${token}`, key, params);
  };
  const choose = (
    token: ColorToken,
    derive: () => [Rgba, Source] | [Rgba, Source, ColorHit],
  ): void => {
    const found = input.vars[token] ?? input.rules[token];
    // An alternative that is the accent again says nothing, so it is derived instead.
    const repeats =
      token === 'accentAlt' &&
      found !== undefined &&
      colorText(found.color) === colorText(out.accent);
    const hit = token === 'bg' ? bgHit : repeats ? undefined : found;
    if (hit !== undefined) {
      out[token] = hit.color;
      const source: Source =
        token === 'bg'
          ? input.vars.bg
            ? 'vars'
            : input.backgroundIsGradient
              ? 'gradient'
              : 'background'
          : input.vars[token]
            ? 'vars'
            : 'rules';
      note(token, source, hit);
    } else {
      const [color, source, via] = derive();
      out[token] = color;
      note(token, source, via);
    }
  };
  const kept = (token: ColorToken): [Rgba, Source] => [parsed(base[token]), 'kept'];
  choose('bg', () => kept('bg'));
  choose('ink', () => kept('ink'));
  const [bg, ink] = [out.bg, out.ink];
  const between = (to: Rgba, t: number): [Rgba, Source] => [mix(bg, to, t), 'derived'];
  choose('bgAlt', () => between(ink, 0.05));
  choose('surface', () => between(ink, 0.08));
  choose('muted', () => [mix(ink, bg, 0.35), 'derived']);
  choose('dim', () => [mix(ink, bg, 0.55), 'derived']);
  choose('line', () => between(ink, 0.15));
  // A saturated colour that hardly shows on the background cannot be an accent.
  const salient = input.salient.filter((s) => contrastRatio(s.color, bg) >= L.minAccentContrast);
  choose('accent', () => accentFallback(salient, input.weakAccent, bg) ?? kept('accent'));
  const accent = out.accent;
  const hue = (c: Rgba): number => hueSat(c).h;
  const apart = salient.find((s) => Math.abs(hue(s.color) - hue(accent)) > L.minHueGap);
  choose('accentAlt', () =>
    apart ? [apart.color, 'salient'] : [mix(accent, ink, 0.25), 'derived'],
  );
  choose('good', () => kept('good'));
  choose('bad', () => kept('bad'));
  return { colors: repair(out, report), mode, fallbackTheme };
}

const FLAT: readonly ColorToken[] = [
  'bg',
  'ink',
  'muted',
  'dim',
  'accent',
  'accentAlt',
  'good',
  'bad',
];

/** Flattens transparent text colours over the background, then moves failing ones towards the ink. */
function repair(raw: Record<ColorToken, Rgba>, report: Reporter): Colors {
  const now = { ...raw };
  const bg = { ...now.bg, a: 1 };
  for (const token of FLAT)
    if (now[token].a < 1) now[token] = mix(bg, { ...now[token], a: 1 }, now[token].a);
  const text = (): Colors =>
    Object.fromEntries(Object.entries(now).map(([k, v]) => [k, colorText(v)])) as Colors;
  const target = contrastRatio(bg, WHITE) > contrastRatio(bg, BLACK) ? WHITE : BLACK;
  const moved = new Map<ColorToken, string>();
  for (let round = 1; round <= L.contrastRounds; round++) {
    const failing = checkContrast(text())
      .filter((r) => !r.passes)
      .map((r) => r.pair.split(' ')[0] as ColorToken);
    if (failing.length === 0) break;
    for (const token of new Set(failing)) {
      if (!moved.has(token)) moved.set(token, colorText(now[token]));
      now[token] = mix(now[token], token === 'ink' ? target : now.ink, L.contrastStep * round);
    }
  }
  for (const [token, before] of moved)
    report.add('approximated', `colors.${token}`, 'colorContrast', {
      before,
      value: colorText(now[token]),
    });
  return text();
}
