// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { accent, gradient, layout, paint } from './render';
import type { Cell, CellState, Rgb } from './render';
import type { BannerPlan } from './types';

const B = CLI_DEFAULTS.banner;
const WHITE: Rgb = [255, 255, 255];
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const mix = (a: Rgb, b: Rgb, t: number): Rgb =>
  a.map((v, i) => Math.round(v + ((b[i] ?? v) - v) * t)) as unknown as Rgb;

export interface Frame {
  /** Milliseconds since the start. */
  readonly t: number;
  readonly lines: readonly string[];
}

/**
 * The reveal: the mark builds from the foot up, the wordmark sweeps in with a white highlight that
 * settles into the gradient, the tagline types in. The last frame is the finished banner. A compact
 * banner has no animation and returns just that frame.
 */
export function bannerFrames(plan: BannerPlan, version: string): Frame[] {
  const L = layout(plan.compact, version);
  const final: Frame = { t: B.totalMs, lines: paint(L, plan) };
  if (plan.compact || plan.profile === 'mono') return [final];
  const glow = accent(plan.ground);
  const frames: Frame[] = [];
  for (let t = 0; t < B.totalMs; t += B.stepMs) {
    const edge = ((t - B.nameStartMs) / B.nameSweepMs) * (L.nameWidth + B.nameOvershootCols) - 2;
    const typed = Math.floor(clamp01((t - B.taglineStartMs) / B.taglineTypeMs) * L.tagLength);
    const state = (cell: Cell, r: number): CellState => {
      if (cell.role === 'mark') {
        const start = (L.markHeight - 1 - r) * B.markRowMs;
        if (t < start) return { show: false };
        return { show: true, rgb: t < start + B.markRowMs ? glow : undefined };
      }
      if (cell.role === 'name') {
        if (cell.x > edge) return { show: false };
        const band = clamp01(1 - (edge - cell.x) / B.nameBandCols);
        const base = gradient(plan.ground, cell.x / L.nameWidth);
        return { show: true, rgb: mix(base, WHITE, band * B.highlight) };
      }
      return { show: cell.role !== 'tag' || cell.x < typed };
    };
    frames.push({ t, lines: paint(L, plan, state) });
  }
  return [...frames, final];
}
