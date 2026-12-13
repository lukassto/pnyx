// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from '../dom/env';
import { type KeyAction, mapKey, shouldIgnoreKey } from '../logic/keys';
import { type RepeatState, gateRepeat } from '../logic/repeat';

/** Receives each key action that passed the filters of `bindKeys`. */
export type KeyHandler = (a: KeyAction) => void;

/**
 * The keys of the speaker page. Shortcuts stand down in inputs and while a popover panel has
 * focus (its own arrow keys must work). Delete or Backspace on a mark or a list row removes that
 * mark, which Backspace would otherwise treat as "previous slide".
 */
export function bindKeys(
  env: Env,
  on: KeyHandler,
  removeMark: (id: string) => void,
  accel: () => boolean = () => true,
  /** Sees every key first, for the overview grid. Return true when it took the key. */
  raw: (e: KeyboardEvent) => boolean = () => false,
  /** Deletes the selected mark. Returns true when there was one. */
  removeSelected: () => boolean = () => false,
): () => void {
  let held: RepeatState = { n: 0, last: 0 };
  /** Key repeat is gated, and only navigation may repeat. */
  const fires = (e: KeyboardEvent, a: KeyAction): boolean => {
    const gate = gateRepeat(held, e.repeat, env.clock.now(), accel());
    held = gate.state;
    return gate.fire && (!e.repeat || a.t === 'nav');
  };
  /** Keys that remove a mark or belong to the overview grid. True when one took the key. */
  const handled = (e: KeyboardEvent, el: HTMLElement | null): boolean => {
    if (deleteMarkUnder(e, el, removeMark)) return true;
    if (raw(e) || (e.key === 'Backspace' && removeSelected())) {
      e.preventDefault();
      return true;
    }
    return false;
  };
  const onKey = (e: KeyboardEvent): void => {
    const el = e.target as HTMLElement | null;
    if (el && shouldIgnoreKey(e, el.tagName, el.isContentEditable)) return;
    if (handled(e, el)) return;
    const a = mapKey(e, 'notes');
    if (!a || (el?.closest?.('.pnx-pop-panel') && a.t !== 'escape' && a.t !== 'palette')) return;
    e.preventDefault();
    if (fires(e, a)) on(a);
  };
  env.win.addEventListener('keydown', onKey);
  return () => env.win.removeEventListener('keydown', onKey);
}

/** Delete or Backspace on a mark or a list row removes that mark. True when the key was used. */
function deleteMarkUnder(
  e: KeyboardEvent,
  el: HTMLElement | null,
  removeMark: (id: string) => void,
): boolean {
  if (e.key !== 'Delete' && e.key !== 'Backspace') return false;
  const id = el?.closest?.<HTMLElement>('.pnx-mark, .pnx-mrow[data-id]')?.getAttribute('data-id');
  if (!id) return false;
  e.preventDefault();
  removeMark(id);
  return true;
}
