// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { bannerLines, gradient, markWidth, mix, textParts } from './render';
import type { BannerContent, Rgb } from './render';
import type { BannerPlan } from './types';

const B = CLI_DEFAULTS.banner;
const WHITE: Rgb = [255, 255, 255];
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export interface Frame {
  /** Milliseconds since the start. */
  readonly t: number;
  readonly lines: readonly string[];
}

/** Where each part of the reveal starts and ends, as a share of its time. */
const PHASES = { mark: [0, 0.55], name: [0.25, 0.7], rest: [0.5, 1] } as const;
const share = (k: number, [a, b]: readonly [number, number]): number => clamp01((k - a) / (b - a));

/**
 * The reveal: the mark sweeps in from the left behind a white highlight that settles into the
 * gradient, then the name and the two dim rows type in. The last frame is the finished banner.
 */
export function bannerFrames(plan: BannerPlan, content: BannerContent): Frame[] {
  const final: Frame = { t: B.revealMs, lines: bannerLines(plan, content) };
  if (!plan.animate) return [final];
  const width = markWidth();
  const lengths = textParts(content, plan.columns).map((p) => Array.from(p).length);
  const frames: Frame[] = [];
  for (let t = 0; t < B.revealMs; t += B.stepMs) {
    const k = t / B.revealMs;
    const edge = share(k, PHASES.mark) * (width + B.bandCols);
    const glow = (x: number): Rgb | undefined => {
      const band = clamp01(1 - (edge - x) / B.bandCols);
      return band <= 0
        ? undefined
        : mix(gradient(plan.ground, x / width), WHITE, band * B.highlight);
    };
    const typed = (i: number, phase: readonly [number, number]): number =>
      Math.floor(share(k, phase) * (lengths[i] ?? 0));
    const reveal = {
      markCols: Math.floor(edge),
      textChars: [typed(0, PHASES.name), typed(1, PHASES.rest), typed(2, PHASES.rest)],
    };
    frames.push({ t, lines: bannerLines(plan, content, reveal, glow) });
  }
  return [...frames, final];
}
