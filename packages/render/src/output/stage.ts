// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fillCanvas } from '@pnyx/runtime';
import type { FillRange } from '@pnyx/runtime';
import { RENDER_DEFAULTS } from '../config/defaults';

/** An aspect name of the theme schema. */
export type AspectName = keyof typeof RENDER_DEFAULTS.stage.heights | 'fill';

/**
 * The stage of a render. `w` and `h` are the size of a fixed stage. For a `fill` stage they are
 * the canvas of the export size, the size of print, PDF, PNG and the speaker preview, and `fill`
 * holds the range the live stage follows the window in.
 */
export interface Stage {
  readonly w: number;
  readonly h: number;
  readonly fill?: FillRange;
}

/** Four decimals keep the ratio exact enough for a canvas of a few thousand px and the JSON short. */
const ratio = ([w, h]: readonly [number, number]): number => Math.round((w / h) * 1e4) / 1e4;

/** The `fill` range from the config. */
export function fillRange(): FillRange {
  const F = RENDER_DEFAULTS.stage.fill;
  return { w: F.base[0], h: F.base[1], min: ratio(F.narrowest), max: ratio(F.widest) };
}

/**
 * The stage for an aspect name. `size` is the window size a `fill` deck exports at; the stage is
 * the canvas of that window, so an export shows what a window of that shape shows. A fixed stage
 * ignores it.
 */
export function stageFor(aspect: AspectName, size?: { w: number; h: number }): Stage {
  const S = RENDER_DEFAULTS.stage;
  if (aspect !== 'fill') return { w: S.width, h: S.heights[aspect] };
  const range = fillRange();
  const window = size ?? { w: S.fill.export[0], h: S.fill.export[1] };
  return { ...fillCanvas(window.w, window.h, range), fill: range };
}

/** The design canvas that layouts see at build time: the smallest canvas of a `fill` stage. */
export const layoutStage = (stage: Stage): { w: number; h: number } =>
  stage.fill === undefined ? { w: stage.w, h: stage.h } : { w: stage.fill.w, h: stage.fill.h };
