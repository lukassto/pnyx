// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { toggle } from '../kit/controls';
import { btn, el, icon } from '../kit/dom';
import type { IconName } from '../kit/icon-data';
import { sortable } from '../kit/sortable';
import { PANELS, panelsIn } from '../logic/tree';
import { type Lx, actBtns } from './acts';
import { type CardHost, card } from './cards';
import { curState } from './edit';
import { type Label, type WindowFilter, windowSections } from './lists';
import { migrateBanner } from './migrate';
import { thumbTree } from './thumb';

/** Commands of the View tab. Rows whose command the page does not give are left out. */
const VIEW_IDS = [
  'presenter',
  'deck',
  'split',
  'second',
  'fullscreen',
  'link',
  'handout',
  'exportMarks',
  'sendMarks',
  'resetTimer',
] as const;
/** One View tab command. */
export type ViewId = (typeof VIEW_IDS)[number];

const VIEW_ICON: Readonly<Record<ViewId, IconName>> = {
  presenter: 'sliders',
  deck: 'slides',
  split: 'layout',
  second: 'expand',
  fullscreen: 'expand',
  link: 'link',
  handout: 'file',
  exportMarks: 'down',
  sendMarks: 'up',
  resetTimer: 'reset',
};

/** Rows of the View tab with a line under the name. */
const WITH_DESC: ReadonlySet<ViewId> = new Set([
  'presenter',
  'deck',
  'split',
  'second',
  'fullscreen',
  'resetTimer',
]);

/** The View tab: the views of the talk and a few page commands. */
export function viewTab(x: Lx, view: Partial<Record<ViewId, () => void>>): HTMLElement[] {
  const { doc, t } = x.ui;
  return VIEW_IDS.flatMap((id) => {
    const run = view[id];
    if (!run) return [];
    const d = WITH_DESC.has(id) ? t(`ui.lw.view.${id}Desc`) : '';
    return [
      el(
        doc,
        'button',
        { type: 'button', class: 'pnx-ui-vrow', onclick: run },
        el(doc, 'span', {}, icon(doc, VIEW_ICON[id])),
        el(
          doc,
          'span',
          { style: 'flex:1' },
          el(doc, 'b', {}, t(`ui.lw.view.${id}`)),
          d ? el(doc, 'div', { class: 'pnx-ui-hint' }, d) : null,
        ),
      ),
    ];
  });
}

/** The Panels tab: a switch per panel, then restore, swap and reset. */
export function panelsTab(x: Lx): HTMLElement[] {
  const { ui, core } = x;
  const { doc, t, prefs } = ui;
  const have = new Set(panelsIn(core.p.model.base()));
  const rows = PANELS.map((id) => {
    const on = id === 'next' ? prefs.get('nextMode') !== 'off' : have.has(id);
    return el(
      doc,
      'div',
      { class: 'pnx-ui-srowset pnx-ui-prow' },
      el(
        doc,
        'div',
        {},
        el(doc, 'h4', {}, t(`ui.panel.${id}`)),
        el(doc, 'p', {}, t(`ui.lw.pdesc.${id}`)),
      ),
      el(doc, 'div', { class: 'ctl' }, toggle(doc, on, (v) => core.showPanel(id, v)).el),
      el(doc, 'span'),
    );
  });
  const acts = el(
    doc,
    'div',
    { class: 'pnx-ui-pacts' },
    btn(doc, '', t('ui.lw.restoreAll'), () => core.restorePanels()),
    btn(doc, '', t('ui.lw.swap'), () => core.swapSides()),
    btn(doc, '', [icon(doc, 'reset'), t('ui.lw.resetLayout')], () => core.reset()),
  );
  return [...rows, acts];
}

/** Choices of the Layouts tab that last while the window is open. */
export interface LayoutsView {
  filter: WindowFilter;
  query: string;
  sort: 'recent' | 'name';
  view: 'grid' | 'list';
}

/** The Layouts tab: the current layout with its actions, then the cards by group. */
export function layoutsTab(x: Lx, v: LayoutsView, host: Omit<CardHost, 'dirty'>): HTMLElement[] {
  const { ui, core, edits } = x;
  const { doc, t, prefs } = ui;
  const cs = curState(core);
  const now = el(
    doc,
    'div',
    { class: 'pnx-ui-lw-now', 'data-dirty': cs.dirty },
    el(doc, 'div', { class: 'mini' }, thumbTree(doc, core.p.model.base())),
    el(
      doc,
      'div',
      { class: 'tx' },
      el(
        doc,
        'b',
        {},
        cs.name,
        cs.dirty
          ? el(
              doc,
              'span',
              { class: 'pnx-ui-pchip warn' },
              el(doc, 'span', { class: 'pnx-ui-dirtydot' }),
              t('ui.lw.changed'),
            )
          : null,
      ),
      el(doc, 'p', {}, cs.msg),
    ),
    el(doc, 'div', { class: 'acts' }, actBtns(x)),
  );
  const files = migrateBanner(x);
  const out: HTMLElement[] = files ? [now, files] : [now];
  const label: Label = (e) => ({ name: core.nameOf(e), desc: core.descOf(e) });
  const secs = windowSections(
    {
      entries: core.entries(),
      pins: prefs.get('pins'),
      filter: v.filter,
      query: v.query,
      sort: v.sort,
    },
    label,
  );
  const h: CardHost = { ...host, dirty: cs.dirty };
  for (const s of secs) {
    const head = el(doc, 'div', { class: 'pnx-ui-lw-sec' }, t(`ui.lw.sec.${s.id}`));
    if (s.id === 'other')
      head.append(el(doc, 'span', { class: 'pnx-ui-hint' }, t('ui.lw.otherHint')));
    const g = el(doc, 'div', { class: 'pnx-ui-lw-grid', 'data-view': v.view });
    g.append(...s.entries.map((e) => card(x, h, e)));
    if (s.id === 'pinned')
      sortable(ui.kit, g, {
        item: '.pnx-ui-lc2',
        axis: 'grid',
        skip: 'input',
        nearest: true,
        pad: 30,
        enabled: () => !v.query.trim() && v.filter === 'all',
        onDrop: ({ item, to }) => {
          edits.movePin(item.dataset.key ?? '', to.index);
          host.redraw();
        },
      });
    out.push(head, g);
  }
  if (!secs.length) out.push(el(doc, 'div', { class: 'pnx-ui-lempty' }, t('ui.lw.noMatch')));
  return out;
}
