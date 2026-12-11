// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import { fillCanvas } from '@pnyx/runtime';
import type { FillRange } from '@pnyx/runtime';
import { RENDER_DEFAULTS } from '../config/defaults';

/** An aspect name of the theme schema. */
export type AspectName = keyof typeof RENDER_DEFAULTS.stage.heights | 'fill';

/** A stage density of the fill stage. */
export type StageDensity = (typeof DEFAULTS.theme.stageDensities)[number];

/**
 * The stage of a render. A fixed frame is `w` x `h` design units. For a `fill` stage `w` and `h`
 * are the window size that exports, print and the speaker preview use, `fill` holds the smallest
 * canvas and the range of shapes the live stage follows the window in, and `side` the side
 * margin as a share of the stage width.
 */
export interface Stage {
  readonly w: number;
  readonly h: number;
  readonly fill?: FillRange;
  readonly side?: number;
  readonly density?: StageDensity;
}

/** What chooses the size of a `fill` stage. */
export interface StageChoice {
  /** The window size exports render at. Default `export` of the config. */
  readonly size?: { readonly w: number; readonly h: number } | undefined;
  readonly typeScale?: number | undefined;
  readonly density?: StageDensity | undefined;
}

/** Four decimals keep the ratio exact enough for a canvas of a few thousand units and the JSON short. */
const ratio = ([w, h]: readonly [number, number]): number => Math.round((w / h) * 1e4) / 1e4;

/** typeScale inside its bounds. */
const bounded = (n: number): number =>
  Math.min(DEFAULTS.theme.typeScale.max, Math.max(DEFAULTS.theme.typeScale.min, n));

/**
 * The stage for an aspect name. A `fill` stage divides its smallest canvas by typeScale, so a
 * higher typeScale makes text and layouts larger on the same window. `typeScale` wins over the
 * scale of `density`. A fixed frame ignores the choice.
 */
export function stageFor(aspect: AspectName, choice: StageChoice = {}): Stage {
  const S = RENDER_DEFAULTS.stage;
  if (aspect !== 'fill') return { w: S.width, h: S.heights[aspect] };
  const F = S.fill;
  const density = choice.density ?? 'comfortable';
  const preset = F.density[density];
  const scale = bounded(choice.typeScale ?? preset.scale);
  const window = choice.size ?? { w: F.export[0], h: F.export[1] };
  return {
    w: window.w,
    h: window.h,
    fill: {
      w: Math.round(F.canvas[0] / scale),
      h: Math.round(F.canvas[1] / scale),
      min: ratio(F.narrowest),
      max: ratio(F.widest),
    },
    side: preset.side,
    density,
  };
}

/** The canvas of a stage: a fixed frame itself, a `fill` stage the canvas of its export window. */
export const canvasOf = (stage: Stage): { w: number; h: number } =>
  stage.fill === undefined ? { w: stage.w, h: stage.h } : fillCanvas(stage.w, stage.h, stage.fill);

/** The design canvas that layouts see at build time: the smallest canvas of a `fill` stage. */
export const layoutStage = (stage: Stage): { w: number; h: number } =>
  stage.fill === undefined ? { w: stage.w, h: stage.h } : { w: stage.fill.w, h: stage.fill.h };
