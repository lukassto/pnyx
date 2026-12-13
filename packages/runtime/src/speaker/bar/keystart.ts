// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Ui } from '../ui';
import { timerOps } from './timer';

/** Keys that never count as the first key: modifiers, Escape and Tab. */
const IGNORED = new Set(['Shift', 'Control', 'Alt', 'Meta', 'Escape', 'Tab']);

/** True when the key press may start the timer under the "first key" policy. */
export function startsTimer(
  e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>,
  tag: string,
): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || IGNORED.has(e.key)) return false;
  if (e.key.toLowerCase() === 't') return false;
  return !/^(INPUT|TEXTAREA|SELECT)$/i.test(tag);
}

/** Start the timer with the first key press when the start policy is "key". Returns the remover. */
export function installKeyStart(ui: Ui): () => void {
  const ops = timerOps(ui);
  const onKey = (e: KeyboardEvent): void => {
    if (ui.talk.run() !== 'ready' || ui.prefs.get('timerStart') !== 'key') return;
    if (ui.ovl.current() !== null) return;
    const tag = (e.target as Element | null)?.tagName ?? '';
    if (!startsTimer(e, tag)) return;
    ops.start(ui.t('ui.timer.startedKey'));
  };
  ui.env.win.addEventListener('keydown', onKey, true);
  return () => {
    ui.env.win.removeEventListener('keydown', onKey, true);
  };
}
