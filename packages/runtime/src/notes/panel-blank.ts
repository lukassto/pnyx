// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { blankMode } from '../logic/presenter';
import type { Ctx } from './ctx';

/**
 * The B and W toggles: pressed while the audience sees that colour, a second press brings the
 * slides back. `show` presses the one that matches what the audience sees.
 */
export function createBlankToggles(ctx: Ctx): {
  buttons: HTMLButtonElement[];
  show(mode: 'none' | 'black' | 'white'): void;
} {
  const { t, session, settings } = ctx;
  const toggles = new Map<'black' | 'white', HTMLButtonElement>();
  const make = (
    color: 'black' | 'white',
    letter: string,
    label: 'key.blackout' | 'key.whiteout',
  ): HTMLButtonElement => {
    const title = t(label);
    const b = h(
      ctx.env.doc,
      'button',
      { type: 'button', class: 'pnx-btn pnx-small pnx-blank-btn', title, 'aria-label': title },
      letter,
    );
    b.addEventListener('click', () => session.blackout(blankMode(color, settings.get('blackout'))));
    b.setAttribute('aria-pressed', 'false');
    toggles.set(color, b);
    return b;
  };
  const buttons = [make('black', 'B', 'key.blackout'), make('white', 'W', 'key.whiteout')];
  return {
    buttons,
    show: (mode) =>
      toggles.forEach((b, color) => {
        const on = mode === blankMode(color, settings.get('blackout'));
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      }),
  };
}
