// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';

export interface MarkHint {
  /** Show or hide the pill. */
  setVisible(on: boolean): void;
  /** Repaint the "Visible to the audience" or "Private" badges after a setting changed. */
  paint(): void;
}

/** The hint pill in the tools bar and the badge on the mark tool button. */
export function createMarkHint(ctx: Ctx, onCancel: () => void): MarkHint {
  const { t, layout, settings } = ctx;
  const { doc } = ctx.env;
  const state = h(doc, 'span', { class: 'pnx-hint-state' });
  const cancel = h(
    doc,
    'button',
    { type: 'button', class: 'pnx-hint-cancel' },
    t('mark.cancel'),
    h(doc, 'kbd', {}, 'Esc'),
  );
  const pill = h(
    doc,
    'div',
    { class: 'pnx-hint', hidden: true },
    h(doc, 'span', { class: 'pnx-hint-dot' }),
    h(doc, 'span', { class: 'pnx-hint-text' }, t('mark.hint')),
    h(doc, 'span', { class: 'pnx-hint-sub' }, t('mark.hintDelete')),
    state,
    cancel,
  );
  // The pill lives in the tools bar, so it never covers the slide that is being marked.
  layout.slots.tools.append(pill);
  const tag = h(doc, 'span', { class: 'pnx-tool-state' });
  layout.slots.tools.querySelector('.pnx-tool[data-tool="mark"]')?.append(tag);
  cancel.addEventListener('click', onCancel);
  const paint = (): void => {
    const on = settings.get('mirrorMarks') === 'on';
    state.textContent = t(on ? 'mark.visible' : 'mark.private');
    tag.textContent = t(on ? 'mark.visibleShort' : 'mark.private');
    for (const el of [state, tag]) el.setAttribute('data-mirror', on ? 'on' : 'off');
  };
  paint();
  return { setVisible: (on) => void (pill.hidden = !on), paint };
}
