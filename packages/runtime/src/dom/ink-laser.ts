// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULT_LOOK, type Look, TRAIL_DOTS } from '../logic/look';
import type { Env } from './env';
import { h, setVar } from './h';
import { colorValue, place } from './ink-marks';
import { createTrail } from './trail';

/** The laser dot and its trail. */
export interface Laser {
  /** Shows or hides the dot at a point; a visible dot fades after the look's fade time. */
  move(on: boolean, x: number, y: number): void;
  /** Applies the laser colour, fade and trail length of a look. */
  style(look: Look): void;
}

/** The laser dot with its trail, added to `parent`. */
export function createLaser(env: Env, parent: HTMLElement): Laser {
  const dot = h(env.doc, 'div', { class: 'pnx-laser' });
  const trail = createTrail(env, parent, 'pnx-trail');
  parent.append(dot);
  let hide: (() => void) | null = null;
  let fadeMs: number | null = Number(DEFAULT_LOOK.laserFade) * 1000;
  return {
    move: (on, x, y) => {
      hide?.();
      dot.classList.toggle('is-on', on);
      if (!on) return trail.clear();
      place(dot, x, y);
      trail.push(x, y);
      if (fadeMs !== null)
        hide = env.clock.after(fadeMs, () => {
          dot.classList.remove('is-on');
          trail.clear();
        });
    },
    style: (look) => {
      setVar(parent, '--pnx-laser-c', colorValue(look.laserColor));
      fadeMs = look.laserFade === 'never' ? null : Number(look.laserFade) * 1000;
      trail.size(TRAIL_DOTS[look.laserTrail] ?? 0);
    },
  };
}
