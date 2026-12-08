// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { writeStore } from '../dom/env';
import { formatLocation } from '../logic/hash';
import type { DeckCtx } from './ctx';
import type { MarksGate } from './marks-gate';

/**
 * Paints the shared state; on a new slide or step it also updates the address and stores the
 * position under `lastKey`.
 */
export function createDeckRenderer(
  c: DeckCtx,
  gate: MarksGate,
  lastKey: string,
  after: () => void,
): () => void {
  const { env, data, session, settings } = c;
  let shown = '';
  const remember = (slide: number, step: number): void => {
    try {
      const id = data.slides[slide]?.id ?? String(slide + 1);
      env.win.history.replaceState(null, '', formatLocation(env.win.location.search, id, step));
    } catch {
      // Some sandboxes refuse history changes. The address is a convenience only.
    }
    writeStore(env, lastKey, String(slide));
  };
  return () => {
    const s = session.state();
    const { slide, step } = s.nav.v;
    c.slides.show(slide, step);
    c.chrome.update(slide, data.slides.length);
    c.chrome.setBlackout(s.blackout.v);
    after();
    c.overlay.render(s, slide, {
      marks: settings.get('mirrorMarks') === 'on',
      strokes: settings.get('mirrorDraw') === 'on',
      only: (list) => gate.pick(slide, list),
    });
    if (`${slide}.${step}` === shown) return;
    shown = `${slide}.${step}`;
    remember(slide, step);
  };
}
