// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fitStage } from '../logic/stage';
import type { Env } from './env';
import { setVar } from './h';

/**
 * Scale `stage` (a fixed w x h box) to fit `viewport`, centred with letterbox.
 * The scale is exposed as CSS variables so the stylesheet owns the transform.
 */
export function mountStage(
  env: Env,
  viewport: HTMLElement,
  aspect: { w: number; h: number },
): { refresh(): void; stop(): void } {
  const refresh = (): void => {
    const rect = viewport.getBoundingClientRect();
    const fit = fitStage(
      rect.width || env.win.innerWidth,
      rect.height || env.win.innerHeight,
      aspect.w,
      aspect.h,
    );
    setVar(viewport, '--pnx-scale', fit.scale);
    setVar(viewport, '--pnx-x', `${fit.x}px`);
    setVar(viewport, '--pnx-y', `${fit.y}px`);
  };
  setVar(viewport, '--pnx-w', aspect.w);
  setVar(viewport, '--pnx-h', aspect.h);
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
