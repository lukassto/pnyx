import type { Theme } from '@pnyx/core';
import { checkContrast } from '@pnyx/render';

export interface ContrastWarning {
  pair: string;
  ratio: number;
  min: number;
  text: string;
}

/** WCAG pairs of the theme that fall short, worded for the editor. Warnings never block an export. */
export function contrastWarnings(colors: Theme['colors']): ContrastWarning[] {
  return checkContrast(colors)
    .filter((r) => !r.passes)
    .map((r) => ({
      pair: r.pair,
      ratio: r.ratio,
      min: r.min,
      text: `${r.pair}: ${r.ratio.toFixed(2)}:1, needs ${r.min}:1`,
    }));
}
