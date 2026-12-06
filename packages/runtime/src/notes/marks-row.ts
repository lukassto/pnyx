// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { icon } from '../dom/icons';
import type { Overlay } from '../dom/ink';
import type { visibleMarks } from '../logic/state';
import type { Ctx } from './ctx';
import type { MarkActions } from './mark-actions';

export type VisibleMark = ReturnType<typeof visibleMarks>[number];

/** One row of the Marks tab: done checkbox, number and text, and a delete button. */
export function createMarkRow(
  ctx: Ctx,
  d: { overlay: Overlay; actions: MarkActions },
  focus: (id: string, slide: number) => void,
): (m: VisibleMark, withSlideChip: boolean) => HTMLElement {
  const { env, t, session } = ctx;
  const { doc } = env;
  return (m, all) => {
    const pin = h(doc, 'span', { class: 'pnx-pin-n' }, String(m.n));
    const text = h(
      doc,
      'span',
      { class: 'pnx-mtext' },
      m.text || m.ref || t(m.kind === 'pin' ? 'mark.pin' : 'mark.area'),
    );
    const chip = all
      ? h(doc, 'span', { class: 'pnx-chip-slide' }, t('marks.slideChip', { n: m.slide + 1 }))
      : null;
    const check = h(doc, 'input', {
      type: 'checkbox',
      class: 'pnx-check',
      'aria-label': t('mark.done'),
    });
    check.checked = m.done;
    check.addEventListener('change', () => session.editMark(m.id, { done: check.checked }));
    check.addEventListener('click', (e) => e.stopPropagation());
    const main = h(
      doc,
      'button',
      { type: 'button', class: 'pnx-mmain', 'aria-label': t('mark.label', { n: m.n }) },
      pin,
      text,
      chip,
    );
    main.addEventListener('click', () => focus(m.id, m.slide));
    const del = h(doc, 'button', { type: 'button', class: 'pnx-mdel' });
    del.addEventListener('click', () => d.actions.remove(m.id));
    del.append(icon(env, 'clear'));
    del.setAttribute('aria-label', `${t('mark.delete')} ${m.n}`);
    del.title = t('mark.delete');
    const li = h(
      doc,
      'li',
      { class: `pnx-mrow${m.done ? ' is-done' : ''}`, 'data-id': m.id },
      check,
      main,
      del,
    );
    li.addEventListener('pointerenter', () => d.overlay.highlight(m.id));
    li.addEventListener('pointerleave', () => d.overlay.highlight(null));
    return li;
  };
}
