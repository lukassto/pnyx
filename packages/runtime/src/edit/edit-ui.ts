// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createDraftStore } from './edit-draft';
import { createEditControls, statusText } from './edit-controls';
import { createNotesEditor } from './edit-notes';
import type { EditQueue } from '../logic/edit';
import type { Ctx } from '../notes/ctx';
import type { Dev } from './dev';
import type { DevHost } from '../notes/host';

/** The notes editing controls and their state. */
export interface EditUi {
  /** Switch notes editing on or off (Shift+E, double click on the notes). */
  toggle(): void;
  readonly editing: () => boolean;
  /** The current slide changed: flush and load the notes of the new one. */
  slideChanged(): void;
  dirty(): boolean;
  readonly queue: EditQueue;
}

/**
 * Edit the notes of the current slide in place. The text is plain Markdown in a textarea, saved
 * after 800 ms of quiet and on blur. Every keystroke is also kept in a local draft until the
 * server confirms it, so a reload, a failed request or a conflict never loses text.
 */
export function createEditUi(ctx: Ctx, dev: Dev, host: DevHost): EditUi {
  const { env, t, session, data, layout } = ctx;
  let on = false;
  const { area, status, retry, toggle } = createEditControls(env.doc, t);
  layout.slots.fontbar.prepend(status, retry, toggle);
  const markDirty = (): void => {
    env.doc.documentElement.toggleAttribute(
      'data-pnx-dirty',
      editor.queue.dirty() || env.doc.activeElement === area,
    );
  };
  const editor = createNotesEditor({
    ctx,
    dev,
    area,
    draft: createDraftStore(env.storage, data.deckId),
    editing: () => on,
    onStatus: (s) => {
      status.textContent = statusText(t, s, env.clock.now());
      status.setAttribute('data-state', s);
      retry.hidden = s !== 'failed';
      markDirty();
    },
  });
  const { queue } = editor;
  const showArea = (): void => {
    host.notes.replaceChildren(area);
    void editor.load();
  };
  const toggleEdit = (): void => {
    on = !on;
    toggle.setAttribute('aria-pressed', String(on));
    toggle.textContent = t(on ? 'edit.done' : 'edit.toggle');
    layout.root.toggleAttribute('data-editing', on);
    if (on) showArea();
    else {
      void queue.flush();
      host.renderNotes(session.nav().slide);
    }
  };
  toggle.addEventListener('click', toggleEdit);
  retry.addEventListener('click', () => void queue.retry());
  area.addEventListener('input', editor.save);
  area.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') toggleEdit();
  });
  area.addEventListener('blur', () => void queue.flush().then(markDirty));
  area.addEventListener('focus', markDirty);
  host.notes.addEventListener('dblclick', () => !on && toggleEdit());
  return {
    toggle: toggleEdit,
    editing: () => on,
    queue,
    dirty: () => queue.dirty(),
    slideChanged: () => {
      if (!on) return;
      void queue.flush();
      showArea();
    },
  };
}
