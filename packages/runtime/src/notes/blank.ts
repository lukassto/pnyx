// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Blackout } from '../logic/state';
import type { Ctx } from './ctx';
import type { Panel } from './panel';
import type { Preview } from './preview';
import type { Topbar } from './topbar';

/**
 * What the audience sees when the deck is blanked, said three ways so it cannot be missed: a chip
 * in the top bar (click to resume), the B and W toggles pressed, and the preview dimmed with a label.
 */
export function createBlankView(
  ctx: Ctx,
  parts: { topbar: Topbar; panel: Panel; current: Preview },
): (mode: Blackout) => void {
  const { t, layout, env } = ctx;
  const label = h(env.doc, 'div', { class: 'pnx-blank-label', hidden: true });
  layout.slots.current.append(label);
  return (mode) => {
    parts.topbar.setBlank(mode);
    parts.panel.blank(mode);
    parts.current.el.classList.toggle('is-blank', mode !== 'none');
    label.hidden = mode === 'none';
    label.textContent = mode === 'none' ? '' : t(`notes.blankLabel.${mode}`);
    label.setAttribute('data-mode', mode);
  };
}
