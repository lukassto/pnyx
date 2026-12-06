// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from '../dom/env';
import { setVar } from '../dom/h';
import { createPresetRunner } from './presets';

const finiteOr0 = (n: number): number => (Number.isFinite(n) ? n : 0);

/** Starts the entrance animation of one element: its delay, duration and scripted preset. */
export function createAnimationStarter(
  env: Env,
  calm: boolean,
): (el: HTMLElement, index: number) => void {
  const startPreset = createPresetRunner(env.win);
  return (el, index) => {
    if (calm) return;
    const delay = Number(el.getAttribute('data-delay') ?? 0);
    const dur = Number(el.getAttribute('data-duration') ?? 0);
    const gap = Number(el.getAttribute('data-stagger') ?? 0);
    setVar(el, '--pnx-anim-delay', `${finiteOr0(delay) + index * finiteOr0(gap)}ms`);
    if (dur > 0) setVar(el, '--pnx-anim-duration', `${dur}ms`);
    el.setAttribute('data-anim-run', '');
    startPreset(el);
  };
}
