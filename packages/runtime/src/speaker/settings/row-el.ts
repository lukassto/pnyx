// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { el, icon } from '../kit/dom';
import type { Ui } from '../ui';
import { barCtl } from './bar';
import { type Binding, bind, isModified } from './bind';
import { budgetsCtl } from './budgets';
import { cueColourCtl, cuePreviewCtl, modesCtl, themesCtl } from './cards';
import {
  accentCtl,
  durationCtl,
  inkCtl,
  layoutActCtl,
  paletteCtl,
  rangeCtl,
  segCtl,
  selectCtl,
  toggleCtl,
} from './controls';
import { filesCtl } from './files';
import { keysCtl } from './keys';
import { type Row, type RowType, descKey, labelKey, tabKey } from './rows';
import type { Ctl, CtlInput, SettingsDeps } from './types';

const BUILD: Readonly<Record<RowType, (i: CtlInput) => Ctl>> = {
  themes: themesCtl,
  accent: accentCtl,
  seg: segCtl,
  select: (i) => (i.row.src.s === 'duration' ? durationCtl(i) : selectCtl(i)),
  range: rangeCtl,
  toggle: toggleCtl,
  modes: modesCtl,
  budgets: budgetsCtl,
  ink: inkCtl,
  palette: paletteCtl,
  cuepreview: cuePreviewCtl,
  cuecolor: cueColourCtl,
  layoutact: layoutActCtl,
  files: filesCtl,
  keys: keysCtl,
  bar: barCtl,
};

/** Rows whose control spans the whole width under the label. */
const WIDE: ReadonlySet<RowType> = new Set([
  'themes',
  'modes',
  'bar',
  'keys',
  'files',
  'budgets',
  'cuepreview',
]);

/** A built row: its element, control and binding. */
export interface RowView {
  readonly row: Row;
  readonly el: HTMLElement;
  readonly ctl: Ctl;
  readonly b: Binding;
  /** Repaint the control and the changed mark. */
  readonly sync: () => void;
}

/** What a row element needs besides the row. */
export interface RowEnv {
  readonly ui: Ui;
  readonly deps: SettingsDeps;
  readonly preview: (mode: string | null) => void;
  /** Reset the row, with its toast and Undo. */
  readonly reset: (v: RowView) => void;
}

/** The label of a row in search results: the sub tab in front of it. */
function flatLabel(ui: Ui, row: Row): string {
  const label = ui.t(labelKey(row));
  return row.sub ? `${ui.t(`ui.settings.sub.${row.sub}`)}: ${label}` : label;
}

/** Build one row: label and description, the control in its column or wide below, and the reset. */
export function rowView(env: RowEnv, row: Row, flat: boolean): RowView {
  const { ui } = env;
  const { doc, t } = ui;
  const b = bind(ui, row.src);
  const ctl = BUILD[row.type]({ ui, deps: env.deps, row, b, preview: env.preview });
  const wide = WIDE.has(row.type);
  const dk = descKey(row);
  const h4 = el(
    doc,
    'h4',
    {},
    flat ? el(doc, 'span', { class: 'tag' }, t(tabKey(row.tab))) : null,
    flat ? flatLabel(ui, row) : t(labelKey(row)),
  );
  const root = el(
    doc,
    'div',
    { class: 'pnx-ui-srowset', 'data-id': row.id, 'data-wide': wide },
    el(doc, 'div', {}, h4, dk ? el(doc, 'p', {}, t(dk)) : null),
  );
  const view: RowView = {
    row,
    el: root,
    ctl,
    b,
    sync: () => {
      ctl.sync?.();
      root.toggleAttribute('data-mod', isModified(row, b));
    },
  };
  if (!wide) root.append(el(doc, 'div', { class: 'ctl' }, ctl.el));
  const rst = el(
    doc,
    'button',
    { type: 'button', class: 'pnx-ui-rst', 'data-tip': t('ui.settings.resetTip') },
    icon(doc, 'reset'),
  );
  rst.addEventListener('click', () => env.reset(view));
  root.append(row.noreset ? el(doc, 'span') : rst);
  if (wide) {
    ctl.el.classList.add('wide');
    root.append(ctl.el);
  }
  root.toggleAttribute('data-mod', isModified(row, b));
  return view;
}
