// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import { h } from '../dom/h';
import type { Ctx } from './ctx';
import type { Rows } from './settings-rows';
import { resetOps } from './settings-reset';
import { transferRow } from './settings-transfer';

export interface SyncSection {
  readonly el: HTMLElement;
  /** Show the current link status and transports. */
  refresh(text: string): void;
}

/** The sync section with its status line and the reconnect button. */
export function syncSection(ctx: Ctx, rows: Rows, reconnect: () => void): SyncSection {
  const { doc } = ctx.env;
  const status = h(doc, 'span', { class: 'pnx-sync-info' });
  const button = h(
    doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-small' },
    ctx.t('set.reconnect'),
  );
  button.addEventListener('click', reconnect);
  return {
    el: rows.section(ctx.t('set.sync'), h(doc, 'div', { class: 'pnx-srow' }, status, button)),
    refresh: (text) => void (status.textContent = text),
  };
}

/** The closed "files" section with import and export of settings. */
export function filesSection(ctx: Ctx): HTMLElement {
  const { doc } = ctx.env;
  return h(
    doc,
    'details',
    { class: 'pnx-more pnx-files' },
    h(doc, 'summary', {}, ctx.t('set.files')),
    transferRow(ctx),
  );
}

/** The footer links: keyboard help, replay hints and reset everything, with undo. */
export function settingsFooter(ctx: Ctx, showKeys: () => void): HTMLElement {
  const { doc } = ctx.env;
  const { t, toast } = ctx;
  const ops = resetOps(ctx.settings);
  const keys = h(doc, 'button', { type: 'button', class: 'pnx-link' }, t('set.keys'));
  const replay = h(doc, 'button', { type: 'button', class: 'pnx-link' }, t('set.replayHints'));
  const resetAll = h(
    doc,
    'button',
    { type: 'button', class: 'pnx-link pnx-danger' },
    t('set.resetAll'),
  );
  keys.addEventListener('click', showKeys);
  replay.addEventListener('click', () => {
    ctx.hints.clear();
    toast.show(t('toast.hintsReplay'));
  });
  resetAll.addEventListener('click', () => {
    const before = ops.resetAll();
    toast.show(
      t('toast.resetAll'),
      { label: t('notes.undo'), run: () => ops.restore(before) },
      NOTES.marks.undoMs,
    );
  });
  return h(doc, 'div', { class: 'pnx-sfoot' }, keys, replay, resetAll);
}
