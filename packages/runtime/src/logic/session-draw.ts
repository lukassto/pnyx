// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { type OwnEntry, type Undone, takeLast } from './history';
import { nextNumber } from './marks';
import type { Message } from './protocol';
import { type Envelope, createEphemeralOps } from './session-ephemeral';
import { createTimerOps } from './session-timer';
import type { MarkDraft, Session, SpeakerOps } from './session-types';
import { type Mark, type SyncState, visibleMarks, visibleStrokes } from './state';
import { validMark } from './protocol';
import { finishStroke, hitStroke } from './strokes';

/** What the drawing operations need from their session. */
export interface DrawCtx {
  state(): SyncState;
  write(build: (e: Envelope) => Message): Message;
  nid(): string;
  sendEphemeral(build: (e: Envelope) => Message): void;
  now(): number;
}

type Ops = Pick<
  Session,
  'addStroke' | 'addMark' | 'editMark' | 'removeMark' | 'restoreMarks' | 'erase' | 'undo' | 'redo'
>;

interface History {
  readonly own: OwnEntry[];
  readonly redo: Undone[];
}

type Pen = 'pen' | 'highlighter';

function putStroke(
  c: DrawCtx,
  h: History,
  slide: number,
  tool: Pen,
  color: number,
  flat: readonly number[],
): void {
  if (visibleStrokes(c.state(), slide).length >= DEFAULTS.maxStrokesPerSlide) return;
  const sid = c.nid();
  c.write((e) => ({
    ...e,
    k: 'stroke',
    stroke: { id: sid, slide, tool, color, pts: finishStroke(flat), l: e.l },
  }));
  h.own.push({ of: 'stroke', target: sid, slide });
}

function putMark(c: DrawCtx, h: History, slide: number, d: MarkDraft): string | null {
  const st = c.state();
  if (visibleMarks(st, slide).length >= DEFAULTS.maxMarksPerSlide) return null;
  const mid = c.nid();
  const n = d.n ?? nextNumber(visibleMarks(st));
  c.write((e) => ({
    ...e,
    k: 'mark',
    mark: {
      id: mid,
      slide,
      kind: d.kind,
      x: d.a[0],
      y: d.a[1],
      x2: d.b[0],
      y2: d.b[1],
      n,
      text: d.text ?? '',
      done: d.done ?? false,
      ref: d.ref ?? '',
      l: e.l,
    },
  }));
  h.own.push({ of: 'mark', target: mid, slide });
  return mid;
}

/** What redo needs to draw an own entry again, or null when the entry is gone. */
function redoRecord(st: SyncState, item: OwnEntry): Undone | null {
  const { slide } = item;
  const stroke = item.of === 'stroke' ? st.strokes[item.target] : undefined;
  if (stroke)
    return { of: 'stroke', slide, tool: stroke.tool, color: stroke.color, pts: stroke.pts };
  const mark = item.of === 'mark' ? st.marks[item.target] : undefined;
  if (!mark) return null;
  return {
    of: 'mark',
    slide,
    mark: {
      kind: mark.kind,
      a: [mark.x, mark.y],
      b: [mark.x2, mark.y2],
      n: mark.n,
      text: mark.text,
      ref: mark.ref,
      done: mark.done,
    },
  };
}

function undoLast(c: DrawCtx, h: History, slide: number): boolean {
  const st = c.state();
  const item = takeLast(h.own, (x) => x.slide === slide && st.dead[x.target] !== true);
  if (!item) return false;
  const record = redoRecord(st, item);
  if (record) h.redo.push(record);
  c.write((e) => ({ ...e, k: 'del', of: item.of, target: item.target }));
  return true;
}

function redoLast(c: DrawCtx, h: History, slide: number): boolean {
  const item = takeLast(h.redo, (x) => x.slide === slide);
  if (!item) return false;
  if (item.of === 'stroke') putStroke(c, h, slide, item.tool, item.color, item.pts);
  else putMark(c, h, slide, item.mark);
  return true;
}

const isLive = (c: DrawCtx, id: string): boolean =>
  c.state().marks[id] !== undefined && c.state().dead[id] !== true;

/** Strokes, marks, erase, undo and redo for one session. Redo is dropped by any new drawing. */
function createStrokeAndMarkOps(c: DrawCtx): Ops {
  const h: History = { own: [], redo: [] };
  const writeMark = (mark: Mark): void =>
    void c.write((e) => ({ ...e, k: 'mark', mark: { ...mark, l: e.l } }));
  return {
    addStroke: (slide, tool, color, flat) => {
      h.redo.length = 0;
      putStroke(c, h, slide, tool, color, flat);
    },
    addMark: (slide, d) => {
      h.redo.length = 0;
      return putMark(c, h, slide, d);
    },
    editMark: (id, patch) => {
      const m = c.state().marks[id];
      if (!m || !isLive(c, id)) return false;
      writeMark({
        ...m,
        text: (patch.text ?? m.text).slice(0, DEFAULTS.marks.maxTextChars),
        done: patch.done ?? m.done,
      });
      return true;
    },
    removeMark: (id) => {
      if (!isLive(c, id)) return false;
      c.write((e) => ({ ...e, k: 'del', of: 'mark', target: id }));
      return true;
    },
    restoreMarks: (marks) => {
      for (const m of marks) if (c.state().dead[m.id] !== true && validMark(m)) writeMark(m);
    },
    erase: (slide, x, y) => {
      const hit = visibleStrokes(c.state(), slide).filter((s) => hitStroke(s.pts, x, y));
      for (const s of hit) c.write((e) => ({ ...e, k: 'del', of: 'stroke', target: s.id }));
      return hit.length;
    },
    undo: (slide) => undoLast(c, h, slide),
    redo: (slide) => redoLast(c, h, slide),
  };
}

/**
 * Everything only the speaker page does: drawing, marks, pointer, look and live strokes, timer
 * and clear. The deck page passes none of it, so its bundle carries none of it.
 */
export function createDrawOps(c: DrawCtx): SpeakerOps {
  return {
    ...createStrokeAndMarkOps(c),
    ...createEphemeralOps(c.sendEphemeral),
    ...createTimerOps(c),
  };
}
