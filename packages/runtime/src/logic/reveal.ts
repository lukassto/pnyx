// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Clock } from '../types';

/** Nothing shown, only the quiet three-dot handle, or the controls themselves. */
export type RevealState = 'hidden' | 'handle' | 'open';
export type Side = 'left' | 'right';

/** Whether a point lies in the corner zone, `pct` percent of the window wide and high. */
export function inCorner(
  p: { x: number; y: number; width: number; height: number },
  pct: number,
  side: Side,
): boolean {
  const zx = (p.width * pct) / 100;
  const inX = side === 'left' ? p.x <= zx : p.x >= p.width - zx;
  return inX && p.y >= p.height - (p.height * pct) / 100;
}

export interface Reveal {
  /** The mouse moved: the corner shows the handle, anywhere else starts the wait to hide. */
  move(x: number, y: number): void;
  /** The pointer left the window. */
  leave(): void;
  /** Hovering or focusing the handle or the controls opens them and stops the wait. */
  hold(why: 'hover' | 'focus', on: boolean): void;
  /** A touch tap at the point. Returns true when it hit the corner and toggled the controls. */
  tap(x: number, y: number): boolean;
}

/**
 * The show and hide logic of the deck controls, free of the DOM so a fake clock drives it. The
 * caller says where the window ends and which corner holds the controls.
 */
export function createReveal(
  clock: Pick<Clock, 'after'>,
  view: () => { width: number; height: number; side: Side },
  cfg: { zonePct: number; hideMs: number },
  onChange: (s: RevealState) => void,
): Reveal {
  let state: RevealState = 'hidden';
  let stop: (() => void) | null = null;
  const holds = new Set<string>();
  const set = (s: RevealState): void => {
    if (s !== state) onChange((state = s));
  };
  const wait = (): void => {
    stop?.();
    stop =
      holds.size === 0 && state !== 'hidden' ? clock.after(cfg.hideMs, () => set('hidden')) : null;
  };
  const hit = (x: number, y: number): boolean => {
    const { width, height, side } = view();
    return inCorner({ x, y, width, height }, cfg.zonePct, side);
  };
  return {
    move: (x, y) => {
      if (hit(x, y)) {
        if (state === 'hidden') set('handle');
        wait();
      } else if (stop === null) wait();
    },
    leave: wait,
    hold: (why, on) => {
      holds[on ? 'add' : 'delete'](why);
      if (on) set('open');
      wait();
    },
    tap: (x, y) => {
      const inside = hit(x, y);
      if (inside) set(state === 'open' ? 'hidden' : 'open');
      wait();
      return inside;
    },
  };
}
