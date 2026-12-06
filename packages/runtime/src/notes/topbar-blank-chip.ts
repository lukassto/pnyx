// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';

/** The "Audience: black" chip. Returns its updater, which hides the chip when nothing is blanked. */
export function createBlankChip(ctx: Ctx): (mode: 'none' | 'black' | 'white') => void {
  const { t } = ctx;
  const chip = h(ctx.env.doc, 'button', {
    type: 'button',
    class: 'pnx-blank-chip',
    hidden: true,
    title: t('bar.blankResume'),
  });
  chip.addEventListener('click', () => ctx.session.blackout('none'));
  ctx.layout.slots.blank.append(chip);
  return (mode) => {
    chip.hidden = mode === 'none';
    chip.setAttribute('data-mode', mode);
    chip.textContent = mode === 'none' ? '' : t(`bar.blank.${mode}`);
  };
}
