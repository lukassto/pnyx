// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IconName } from '../kit/icon-data';
import { el, ibtn } from '../kit/dom';
import type { Panel } from '../logic/tree';
import type { Ui } from '../ui';

/** The panel elements, built once and moved between areas when the layout changes. */
export interface Panels {
  readonly el: Readonly<Record<Panel, HTMLElement>>;
  /** The right-hand action group of a panel head. */
  readonly actions: Readonly<Record<Exclude<Panel, 'current'>, HTMLElement>>;
  readonly stagebox: HTMLElement;
  readonly dock: HTMLElement;
  readonly notesBody: HTMLElement;
  readonly notesText: HTMLElement;
  readonly nextBody: HTMLElement;
  readonly nextName: HTMLElement;
  readonly slideList: HTMLElement;
  readonly slideCount: HTMLElement;
  readonly markList: HTMLElement;
}

/** The icon of each panel on its rail. */
export const PANEL_ICON: Readonly<Record<Panel, IconName>> = {
  current: 'slides',
  notes: 'notes',
  next: 'eye',
  slides: 'layout',
  marks: 'pin',
};

/** Minimum panel sizes in pixels at scale 1. */
export const PANEL_MIN: Readonly<Record<Panel, { readonly w: number; readonly h: number }>> = {
  current: { w: 300, h: 180 },
  notes: { w: 300, h: 150 },
  next: { w: 220, h: 120 },
  slides: { w: 240, h: 130 },
  marks: { w: 240, h: 130 },
};

/** Which panel gives way first when there is no room: lower goes to a rail first. */
export const PANEL_PRIORITY: Readonly<Record<Panel, number>> = {
  slides: 1,
  marks: 1,
  next: 2,
  notes: 4,
  current: 5,
};

/** The name of a panel. */
export const panelName = (ui: Ui, id: Panel): string => ui.t(`ui.panel.${id}`);

function head(ui: Ui, id: Panel, extra: (Node | null)[], sp: HTMLElement): HTMLElement {
  const { doc, t } = ui;
  return el(
    doc,
    'div',
    { class: 'ph' },
    ibtn(doc, 'grip', t('ui.panel.drag'), () => undefined, { class: 'grip', 'data-grip': id }),
    el(doc, 'span', { class: 'ptitle' }, t(`ui.panel.title.${id}`)),
    ...extra,
    sp,
  );
}

function headButtons(ui: Ui, sp: HTMLElement): void {
  const { doc, t } = ui;
  sp.append(
    ibtn(doc, 'chev', t('ui.panel.min'), () => undefined, { class: 'sec', 'data-act': 'min' }),
    ibtn(doc, 'expand', t('ui.panel.max'), () => undefined, { class: 'sec', 'data-act': 'max' }),
    ibtn(doc, 'more', t('ui.panel.more'), () => undefined, { class: 'ovf', 'data-act': 'ovf' }),
  );
}

/** Build the five panels. */
export function createPanels(ui: Ui): Panels {
  const { doc, t } = ui;
  const sec = (id: Panel, ...kids: Node[]): HTMLElement =>
    el(
      doc,
      'section',
      { class: `pnx-ui-panel ${id === 'current' ? 'cur' : id}`, 'data-p': id },
      ...kids,
    );
  const stagebox = el(doc, 'div', { class: 'pnx-ui-stagebox' });
  const dock = el(doc, 'div', { class: 'pnx-ui-dock', 'data-pos': 'bottom' });
  const cgrip = ibtn(doc, 'grip', t('ui.panel.dragSlide'), () => undefined, {
    class: 'grip cgrip',
    'data-grip': 'current',
    'data-sub': t('ui.panel.dragSlideSub'),
  });
  const notesText = el(doc, 'div', { class: 'w' });
  const notesBody = el(doc, 'div', { class: 'pnx-ui-notes-body' }, notesText);
  const nextName = el(doc, 'span', { class: 'pnx-ui-hint hintc nextname' });
  const nextBody = el(doc, 'div', { class: 'pnx-ui-nextbody' });
  const slideCount = el(doc, 'span', { class: 'pnx-ui-hint hintc' });
  const slideList = el(doc, 'div', { class: 'pnx-ui-slist' });
  const markList = el(doc, 'div', { class: 'pnx-ui-slist marks' });
  const actions = {
    notes: el(doc, 'div', { class: 'sp' }),
    next: el(doc, 'div', { class: 'sp' }),
    slides: el(doc, 'div', { class: 'sp' }),
    marks: el(doc, 'div', { class: 'sp' }),
  };
  const panels: Record<Panel, HTMLElement> = {
    current: sec('current', cgrip, stagebox, dock),
    notes: sec(
      'notes',
      head(ui, 'notes', [], actions.notes),
      notesBody,
      el(doc, 'div', { class: 'pnx-ui-fade-b' }),
    ),
    next: sec('next', head(ui, 'next', [nextName], actions.next), nextBody),
    slides: sec('slides', head(ui, 'slides', [slideCount], actions.slides), slideList),
    marks: sec('marks', head(ui, 'marks', [], actions.marks), markList),
  };
  for (const sp of Object.values(actions)) headButtons(ui, sp);
  return {
    el: panels,
    actions,
    stagebox,
    dock,
    notesBody,
    notesText,
    nextBody,
    nextName,
    slideList,
    slideCount,
    markList,
  };
}

/** Put a button into a panel head before the minimise button. `sec` buttons fold into the More menu. */
export function addHeadButton(sp: HTMLElement, b: HTMLElement): void {
  sp.insertBefore(b, sp.querySelector('[data-act=min]'));
}
