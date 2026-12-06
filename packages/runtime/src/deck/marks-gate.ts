// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Clock } from '../types';
import { faded, fadeSec, nextFade } from '../logic/fade';
import type { Look } from '../logic/look';
import type { Mark } from '../logic/state';

/** Decides which marks the audience sees, following the fade and clear looks. */
export interface MarksGate {
  /** The marks of this slide the deck shows now. A mark is noted the first time it is listed. */
  pick(slide: number, marks: readonly Mark[]): readonly Mark[];
  /** The look changed (fade or clear option). */
  look(look: Pick<Look, 'markFade' | 'markClear'>): void;
}

/**
 * What the deck shows of the committed marks: with a fade time a mark leaves the page that long
 * after the deck first showed it, and with "clear on slide change" the marks of a slide the deck
 * left do not come back. The marks stay in the speaker's list, only the deck page hides them.
 */
export function createMarksGate(clock: Clock, onChange: () => void): MarksGate {
  const seen = new Map<string, number>();
  const gone = new Set<string>();
  let sec: number | null = null;
  let clear = false;
  let slide = -1;
  let ofSlide: string[] = [];
  let timer: (() => void) | null = null;
  const arm = (): void => {
    timer?.();
    timer = null;
    const ms = nextFade(seen, gone, clock.now(), sec);
    if (ms !== null)
      timer = clock.after(ms, () => {
        timer = null;
        onChange();
      });
  };
  return {
    pick: (at, marks) => {
      if (at !== slide) {
        if (clear) for (const id of ofSlide) gone.add(id);
        slide = at;
        ofSlide = [];
      }
      const now = clock.now();
      const shown = marks.filter((m) => {
        if (gone.has(m.id)) return false;
        if (!seen.has(m.id)) seen.set(m.id, now);
        if (!ofSlide.includes(m.id)) ofSlide.push(m.id);
        if (faded(seen.get(m.id) ?? now, now, sec)) {
          gone.add(m.id);
          return false;
        }
        return true;
      });
      arm();
      return shown;
    },
    look: (l) => {
      sec = fadeSec(l.markFade);
      clear = l.markClear === 'on';
    },
  };
}
