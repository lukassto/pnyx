// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import type { MarkDraft } from '../logic/session-types';
import { type Mark, visibleMarks } from '../logic/state';
import type { Ctx } from './ctx';

export interface MarkActions {
  add(slide: number, draft: MarkDraft): string | null;
  remove(id: string): void;
  /** Delete every mark, of one slide or of all, with one undo for the lot. */
  clear(slide?: number): void;
}

const draftOf = (m: Mark): MarkDraft => ({
  kind: m.kind,
  a: [m.x, m.y],
  b: [m.x2, m.y2],
  n: m.n,
  text: m.text,
  ref: m.ref,
  done: m.done,
});

/** Every change to a mark gets a toast, and a delete offers undo that brings back the same number. */
export function createMarkActions(ctx: Ctx): MarkActions {
  const { session, toast, t } = ctx;
  const undo = { label: t('notes.undo') };
  return {
    add: (slide, draft) => {
      const id = session.addMark(slide, draft);
      const n = id === null ? 0 : (session.state().marks[id]?.n ?? 0);
      if (id !== null)
        toast.show(
          t('mark.added', { n }),
          { ...undo, run: () => void session.removeMark(id) },
          NOTES.marks.undoMs,
        );
      return id;
    },
    remove: (id) => {
      const m = session.state().marks[id];
      if (!m || !session.removeMark(id)) return;
      toast.show(
        t('mark.deleted', { n: m.n }),
        { ...undo, run: () => void session.addMark(m.slide, draftOf(m)) },
        NOTES.marks.undoMs,
      );
    },
    clear: (slide) => {
      const all = visibleMarks(session.state(), slide);
      if (all.length === 0) return;
      for (const m of all) session.removeMark(m.id);
      toast.show(
        t('marks.cleared', { n: all.length }),
        { ...undo, run: () => all.forEach((m) => void session.addMark(m.slide, draftOf(m))) },
        NOTES.marks.undoMs,
      );
    },
  };
}
