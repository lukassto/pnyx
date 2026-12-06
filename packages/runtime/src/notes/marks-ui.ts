// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import { h } from '../dom/h';
import { visibleMarks } from '../logic/state';
import type { Ctx } from './ctx';
import type { MarkActions } from './mark-actions';
import type { MarkExport } from './mark-export';
import { createMarkRow } from './marks-row';
import type { Overlay } from '../dom/ink';

export interface MarksUi {
  render(): void;
  count(): number;
  /** Light up the list row of a mark the pointer is over on the page. */
  hover(id: string | null): void;
}

interface Deps {
  readonly overlay: Overlay;
  readonly actions: MarkActions;
  readonly exporter: MarkExport;
}

/** The Marks tab: numbered rows for this slide or all slides, with done, delete, copy and download. */
export function createMarksUi(ctx: Ctx, d: Deps): MarksUi {
  const { env, t, session, layout } = ctx;
  const { doc } = env;
  let all = false;
  const host = layout.slots.marks;
  const btn = (text: string, cls: string, run: () => void): HTMLButtonElement => {
    const b = h(doc, 'button', { type: 'button', class: cls }, text);
    b.addEventListener('click', run);
    return b;
  };
  const filter = h(doc, 'div', { class: 'pnx-seg-group', role: 'group' });
  const pickers = [
    btn(t('marks.thisSlide'), 'pnx-seg', () => ((all = false), render())),
    btn(t('marks.allSlides'), 'pnx-seg', () => ((all = true), render())),
  ];
  filter.append(...pickers);
  const list = h(doc, 'ul', { class: 'pnx-mlist' });
  const tools = h(
    doc,
    'div',
    { class: 'pnx-mtools' },
    btn(t('marks.copy'), 'pnx-btn pnx-small', () => void d.exporter.copy()),
    btn(t('marks.download'), 'pnx-btn pnx-small', () => d.exporter.download()),
    btn(t('marks.clearSlide'), 'pnx-btn pnx-small pnx-danger', () =>
      d.actions.clear(session.nav().slide),
    ),
    btn(t('marks.clearAll'), 'pnx-btn pnx-small pnx-danger', () => d.actions.clear()),
  );
  host.append(h(doc, 'div', { class: 'pnx-mhead' }, filter), list, tools);
  const focus = (id: string, slide: number): void => {
    if (slide !== session.nav().slide) session.go({ t: 'goto', slide });
    d.overlay.flash(id, NOTES.marks.flashMs);
  };
  const row = createMarkRow(ctx, d, focus);
  const render = (): void => {
    pickers.forEach((b, i) => b.classList.toggle('is-on', (i === 1) === all));
    const marks = visibleMarks(session.state(), all ? undefined : session.nav().slide);
    list.replaceChildren(
      ...(marks.length === 0
        ? [h(doc, 'li', { class: 'pnx-empty' }, t(all ? 'marks.emptyAll' : 'marks.empty'))]
        : marks.map((m) => row(m, all))),
    );
    tools.hidden = marks.length === 0;
  };
  return {
    render,
    count: () => visibleMarks(session.state()).length,
    hover: (id) => {
      for (const li of list.children)
        li.toggleAttribute('data-hover', li.getAttribute('data-id') === id);
    },
  };
}
