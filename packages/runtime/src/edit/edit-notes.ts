// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import { type EditQueue, type EditStatus, createEditQueue } from '../logic/edit';
import type { EditJob, EditResult } from '../logic/edit';
import type { Ctx } from '../notes/ctx';
import type { Dev } from './dev';
import type { DraftStore } from './edit-draft';

interface NotesEditorPorts {
  readonly ctx: Pick<Ctx, 'env' | 't' | 'session' | 'toast' | 'data'>;
  readonly dev: Dev;
  readonly area: HTMLTextAreaElement;
  readonly draft: DraftStore;
  /** Whether notes editing is on; a slow load of an earlier slide must not fill the area. */
  readonly editing: () => boolean;
  readonly onStatus: (status: EditStatus) => void;
}

/** Loading and saving of the notes of the current slide. */
export interface NotesEditor {
  readonly queue: EditQueue;
  /** Keeps the textarea content as a draft and queues it for saving. */
  save(): void;
  /** Loads the source notes of the current slide into the textarea, or the kept draft. */
  load(): Promise<void>;
}

/** Offers a reload when the file changed on disk, since saving would overwrite that change. */
function announceConflict({ env, t, toast }: Pick<Ctx, 'env' | 't' | 'toast'>): void {
  toast.show(
    t('edit.conflict'),
    { label: t('toast.reload'), run: () => env.win.location.reload() },
    NOTES.marks.undoMs,
  );
}

/** Loading, saving and draft handling of the notes text of the current slide. */
export function createNotesEditor(p: NotesEditorPorts): NotesEditor {
  const { env, t, session, toast, data } = p.ctx;
  const { area, draft } = p;
  let prior = '';
  const slideId = (): string => data.slides[session.nav().slide]?.id ?? '';

  const save = (): void => {
    const id = slideId();
    draft.set(id, area.value);
    queue.change({ slideId: id, field: 'notes', patch: { text: area.value } });
  };
  const announceSaved = (job: EditJob): void => {
    const was = prior;
    draft.set(job.slideId, null);
    prior = job.patch.text ?? '';
    toast.show(
      t('edit.savedToast', { n: session.nav().slide + 1 }),
      {
        label: t('notes.undo'),
        run: () => {
          area.value = was;
          save();
          toast.show(t('edit.undone'));
        },
      },
      NOTES.marks.undoMs,
    );
  };
  const queue = createEditQueue({
    clock: env.clock,
    send: (job, base) => p.dev.send(job, base),
    onStatus: (s, res: EditResult | null, job) => {
      p.onStatus(s);
      if (s === 'saved' && job?.field === 'notes') announceSaved(job);
      else if (s === 'conflict') announceConflict(p.ctx);
      else if (s === 'failed' && res && !res.ok && res.kind === 'auth') toast.show(t('edit.auth'));
    },
  });
  const restoreDraft = (id: string, kept: string, loaded: string): void => {
    area.value = kept;
    toast.show(t('edit.restored'), {
      label: t('edit.discard'),
      run: () => {
        draft.set(id, null);
        area.value = loaded;
        prior = loaded;
      },
    });
  };
  const load = async (): Promise<void> => {
    const id = slideId();
    area.value = '';
    area.placeholder = t('edit.loading');
    const src = await p.dev.read(id, 'notes');
    if (!p.editing() || id !== slideId()) return;
    area.placeholder = t('edit.empty');
    const loaded = src?.text ?? '';
    prior = loaded;
    area.value = loaded;
    if (src) queue.seed(id, 'notes', src.hash);
    const kept = draft.get(id);
    if (kept !== null && kept !== loaded) restoreDraft(id, kept, loaded);
    area.focus();
  };
  return { queue, save, load };
}
