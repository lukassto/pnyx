// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { type Point, easeStep } from '../logic/arrow';
import type { Env } from './env';
import { h } from './h';
import { createTrail } from './trail';

/** The mirrored mouse arrow of the speaker. */
export interface Cursor {
  /** The newest sample from the speaker page. `on: false` hides the arrow at once. */
  move(on: boolean, x: number, y: number): void;
}

/**
 * The speaker's mouse arrow on the deck. Samples come about 30 times a second, a frame loop eases
 * between them, and the arrow fades after a pause. It lives inside the stage, so its size and
 * position follow the slide, and it never takes clicks.
 */
export function createCursor(
  env: Env,
  host: HTMLElement,
  aspect: { w: number; h: number },
): Cursor {
  const { win, clock } = env;
  const el = h(env.doc, 'div', { class: 'pnx-cur' });
  host.append(el);
  const trail = createTrail(env, host, 'pnx-cur-trail');
  let at: Point = { x: 0, y: 0 };
  let to = at;
  let then = 0;
  let shown = false;
  let busy = false;
  let fade: (() => void) | null = null;
  const frame = (): void => {
    const now = clock.now();
    const step = easeStep(at, to, now - then);
    then = now;
    at = step.at;
    trail.push(at.x, at.y);
    el.style.transform = `translate(${at.x * aspect.w}px, ${at.y * aspect.h}px)`;
    busy = !step.settled;
    if (busy) win.requestAnimationFrame(frame);
  };
  return {
    move: (on, x, y) => {
      fade?.();
      const was = shown;
      shown = on;
      el.classList.toggle('is-on', on);
      trail.size(
        env.doc.documentElement.getAttribute('data-pointertrail') === 'on'
          ? DEFAULTS.trail.pointerDots
          : 0,
      );
      if (!on) return trail.clear();
      to = { x, y };
      // A hidden arrow appears where the mouse is, it does not fly in from its old place.
      if (!was) at = to;
      // The fade delay is a look setting in seconds, "never" keeps the arrow until the mouse leaves.
      const sec = Number(env.doc.documentElement.getAttribute('data-pointerfade') ?? 2);
      if (sec > 0)
        fade = clock.after(sec * 1000, () => {
          shown = false;
          el.classList.remove('is-on');
          trail.clear();
        });
      if (!busy) {
        busy = true;
        then = clock.now();
        win.requestAnimationFrame(frame);
      }
    },
  };
}
