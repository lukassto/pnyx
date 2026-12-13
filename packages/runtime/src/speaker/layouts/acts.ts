// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { btn, el, ibtn, icon } from '../kit/dom';
import { seg } from '../kit/controls';
import type { IconName } from '../kit/icon-data';
import type { Ui } from '../ui';
import type { SavedScope } from './adapt';
import type { Core } from './core';
import type { Edits } from './edit';
import { type Entry, type Scope, filePath, usedAgo } from './logic';

/** What the parts of the layouts interface share. */
export interface Lx {
  readonly ui: Ui;
  readonly core: Core;
  readonly edits: Edits;
}

/** The icon of a scope. */
export const SCOPE_ICON: Readonly<Record<Scope, IconName>> = {
  user: 'person',
  project: 'folder',
  other: 'link',
  preset: 'layout',
};

/** An icon with the name and the explanation of a scope as its tooltip. */
export function scopeIcon(x: Lx, scope: Scope, cls: string): HTMLElement {
  const { doc, t } = x.ui;
  return el(
    doc,
    'span',
    { class: cls, 'data-tip': t(`ui.lw.scope.${scope}`), 'data-sub': t(`ui.lw.scope.${scope}Sub`) },
    icon(doc, SCOPE_ICON[scope]),
  );
}

/** How long ago a saved layout was used, in lower case, after its scope: `Mine, used today`. */
export function scopeUsed(x: Lx, e: Entry): string {
  const { t } = x.ui;
  const a = usedAgo(e.meta?.used ?? null, x.core.p.now());
  return t('ui.lw.scopeUsed', {
    scope: t(`ui.lw.scope.${e.scope}`),
    used: t(`ui.lw.usedLow.${a.k}`, { n: a.n }),
  });
}

/** The Save as form in a popover: name, scope and the file it becomes. */
export function saveAsPop(x: Lx, anchor: Element): void {
  const { ui, core, edits } = x;
  const { doc, t, prefs } = ui;
  let scope: SavedScope = prefs.get('layoutScope');
  const b = core.base();
  const nameIn = el(doc, 'input', {
    type: 'text',
    value: b ? t('ui.lw.copyName', { name: core.nameOf(b) }) : t('ui.lw.myLayout'),
  });
  const path = el(doc, 'div', { class: 'path' });
  const upd = (): void => {
    path.textContent = filePath(scope, nameIn.value || 'layout');
  };
  const go = (): void => {
    pop.close();
    prefs.set('layoutScope', scope);
    edits.saveNew(nameIn.value, scope);
  };
  nameIn.addEventListener('input', upd);
  nameIn.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') go();
  });
  const sc = seg<SavedScope>(
    doc,
    [
      ['user', t('ui.lw.scope.user')],
      ['project', t('ui.lw.scope.project')],
    ],
    scope,
    (v) => {
      scope = v;
      upd();
    },
  );
  const box = el(
    doc,
    'div',
    { class: 'pnx-ui-savef' },
    el(doc, 'b', {}, t('ui.lw.saveAsTitle')),
    nameIn,
    el(doc, 'div', { class: 'row' }, sc.el),
    path,
    el(doc, 'div', { class: 'pnx-ui-hint' }, t('ui.lw.saveAsHint')),
    el(
      doc,
      'div',
      { class: 'end' },
      btn(doc, 'ghost', t('ui.lw.cancel'), () => pop.close()),
      btn(doc, 'pri', t('ui.lw.save'), go),
    ),
  );
  const pop = ui.pops.open(anchor, box, { align: 'start' });
  upd();
  ui.env.win.requestAnimationFrame(() => {
    nameIn.focus();
    nameIn.select();
  });
}

/** The buttons for the current layout: save, save as, revert or reset, as its state allows. */
export function actBtns(x: Lx): HTMLElement[] {
  const { ui, core, edits } = x;
  const { doc, t } = ui;
  const b = core.base();
  const saveAs = (e: MouseEvent): void => {
    saveAsPop(x, e.currentTarget as Element);
  };
  if (!b)
    return [
      btn(doc, 'pri', t('ui.lw.saveAsNew'), saveAs),
      ibtn(doc, 'reset', t('ui.lw.resetTip'), () => core.reset()),
    ];
  if (!core.isDirty())
    return [ibtn(doc, 'plus', t('ui.lw.saveAsTip'), saveAs, { 'data-sub': t('ui.lw.saveAsSub') })];
  const out =
    b.kind === 'mine'
      ? [
          btn(doc, 'pri', t('ui.lw.save'), () => edits.saveOver()),
          ibtn(doc, 'plus', t('ui.lw.saveAsTip'), saveAs),
        ]
      : [btn(doc, 'pri', t('ui.lw.saveAsNew'), saveAs)];
  out.push(
    ibtn(doc, 'reset', t('ui.lw.revertTip', { name: core.nameOf(b) }), () => core.revert(), {
      'data-sub': t('ui.lw.revertSub'),
    }),
  );
  return out;
}
