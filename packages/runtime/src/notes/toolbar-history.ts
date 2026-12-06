// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import { h } from '../dom/h';
import { visibleStrokes } from '../logic/state';
import type { Ctx } from './ctx';
import { toolbarButton } from './toolbar-button';

export interface HistoryActions {
  readonly el: HTMLElement;
  undo(): void;
  redo(): void;
  clear(): void;
}

/** Undo, redo and clear for the current slide. Clear offers an undo in its toast. */
export function createHistoryActions(ctx: Ctx): HistoryActions {
  const { env, t, session, toast } = ctx;
  const slide = (): number => session.nav().slide;
  const undo = (): void => {
    toast.show(t(session.undo(slide()) ? 'toast.undone' : 'toast.nothingToUndo'));
  };
  const redo = (): void => {
    toast.show(t(session.redo(slide()) ? 'toast.redone' : 'toast.nothingToRedo'));
  };
  const clear = (): void => {
    const n = slide();
    const strokes = visibleStrokes(session.state(), n);
    session.clear(n);
    const restore = (): void => {
      for (const s of strokes) session.addStroke(n, s.tool, s.color, s.pts);
    };
    toast.show(
      t('toast.cleared', { n: n + 1 }),
      { label: t('notes.undo'), run: restore },
      NOTES.marks.undoMs,
    );
  };
  const el = h(
    env.doc,
    'span',
    { class: 'pnx-tools-end' },
    toolbarButton(env, 'pnx-btn pnx-ib', 'undo', t('notes.undo'), undo, false),
    toolbarButton(env, 'pnx-btn pnx-ib', 'redo', t('notes.redo'), redo, false),
    toolbarButton(env, 'pnx-btn pnx-ib', 'clear', t('notes.clear'), clear, false),
  );
  return { el, undo, redo, clear };
}
