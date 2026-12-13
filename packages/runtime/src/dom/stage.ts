// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { canvasOf, chromeScale, fillCanvas, fitStage } from '../logic/stage';
import type { FillRange } from '../logic/stage';
import type { Env } from './env';
import { setVar } from './h';

/** The stage size, and for a `fill` stage the range it follows the window in. */
export interface StageSpec {
  readonly w: number;
  readonly h: number;
  readonly fill?: FillRange | undefined;
}

/** Where a `fill` stage writes its live canvas size, and who hears about a new one. */
export interface FillTarget {
  /** The stage element: its `--pnx-w` and `--pnx-h` size the slides and the print pages. */
  readonly stage: HTMLElement;
  onCanvas?(w: number, h: number): void;
}

/**
 * Scale `stage` to fit `viewport`, centred with letterbox. A `fill` stage takes the canvas of the
 * window's shape, see `fillCanvas`, when a target is given, and the canvas of its export window
 * otherwise, as the speaker preview does. The scale is
 * exposed as CSS variables so the stylesheet owns the transform.
 */
export function mountStage(
  env: Env,
  viewport: HTMLElement,
  aspect: StageSpec,
  target?: FillTarget,
): { refresh(): void; stop(): void } {
  let canvas = canvasOf(aspect);
  const live = aspect.fill !== undefined && target !== undefined;
  const size = (w: number, h: number): void => {
    for (const el of live ? [viewport, target.stage] : [viewport]) {
      setVar(el, '--pnx-w', w);
      setVar(el, '--pnx-h', h);
    }
  };
  const refresh = (): void => {
    const rect = viewport.getBoundingClientRect();
    const vw = rect.width || env.win.innerWidth;
    const vh = rect.height || env.win.innerHeight;
    if (live && aspect.fill) {
      // The window, not the viewport: print mode stacks the slides, so the viewport grows tall.
      const next = fillCanvas(env.win.innerWidth || vw, env.win.innerHeight || vh, aspect.fill);
      if (next.w !== canvas.w || next.h !== canvas.h) {
        canvas = next;
        size(next.w, next.h);
        target.onCanvas?.(next.w, next.h);
      }
    }
    const fit = fitStage(vw, vh, canvas.w, canvas.h, live);
    setVar(viewport, '--pnx-scale', fit.scale);
    // The chrome sits outside the stage, so it follows the window instead of the canvas.
    setVar(env.doc.documentElement, '--pnx-ui', chromeScale(env.win.innerHeight || vh));
    setVar(viewport, '--pnx-x', `${fit.x}px`);
    setVar(viewport, '--pnx-y', `${fit.y}px`);
  };
  size(canvas.w, canvas.h);
  refresh();
  const RO = (env.win as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
  if (typeof RO === 'function') {
    const ro = new RO(refresh);
    ro.observe(viewport);
    return { refresh, stop: () => ro.disconnect() };
  }
  env.win.addEventListener('resize', refresh);
  return { refresh, stop: () => env.win.removeEventListener('resize', refresh) };
}
