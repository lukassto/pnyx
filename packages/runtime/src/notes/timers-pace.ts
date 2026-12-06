// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import type { PacingResult } from '../logic/pace';
import { paceCause, paceLead } from './timers-text';

/** Fill the pacing chip and its explanation. The chip hides when pacing is off or there is nothing to say. */
export function paintPace(
  t: Translate,
  els: { chip: HTMLElement; why: HTMLElement },
  p: PacingResult,
  enabled: boolean,
): void {
  const { chip, why } = els;
  const skip = p.skipped > 0 ? t('notes.paceSkipped', { n: p.skipped }) : '';
  const lead = paceLead(t, p);
  chip.hidden = !enabled || (lead === '' && skip === '');
  chip.setAttribute('data-pace', lead === '' ? 'skipped' : p.pace);
  chip.textContent = [lead, skip].filter(Boolean).join(', ');
  why.textContent = paceCause(t, p, skip);
  why.hidden = chip.hidden || why.textContent === '';
}
