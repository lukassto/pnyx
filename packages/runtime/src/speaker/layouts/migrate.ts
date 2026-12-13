// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { btn, el, icon } from '../kit/dom';
import type { Lx } from './acts';

/** Write the layouts kept in this browser to files, and say how it went. Nothing is lost on failure. */
export function migrateNow(x: Lx): void {
  const { ui, core } = x;
  void core.store.migrate().then(({ saved, failed }) => {
    if (saved) ui.toast(ui.t('ui.lw.files.migrated', { n: saved }));
    if (failed) ui.toast(ui.t('ui.lw.files.migrateFailed', { n: failed }));
  });
}

/** The note above the cards while layouts of this browser wait to become files; null when none do. */
export function migrateBanner(x: Lx): HTMLElement | null {
  const { ui, core } = x;
  const { doc, t } = ui;
  const n = core.store.pending().length;
  if (!n) return null;
  return el(
    doc,
    'div',
    { class: 'pnx-ui-lw-now pnx-ui-lw-files' },
    el(doc, 'span', { class: 'ic' }, icon(doc, 'file')),
    el(
      doc,
      'div',
      { class: 'tx' },
      el(doc, 'b', {}, t('ui.lw.files.pending', { n })),
      el(doc, 'p', {}, t('ui.lw.files.pendingSub')),
    ),
    el(
      doc,
      'div',
      { class: 'acts' },
      btn(doc, 'pri', t('ui.lw.files.migrate'), () => migrateNow(x)),
    ),
  );
}
