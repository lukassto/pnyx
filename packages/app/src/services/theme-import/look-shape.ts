// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { IMPORT_LIMITS as L } from './limits';
import { words } from './css-values';
import { hasName, hasToken, pick } from './sheet';
import type { Picked, Sheet } from './sheet';
import { STAGE, ROOT } from './look-colors';

/** A length in px, from `px`, `rem` or `em`. Percent, `calc()` and other units give undefined. */
export function toPx(value: string): number | undefined {
  const m = /^(-?\d*\.?\d+)(px|rem|em)?$/i.exec(value.trim());
  if (m?.[1] === undefined) return undefined;
  const n = Number.parseFloat(m[1]);
  return (m[2] ?? 'px').toLowerCase() === 'px' ? n : n * 16;
}

/** The most frequent number of a list. Ties go to the one seen first. */
export function mostCommon(values: readonly number[]): number | undefined {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** What the page says about corners and spacing, in px. */
export interface Shape {
  readonly card?: Picked<number>;
  readonly image?: Picked<number>;
  readonly button?: Picked<number>;
  readonly gap?: Picked<number>;
  readonly padding?: Picked<number>;
}

/** The most frequent value of a list of readings, with the selector of its first appearance. */
function commonOf(found: readonly Picked<number>[]): Picked<number> | undefined {
  const common = mostCommon(found.map((f) => f.value));
  return found.find((f) => f.value === common);
}

function radiusOf(sheet: Sheet, test: Parameters<typeof pick>[1]): Picked<number> | undefined {
  return commonOf(
    pick(sheet, test, ['border-radius']).flatMap((p) => {
      const first = words(p.value)[0];
      // A percent radius is a circle or an ellipse, which a rounded corner does not describe.
      const px = first === undefined || first.endsWith('%') ? undefined : toPx(first);
      return px === undefined ? [] : [{ value: px, from: p.from }];
    }),
  );
}

function spaceOf(
  sheet: Sheet,
  test: Parameters<typeof pick>[1],
  props: string[],
  pickWord: (list: string[]) => string | undefined,
): Picked<number> | undefined {
  return commonOf(
    pick(sheet, test, props).flatMap((p) => {
      const px = toPx(pickWord(words(p.value)) ?? '');
      return px === undefined ? [] : [{ value: px, from: p.from }];
    }),
  );
}

const anything = (): boolean => true;

/** Corner radii of cards, pictures and buttons, the usual gap and the padding of the stage. */
export function readShape(sheet: Sheet): Shape {
  const parts = {
    card: radiusOf(sheet, hasName(/card|panel|tile|box|surface/)),
    image: radiusOf(sheet, hasToken('img', 'figure', '.img', '.image', '.photo')),
    button: radiusOf(sheet, hasToken('button', '.btn', '.button', '.pill', '.chip', '.tag')),
    gap: spaceOf(sheet, anything, ['gap', 'grid-gap', 'column-gap'], (w) => w[0]),
    // The horizontal padding of the stage: the second value of two, else the only one.
    padding:
      spaceOf(sheet, STAGE, ['padding'], (w) => w[1] ?? w[0]) ??
      spaceOf(sheet, ROOT, ['padding'], (w) => w[1] ?? w[0]),
  };
  return Object.fromEntries(Object.entries(parts).filter(([, v]) => v !== undefined));
}

/** Clamps a radius to what a card may have. */
export const clampRadius = (px: number): number => Math.min(L.maxRadiusPx, Math.max(0, px));
