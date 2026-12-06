// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { type EditQueue, createEditQueue } from '../logic/edit';
import type { Ctx } from '../notes/ctx';
import type { Preview } from '../notes/preview';
import type { Dev } from './dev';
import { createNewSlideForm } from './edit-new-slide';

/** Editing of slide text blocks and the new-slide form. */
export interface SlideEdit {
  dirty(): boolean;
  /** Turn slide text editing off, for example when the slide changes. */
  stop(): void;
}

const TEXT_BLOCKS = 'h1, h2, h3, h4, h5, h6, p, li';

const isEditableBlock = (el: HTMLElement): boolean =>
  el.children.length === 0 && el.closest('.pnx-watermark') === null && el.textContent.trim() !== '';

interface BlockDeps {
  readonly ctx: Pick<Ctx, 'env' | 't' | 'toast'>;
  readonly dev: Dev;
  readonly slideId: () => string;
}

/** Makes one text block editable and returns its save queue. A refused edit puts the old text back. */
function makeBlockEditable(el: HTMLElement, d: BlockDeps): EditQueue {
  const { env, t, toast } = d.ctx;
  let before = el.textContent;
  const q = createEditQueue({
    clock: env.clock,
    send: async (job, base) => {
      const res = await d.dev.send(job, base);
      if (res.ok) before = job.patch.after ?? before;
      else if (res.kind === 'invalid') {
        el.textContent = before;
        toast.show(t('edit.textRejected'));
      }
      return res;
    },
    onStatus: (s) => {
      if (s === 'saved') toast.show(t('edit.textSaved'));
    },
  });
  el.setAttribute('contenteditable', 'plaintext-only');
  el.addEventListener('input', () =>
    q.change({ slideId: d.slideId(), field: 'text', patch: { before, after: el.textContent } }),
  );
  el.addEventListener('blur', () => void q.flush());
  return q;
}

/**
 * Slide text editing (plain text, one block at a time) and the "New slide after this" form. A
 * block is editable only when it has no child elements, because then its text is also its source.
 * The server replaces exactly the text the block showed; when it cannot find it, the page says so
 * and puts the old text back.
 */
export function createSlideEdit(ctx: Ctx, dev: Dev, preview: Preview): SlideEdit {
  const { env, t, session, toast, data, layout } = ctx;
  const { doc } = env;
  const queues = new Map<HTMLElement, EditQueue>();
  let on = false;
  const slideId = (): string => data.slides[session.nav().slide]?.id ?? '';

  const toggle = h(
    doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-small', 'aria-pressed': 'false' },
    t('edit.textMode'),
  );
  const { title, add } = createNewSlideForm({ doc, t, toast, dev, slideId });
  layout.panes.notes.append(h(doc, 'div', { class: 'pnx-editbar' }, toggle, title, add));

  const attach = (el: HTMLElement): void => {
    queues.set(el, makeBlockEditable(el, { ctx, dev, slideId }));
  };
  const stop = (): void => {
    on = false;
    toggle.setAttribute('aria-pressed', 'false');
    for (const [el, q] of queues) {
      void q.flush();
      el.removeAttribute('contenteditable');
    }
    queues.clear();
  };
  toggle.addEventListener('click', () => {
    if (on) return stop();
    on = true;
    toggle.setAttribute('aria-pressed', 'true');
    preview.stage.querySelectorAll<HTMLElement>(TEXT_BLOCKS).forEach((el) => {
      if (isEditableBlock(el)) attach(el);
    });
  });
  return { dirty: () => [...queues.values()].some((q) => q.dirty()), stop };
}
