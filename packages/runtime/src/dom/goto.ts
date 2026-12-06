// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESENT } from '../config/present';
import { EMPTY_GOTO, type GotoBuffer, dropDigit, gotoTarget, pushDigit } from '../logic/goto';
import type { Translate } from './data';
import type { Env } from './env';
import { h } from './h';

/** The typed slide number box (digits, Enter to go, Backspace to edit). */
export interface Goto {
  /** The badge element, for the page to place. */
  readonly el: HTMLElement;
  digit(d: number): void;
  /** Enter: jump to the typed slide. True when digits were pending, so Enter was taken. */
  commit(): boolean;
  /** Backspace: drop the last digit. True when digits were pending. */
  backspace(): boolean;
  /** Esc: forget the digits. True when digits were pending. */
  cancel(): boolean;
  active(): boolean;
}

/**
 * Type a slide number and press Enter, as in PowerPoint. The digits show in a small badge and
 * are forgotten after two seconds without a key, on Esc, or when the number is used.
 */
export function createGoto(
  env: Env,
  t: Translate,
  total: number,
  go: (slide: number) => void,
): Goto {
  const el = h(env.doc, 'div', { class: 'pnx-goto', hidden: true, role: 'status' });
  let buf: GotoBuffer = EMPTY_GOTO;
  let stop: (() => void) | null = null;
  const show = (): void => {
    stop?.();
    stop = null;
    el.hidden = buf.digits === '';
    el.textContent = buf.digits === '' ? '' : t('goto.badge', { n: buf.digits });
    if (buf.digits !== '') stop = env.clock.after(PRESENT.gotoTimeoutMs, cancel);
  };
  const cancel = (): boolean => {
    const was = buf.digits !== '';
    buf = EMPTY_GOTO;
    show();
    return was;
  };
  return {
    el,
    digit: (d) => {
      buf = pushDigit(buf, d, env.clock.now(), total);
      show();
    },
    commit: () => {
      if (buf.digits === '') return false;
      const target = gotoTarget(buf, total);
      cancel();
      if (target !== null) go(target);
      return true;
    },
    backspace: () => {
      if (buf.digits === '') return false;
      buf = dropDigit(buf, env.clock.now());
      show();
      return true;
    },
    cancel,
    active: () => buf.digits !== '',
  };
}
