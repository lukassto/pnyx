// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { THRESHOLDS } from '../config/thresholds';

/** An opaque colour as red, green and blue from 0 to 255. */
export type Rgb = readonly [number, number, number];

/** A colour with alpha from 0 to 1. */
export interface Rgba {
  readonly rgb: Rgb;
  readonly a: number;
}

const NUMBER = /-?\d*\.?\d+/g;

/** Parses the `rgb()` and `rgba()` strings that getComputedStyle returns. Anything else is undefined. */
export function parseRgba(text: string): Rgba | undefined {
  if (!/^rgba?\(/.test(text)) return undefined;
  const parts = (text.match(NUMBER) ?? []).map(Number);
  const [r, g, b, a] = parts;
  if (r === undefined || g === undefined || b === undefined) return undefined;
  return { rgb: [r, g, b], a: a ?? 1 };
}

const linear = (channel: number): number => {
  const s = channel / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** WCAG relative luminance. */
export function luminance([r, g, b]: Rgb): number {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** WCAG contrast ratio of two opaque colours, from 1 to 21, symmetric. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Source-over blend of a translucent colour onto an opaque one. */
export function blend(top: Rgba, below: Rgb): Rgb {
  const mix = (i: 0 | 1 | 2): number => top.rgb[i] * top.a + below[i] * (1 - top.a);
  return [mix(0), mix(1), mix(2)];
}

/**
 * The lowest contrast of a text colour over every sampled background pixel, so a gradient is
 * judged at its worst point. Opacity of the element scales the alpha of the text colour.
 */
export function worstContrast(text: Rgba, opacity: number, samples: readonly Rgb[]): number {
  const effective: Rgba = { rgb: text.rgb, a: text.a * opacity };
  let worst = Number.POSITIVE_INFINITY;
  for (const sample of samples) {
    worst = Math.min(worst, contrastRatio(blend(effective, sample), sample));
  }
  return worst;
}

/** WCAG large text: 24 px, or 18.66 px when bold. */
export function isLargeText(fontSize: number, weight: number): boolean {
  const c = THRESHOLDS.contrast;
  return fontSize >= c.largePx || (weight >= c.boldWeight && fontSize >= c.largeBoldPx);
}

export const requiredContrast = (fontSize: number, weight: number): number =>
  isLargeText(fontSize, weight) ? THRESHOLDS.contrast.large : THRESHOLDS.contrast.normal;
