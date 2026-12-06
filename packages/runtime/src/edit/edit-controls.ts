// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import { h } from '../dom/h';
import type { EditStatus } from '../logic/edit';
import { clockText } from '../logic/clock-text';

/** The elements of notes editing. */
export interface EditControls {
  readonly area: HTMLTextAreaElement;
  readonly status: HTMLElement;
  readonly retry: HTMLButtonElement;
  readonly toggle: HTMLButtonElement;
}

/** The textarea, the save status, the retry link and the edit toggle. Nothing is attached yet. */
export function createEditControls(doc: Document, t: Translate): EditControls {
  return {
    area: h(doc, 'textarea', {
      class: 'pnx-notes-edit',
      'aria-label': t('edit.notesLabel'),
      spellcheck: 'true',
    }),
    status: h(doc, 'span', { class: 'pnx-save', role: 'status' }),
    retry: h(doc, 'button', { type: 'button', class: 'pnx-link', hidden: true }, t('edit.retry')),
    toggle: h(
      doc,
      'button',
      { type: 'button', class: 'pnx-btn pnx-small pnx-edit-toggle', 'aria-pressed': 'false' },
      t('edit.toggle'),
    ),
  };
}

/** The status line text for a queue state; `savedAt` is the clock time shown after a save. */
export function statusText(t: Translate, status: EditStatus, savedAt: number): string {
  switch (status) {
    case 'idle':
      return '';
    case 'dirty':
    case 'saving':
      return t('edit.saving');
    case 'saved':
      return t('edit.saved', { time: clockText(savedAt) });
    case 'failed':
      return t('edit.failed');
    case 'conflict':
      return t('edit.conflict');
  }
}
