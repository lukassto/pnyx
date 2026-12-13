// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { validateTheme } from '@pnyx/core';
import type { Theme } from '@pnyx/core';
import type { ResolvedFont, ResolvedTheme } from '../types';
import { parseColor, toOklch } from './color';
import { codePaletteCss } from './code-palette';
import { onAccent } from './contrast';

type Colors = Theme['colors'];

/** How theme CSS is compiled. */
export interface CompileOptions {
  /** `inline` writes fonts as data URIs, `files` links `<file>.woff2` next to the CSS file. */
  fonts?: 'inline' | 'files';
}

const COLOR_VARS: Readonly<Record<keyof Colors, string>> = {
  bg: '--pnx-bg',
  bgAlt: '--pnx-bg-alt',
  surface: '--pnx-surface',
  ink: '--pnx-ink',
  muted: '--pnx-muted',
  dim: '--pnx-dim',
  accent: '--pnx-accent',
  accentAlt: '--pnx-accent-alt',
  good: '--pnx-good',
  bad: '--pnx-bad',
  line: '--pnx-line',
};

function colorDeclarations(colors: Partial<Record<keyof Colors, string | undefined>>): string {
  const out: string[] = [];
  for (const [key, name] of Object.entries(COLOR_VARS)) {
    const value = colors[key as keyof Colors];
    const parsed = value === undefined ? undefined : parseColor(value);
    if (parsed !== undefined) out.push(`${name}:${toOklch(parsed)}`);
  }
  return out.join(';');
}

/** The alternate scheme over the main colours: a partial `colorsAlt` keeps the other tokens. */
const altColors = (
  main: Colors,
  alt: Partial<Record<keyof Colors, string | undefined>>,
): Colors => ({
  ...main,
  ...Object.fromEntries(Object.entries(alt).filter(([, value]) => value !== undefined)),
});

const stack = (family: string, fallback: string, generic: string): string =>
  `'${family}','${fallback}',${generic}`;

function fontVars(theme: Theme): string {
  const { body, heading, mono } = theme.fonts;
  return [
    `--pnx-font-body:${stack(body.family, body.cyrillicFallback, body.fallback)}`,
    `--pnx-font-heading:${stack(heading.family, heading.cyrillicFallback, heading.fallback)}`,
    `--pnx-font-mono:${stack(mono.family, mono.cyrillicFallback, mono.fallback)}`,
  ].join(';');
}

/** One `@font-face` rule of a variable font, loaded from `url` (a data URI or a file path). */
export function fontFaceRule(font: ResolvedFont, url: string): string {
  const [low, high] = font.weights;
  return `@font-face{font-family:'${font.family}';src:url(${url}) format('woff2');font-weight:${low} ${high};font-style:normal;font-display:block}`;
}

function fontFace(font: ResolvedFont, mode: 'inline' | 'files'): string {
  return fontFaceRule(font, mode === 'inline' ? `data:font/woff2;base64,${font.data}` : font.file);
}

/** Custom properties (`--pnx-*`) and font faces of a theme. All values are validated again here. */
export function compileThemeCss(resolved: ResolvedTheme, options: CompileOptions = {}): string {
  const checked = validateTheme(resolved.theme);
  if (!checked.ok) throw new Error('compileThemeCss received a theme that fails validation.');
  const theme = checked.value;
  const spacing = theme.spacing ?? { gap: '24px', padding: '96px' };
  const root = [
    colorDeclarations(theme.colors),
    `--pnx-on-accent:${toOklch(parseColor(onAccent(theme.colors)) ?? { r: 0, g: 0, b: 0, a: 1 })}`,
    codePaletteCss(theme.colors),
    fontVars(theme),
    `--pnx-radius-card:${theme.radius.card}`,
    `--pnx-radius-image:${theme.radius.image ?? theme.radius.card}`,
    `--pnx-radius-button:${theme.radius.button ?? theme.radius.card}`,
    `--pnx-gap-base:${spacing.gap}`,
    `--pnx-pad:${spacing.padding}`,
    `--pnx-scale-title:${theme.scale.title}`,
    `--pnx-scale-body:${theme.scale.body}`,
    `--pnx-scale-notes:${theme.scale.notes ?? 1}`,
    `color-scheme:${theme.mode}`,
  ].join(';');
  const alt =
    theme.colorsAlt === undefined
      ? ''
      : `:root[data-scheme="alt"]{${colorDeclarations(theme.colorsAlt)};${codePaletteCss(altColors(theme.colors, theme.colorsAlt))};color-scheme:${theme.mode === 'dark' ? 'light' : 'dark'}}`;
  const faces = resolved.fonts.map((font) => fontFace(font, options.fonts ?? 'inline'));
  return [...faces, `:root{${root}}`, alt].filter((part) => part !== '').join('\n');
}
