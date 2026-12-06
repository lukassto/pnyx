// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_IDLE_CHROME_MS, ENV_IDLE_CURSOR_MS } from '../config/generated';
import { type Mode } from '../dom/data';
import type { Env } from '../dom/env';
import { type Look, LOOK_FIELDS } from '../logic/look';
import { delaySec } from '../logic/presenter';
import { type Settings, lookOf, motionOff } from '../logic/settings';

/** How the deck page reacts to mouse, keys and touch, read from the local settings. */
export interface DeckInput {
  /** Milliseconds of rest before the controls and the mouse cursor hide, null for never or corner. */
  chromeMs: number | null;
  cursorMs: number | null;
  /** Swipe and edge taps. */
  touch: boolean;
  /** Held keys speed up. */
  accel: boolean;
  /** The colour the B key shows. */
  blank: 'black' | 'white';
  /** A mouse click advances: right two thirds forward, left third back. */
  click: boolean;
}

const ms = (v: string): number | null => {
  const s = delaySec(v);
  return s === null ? null : s * 1000;
};

/**
 * The settings the audience page follows. The look arrives with the speaker's `look` message, and
 * at start from the browser storage both pages share; the rest (reduced motion, delays, keys,
 * touch) is read here from storage and changes when the speaker page changes it.
 */
export function applyDeckPrefs(
  env: Env,
  settings: Settings,
  to: { look(look: Look): void },
  render: () => void,
  mode: Pick<Mode, 'isStatic' | 'reduced'>,
): DeckInput {
  const html = env.doc.documentElement;
  const input: DeckInput = {
    chromeMs: ENV_IDLE_CHROME_MS,
    cursorMs: ENV_IDLE_CURSOR_MS,
    touch: true,
    accel: true,
    blank: 'black',
    click: false,
  };
  const apply = (id: string | null): void => {
    if (id === null || LOOK_FIELDS.some((f) => f.id === id)) to.look(lookOf(settings));
    html.classList.toggle(
      'pnx-static',
      motionOff(settings.get('motion'), mode.reduced, mode.isStatic),
    );
    const chrome = settings.get('chromeHide');
    // `corner` keeps the controls hidden until the corner is visited, see deck/corner.ts.
    html.setAttribute(
      'data-pnx-controls',
      chrome === 'corner' ? 'corner' : chrome === 'never' ? 'always' : 'idle',
    );
    input.chromeMs = ms(chrome);
    input.cursorMs = ms(settings.get('cursorHide'));
    input.touch = settings.get('touchNav') === 'on';
    input.accel = settings.get('keyAccel') === 'on';
    input.blank = settings.get('blackout') === 'white' ? 'white' : 'black';
    input.click = settings.get('clickAdvance') !== 'off';
    // Quick clicks would otherwise select words and the page would look broken.
    html.classList.toggle('pnx-click-advance', input.click);
  };
  settings.subscribe((id) => {
    apply(id);
    render();
  });
  apply(null);
  return input;
}
