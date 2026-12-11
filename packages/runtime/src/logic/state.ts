// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type TimerState, initialTimer } from './timer';

/** Last-writer-wins register ordered by (lamport, writer id). */
export interface Reg<T> {
  readonly v: T;
  readonly l: number;
  readonly from: string;
}

export interface NavValue {
  readonly slide: number;
  readonly step: number;
  /** Timer elapsed in ms when this position was entered, for the per-slide clock. */
  readonly tEl: number;
}

export type Blackout = 'none' | 'black' | 'white';

/** One pen or highlighter stroke. */
export interface Stroke {
  readonly id: string;
  readonly slide: number;
  readonly tool: 'pen' | 'highlighter';
  readonly color: number;
  readonly pts: readonly number[];
  readonly l: number;
}

/** A numbered pin or box placed by the speaker. */
export interface Mark {
  readonly id: string;
  readonly slide: number;
  readonly kind: 'pin' | 'box';
  readonly x: number;
  readonly y: number;
  readonly x2: number;
  readonly y2: number;
  /** The number shown on the pin, the list row and the export. Stable until the mark is deleted. */
  readonly n: number;
  readonly text: string;
  readonly done: boolean;
  /** What the mark points at, for example a heading, so an agent can find it without the picture. */
  readonly ref: string;
  readonly l: number;
}

/** The replicated state: last-writer-wins registers and grow-only tables. */
export interface SyncState {
  readonly nav: Reg<NavValue>;
  readonly blackout: Reg<Blackout>;
  readonly timer: Reg<TimerState>;
  /** Whether the demo of the slide on show is open on the deck page. */
  readonly demo: Reg<boolean>;
  /** Whether the presenter paused the motion of the slides. Older pages leave it out. */
  readonly motion: Reg<boolean>;
  /** Grow-only sets plus a grow-only set of removed ids, so merges commute. */
  readonly strokes: Readonly<Record<string, Stroke>>;
  readonly marks: Readonly<Record<string, Mark>>;
  /** Per slide: strokes and marks with a lamport at or below this value are cleared. */
  readonly clears: Readonly<Record<string, number>>;
  readonly dead: Readonly<Record<string, true>>;
}

/** The writer name of the starting state, before any page has written. */
export const BOOT = 'boot';

/** The state of a page that has seen nothing yet. */
export const initialState = (now: number): SyncState => ({
  nav: { v: { slide: 0, step: 0, tEl: 0 }, l: 0, from: BOOT },
  blackout: { v: 'none', l: 0, from: BOOT },
  timer: { v: initialTimer(now), l: 0, from: BOOT },
  demo: { v: false, l: 0, from: BOOT },
  motion: { v: false, l: 0, from: BOOT },
  strokes: {},
  marks: {},
  clears: {},
  dead: {},
});

function mergeReg<T>(a: Reg<T>, b: Reg<T>): Reg<T> {
  if (a.l !== b.l) return a.l > b.l ? a : b;
  if (a.from !== b.from) return a.from > b.from ? a : b;
  return JSON.stringify(a.v) >= JSON.stringify(b.v) ? a : b;
}

interface Item {
  readonly l: number;
  readonly pts?: readonly number[];
}

function pick<T extends Item>(a: T, b: T): T {
  if (a.l !== b.l) return a.l > b.l ? a : b;
  // Same id and lamport only happens with a faulty peer. Compare the content so the choice is the same everywhere.
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}

function mergeSet<T extends Item>(
  a: Readonly<Record<string, T>>,
  b: Readonly<Record<string, T>>,
): Record<string, T> {
  const out: Record<string, T> = { ...a };
  for (const [id, item] of Object.entries(b)) {
    const mine = out[id];
    out[id] = mine === undefined ? item : pick(mine, item);
  }
  return out;
}

/** Joins two sync states so that both sides converge, newer entries win. */
export function mergeState(a: SyncState, b: SyncState): SyncState {
  const clears: Record<string, number> = { ...a.clears };
  for (const [k, v] of Object.entries(b.clears)) clears[k] = Math.max(clears[k] ?? 0, v);
  return {
    nav: mergeReg(a.nav, b.nav),
    blackout: mergeReg(a.blackout, b.blackout),
    timer: mergeReg(a.timer, b.timer),
    demo: mergeReg(a.demo, b.demo),
    motion: mergeReg(a.motion, b.motion),
    strokes: mergeSet(a.strokes, b.strokes),
    marks: mergeSet(a.marks, b.marks),
    clears,
    dead: { ...a.dead, ...b.dead },
  };
}

const visible = (
  item: Item & { readonly id: string; readonly slide: number },
  s: SyncState,
): boolean => s.dead[item.id] !== true && item.l > (s.clears[item.slide] ?? 0);

export const visibleStrokes = (s: SyncState, slide: number): Stroke[] =>
  Object.values(s.strokes)
    .filter((x) => x.slide === slide && visible(x, s))
    .sort((p, q) => p.l - q.l || (p.id < q.id ? -1 : 1));

/** Marks are working notes: clearing a slide's drawings never removes them, only a delete does. */
export const visibleMarks = (s: SyncState, slide?: number): Mark[] =>
  Object.values(s.marks)
    .filter((x) => (slide === undefined || x.slide === slide) && s.dead[x.id] !== true)
    .sort((p, q) => p.n - q.n || p.l - q.l || (p.id < q.id ? -1 : 1));

/**
 * Cheap digest of a state. Heartbeats carry it, so a peer that sees a different digest knows the
 * two pages diverged (a message was lost) and sends its state, which merges to the same result.
 */
export function fingerprint(s: SyncState): string {
  const n = (o: object): number => Object.keys(o).length;
  const clears = Object.values(s.clears).reduce((a, b) => a + b, 0);
  // Editing a mark keeps its id, so the sum of the versions tells two pages apart.
  const edits = Object.values(s.marks).reduce((a, m) => a + m.l, 0);
  return [
    s.nav.l,
    s.nav.from,
    s.blackout.l,
    s.timer.l,
    s.demo.l,
    s.motion.l,
    n(s.strokes),
    n(s.marks),
    n(s.dead),
    clears,
    edits,
  ].join('.');
}
