// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type Spot, pushSpot } from '../logic/trail';
import type { Env } from './env';
import { h, setVar } from './h';

/** The fading dots behind the pointer. */
export interface Trail {
  /** The spot the pointer is at now. The dots show where it was. */
  push(x: number, y: number): void;
  /** How many dots to keep, 0 for none. */
  size(n: number): void;
  clear(): void;
}

/**
 * Fading dots behind a pointer, inside the overlay, in stage shares like the pointer itself. The
 * dots are one pool that is reused, and each carries its age as `--k` (0 near, 1 far) for the
 * stylesheet to shrink and fade.
 */
export function createTrail(env: Env, host: HTMLElement, cls: string): Trail {
  const dots: HTMLElement[] = [];
  let spots: readonly Spot[] = [];
  let max = 0;
  const paint = (): void => {
    dots.forEach((d, i) => {
      const s = spots[i + 1];
      d.hidden = !s;
      if (!s) return;
      setVar(d, '--x', `${s[0] * 100}%`);
      setVar(d, '--y', `${s[1] * 100}%`);
    });
  };
  return {
    push: (x, y) => {
      if (max === 0) return;
      spots = pushSpot(spots, [x, y], max + 1);
      paint();
    },
    size: (n) => {
      if (n === max) return;
      max = n;
      spots = spots.slice(0, n + 1);
      while (dots.length < n) {
        const d = h(env.doc, 'i', { class: cls, hidden: true });
        setVar(d, '--k', dots.length / Math.max(1, n));
        host.append(d);
        dots.push(d);
      }
      while (dots.length > n) dots.pop()?.remove();
      dots.forEach((d, i) => setVar(d, '--k', i / Math.max(1, n)));
      paint();
    },
    clear: () => {
      spots = [];
      paint();
    },
  };
}
