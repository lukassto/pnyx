// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from '../dom/env';
import { setVar } from '../dom/h';

const SLIDER = '.pnx-sc-node[data-shape="slider"]';
const VAR = '--pnx-sc-v';

/** The divider position in percent for a pointer over the slider, kept inside 0 to 100. */
export function sliderValue(clientX: number, rect: { left: number; width: number }): number {
  if (!(rect.width > 0)) return 50;
  const pct = ((clientX - rect.left) / rect.width) * 100;
  if (Number.isNaN(pct)) return 0;
  return Math.round(Math.min(100, Math.max(0, pct)) * 10) / 10;
}

/**
 * Lets the presenter drag the divider of a scene slider on the deck page. The value is local:
 * the next step or slide change hands the divider back to the steps of the scene. The slider
 * carries `data-no-advance`, so the drag never moves the deck.
 */
export function bindSliders(env: Env, stage: HTMLElement): () => void {
  let active: HTMLElement | null = null;
  const move = (e: PointerEvent): void => {
    if (active === null) return;
    setVar(active, VAR, sliderValue(e.clientX, active.getBoundingClientRect()));
  };
  const down = (e: PointerEvent): void => {
    const target =
      e.target instanceof env.win.Element ? e.target.closest<HTMLElement>(SLIDER) : null;
    if (target === null) return;
    active = target;
    move(e);
  };
  const up = (): void => {
    active = null;
  };
  const reset = (): void => {
    stage.querySelectorAll<HTMLElement>(SLIDER).forEach((el) => el.style.removeProperty(VAR));
  };
  stage.addEventListener('pointerdown', down);
  env.win.addEventListener('pointermove', move);
  env.win.addEventListener('pointerup', up);
  stage.addEventListener('pnx:step', reset);
  stage.addEventListener('pnx:enter', reset);
  return () => {
    stage.removeEventListener('pointerdown', down);
    env.win.removeEventListener('pointermove', move);
    env.win.removeEventListener('pointerup', up);
    stage.removeEventListener('pnx:step', reset);
    stage.removeEventListener('pnx:enter', reset);
  };
}
