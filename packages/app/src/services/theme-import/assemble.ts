// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { BUILTIN_THEMES, FONT_MANIFEST } from '@pnyx/render';
import { IMPORT_LIMITS as L } from './limits';
import { chooseFont } from './look-fonts';
import type { FontChoice, FontRole } from './look-fonts';
import type { MotionFacts } from './look-motion';
import { clampRadius, toPx } from './look-shape';
import type { Shape } from './look-shape';
import type { Reporter } from './report';

type Fonts = Pick<Theme, 'fonts' | 'fontFiles'>;

const GENERIC = { sans: 'sans-serif', serif: 'serif', mono: 'monospace' } as const;
const KEPT_STACK: Readonly<Record<FontRole, readonly string[]>> = {
  body: ['Inter', 'sans-serif'],
  heading: [],
  mono: ['JetBrains Mono', 'monospace'],
};

/** The three font roles and the files of the bundled families they use. Nothing is fetched. */
export function assembleFonts(
  found: Partial<Record<FontRole, FontChoice>>,
  report: Reporter,
): Fonts {
  const roles = {} as Record<FontRole, FontChoice>;
  for (const role of ['body', 'mono', 'heading'] as const) {
    const own = found[role] ?? (role === 'heading' ? roles.body : undefined);
    const kept = KEPT_STACK[role];
    const choice = own ?? chooseFont(kept, '');
    if (choice === undefined) continue;
    roles[role] = choice;
    const field = `fonts.${role}`;
    if (found[role] === undefined)
      report.add('approximated', field, role === 'heading' ? 'fontBody' : 'fontKept', {
        family: choice.family,
      });
    else if (choice.match === 'exact')
      report.add('taken', field, 'fontExact', { named: choice.named });
    else
      report.add('approximated', field, 'fontClass', {
        named: choice.named,
        kind: choice.cls,
        family: choice.family,
      });
  }
  const meta = (family: string) => FONT_MANIFEST.find((f) => f.family === family);
  const cyrillic = (family: string): string =>
    meta(family)?.cyrillic === true ? family : 'Manrope';
  const asRole = (c: FontChoice) => ({
    family: c.family,
    fallback: GENERIC[c.cls],
    cyrillicFallback: cyrillic(c.family),
  });
  const families = [...new Set(Object.values(roles).map((c) => c.family))].slice(0, 8);
  return {
    fonts: { body: asRole(roles.body), heading: asRole(roles.heading), mono: asRole(roles.mono) },
    fontFiles: families.flatMap((family) => {
      const m = meta(family);
      return m === undefined
        ? []
        : [
            {
              family,
              src: `fonts/${m.file}`,
              subsets: m.cyrillic ? (['latin', 'cyrillic'] as const) : (['latin'] as const),
            },
          ];
    }),
  };
}

const px = (n: number): string => (Math.round(n) === 0 ? '0' : `${Math.round(n)}px`);
const fallbackOf = (name: string) => BUILTIN_THEMES[name as keyof typeof BUILTIN_THEMES];

/** Radius of cards, pictures and buttons, clamped, with the card radius always set. */
export function assembleRadius(shape: Shape, theme: string, report: Reporter): Theme['radius'] {
  const out: { card: string; image?: string; button?: string } = { card: '' };
  for (const key of ['card', 'image', 'button'] as const) {
    const found = shape[key];
    if (found === undefined) continue;
    const value = clampRadius(found.value);
    out[key] = px(value);
    const clamped = value !== found.value;
    report.add(
      clamped ? 'approximated' : 'taken',
      `radius.${key}`,
      clamped ? 'radiusClamped' : 'radius',
      {
        px: Math.round(found.value),
        from: found.from,
        max: L.maxRadiusPx,
      },
    );
  }
  if (out.card === '') {
    out.card = fallbackOf(theme).radius.card;
    report.add('approximated', 'radius.card', 'radiusKept', { value: out.card, theme });
  }
  return out;
}

/** Gap and padding, clamped to the range the layouts are made for. */
export function assembleSpacing(shape: Shape, theme: string, report: Reporter): Theme['spacing'] {
  if (shape.gap === undefined && shape.padding === undefined) return undefined;
  const base = fallbackOf(theme).spacing;
  const pair = (key: 'gap' | 'padding', range: { min: number; max: number }): string => {
    const found = shape[key];
    if (found === undefined) {
      const value = base?.[key] ?? px(range.min);
      report.add('approximated', `spacing.${key}`, 'spacingKept', {
        value: toPx(value) ?? 0,
        theme,
      });
      return value;
    }
    const value = Math.min(range.max, Math.max(range.min, found.value));
    report.add(value === found.value ? 'taken' : 'approximated', `spacing.${key}`, 'spacing', {
      value: Math.round(value),
      from: found.from,
    });
    return px(value);
  };
  return { gap: pair('gap', L.gapPx), padding: pair('padding', L.paddingPx) };
}

/** The motion defaults a page's animations stand for. */
export function assembleMotion(facts: MotionFacts | undefined, report: Reporter): Theme['motion'] {
  if (facts === undefined) return undefined;
  report.add('approximated', 'motion', facts.duration === undefined ? 'motionKept' : 'motion', {
    enter: facts.enter,
    duration: facts.duration ?? 0,
  });
  report.add('unmapped', 'motion', 'motionKeyframes');
  return {
    enter: facts.enter,
    ...(facts.duration === undefined ? {} : { duration: facts.duration }),
  };
}
