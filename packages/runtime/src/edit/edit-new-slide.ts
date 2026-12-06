// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Translate } from '../dom/data';
import { h } from '../dom/h';
import type { Toaster } from '../dom/toast';
import type { Dev } from './dev';

interface NewSlidePorts {
  readonly doc: Document;
  readonly t: Translate;
  readonly toast: Toaster;
  readonly dev: Dev;
  /** The slide the new one goes after. */
  readonly slideId: () => string;
}

/** The title box and button that add a slide after the current one. */
export function createNewSlideForm(p: NewSlidePorts): {
  title: HTMLInputElement;
  add: HTMLButtonElement;
} {
  const { doc, t, toast } = p;
  const title = h(doc, 'input', {
    type: 'text',
    class: 'pnx-idea',
    placeholder: t('edit.newTitle'),
    'aria-label': t('edit.newTitle'),
    maxlength: 120,
  });
  const add = h(doc, 'button', { type: 'button', class: 'pnx-btn pnx-small' }, t('edit.newSlide'));
  const create = async (): Promise<void> => {
    const text = title.value.trim();
    if (text === '') return void title.focus();
    const res = await p.dev.send(
      { slideId: p.slideId(), field: 'new-slide', patch: { title: text } },
      null,
    );
    if (res.ok) title.value = '';
    toast.show(
      t(res.ok ? 'edit.slideAdded' : res.kind === 'auth' ? 'edit.auth' : 'edit.failed'),
      undefined,
      DEFAULTS.toastMs,
    );
  };
  add.addEventListener('click', () => void create());
  title.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') void create();
  });
  return { title, add };
}
