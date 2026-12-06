// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { setVar } from '../dom/h';
import type { Ctx } from './ctx';

/** Notes size in CSS pixels for a rem value of the setting. */
export const notesPx = (rem: number): number => Math.round(rem * 16);

/** The notes font size: apply it to the page and step it up or down within the limits. */
export function createNotesFont(ctx: Ctx): { apply(): void; step(delta: number): void } {
  const { t, toast, layout, settings } = ctx;
  const { fontMin, fontMax, fontStep } = DEFAULTS.notes;
  return {
    apply: () => setVar(layout.root, '--pnx-notes-size', `${settings.get('font')}rem`),
    step: (delta) => {
      const next = Math.max(
        fontMin,
        Math.min(fontMax, Math.round((settings.get('font') + delta * fontStep) * 10) / 10),
      );
      settings.set('font', next);
      toast.show(t('toast.font', { size: notesPx(next) }));
    },
  };
}
