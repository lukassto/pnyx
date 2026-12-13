// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Look } from './look';
import type { Blackout, Mark, Stroke, SyncState } from './state';
import type { TimerState } from './timer';

type Kind =
  | 'hello'
  | 'beat'
  | 'nav'
  | 'blackout'
  | 'timer'
  | 'demo'
  | 'motion'
  | 'stroke'
  | 'mark'
  | 'del'
  | 'clear'
  | 'ptr'
  | 'cur'
  | 'draft'
  | 'look'
  | 'live'
  | 'state';

/** Envelope plus payload. Fields are validated one by one, unknown fields are dropped. */
interface Envelope {
  readonly v: 1;
  readonly d: string;
  readonly id: string;
  readonly n: number;
  readonly l: number;
  readonly k: Kind;
}

export type Message = Envelope &
  (
    | { k: 'hello' }
    | { k: 'beat'; fp: string }
    | { k: 'nav'; slide: number; step: number; tEl: number }
    | { k: 'blackout'; mode: Blackout }
    | { k: 'timer'; timer: TimerState }
    | { k: 'demo'; open: boolean }
    /** Pauses or resumes the motion of the slides. Pages that predate it drop the unknown kind. */
    | { k: 'motion'; paused: boolean }
    | { k: 'stroke'; stroke: Stroke }
    | { k: 'mark'; mark: Mark }
    | { k: 'del'; of: 'stroke' | 'mark'; target: string }
    | { k: 'clear'; slide: number }
    | { k: 'ptr'; on: boolean; x: number; y: number; slide: number }
    | { k: 'cur'; on: boolean; x: number; y: number; slide: number }
    | { k: 'look'; look: Look }
    | {
        k: 'draft';
        on: boolean;
        kind: 'pin' | 'box';
        slide: number;
        x: number;
        y: number;
        x2: number;
        y2: number;
      }
    | {
        k: 'live';
        slide: number;
        tool: 'pen' | 'highlighter';
        color: number;
        /** Index of the first point pair in `pts` within the whole stroke, 0 starts a new stroke. */
        at: number;
        pts: readonly number[];
      }
    | { k: 'state'; state: SyncState }
  );

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const int = (x: unknown, lo: number, hi: number): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi ? x : null;
const num = (x: unknown, lo: number, hi: number): number | null =>
  typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? x : null;
const str = (x: unknown, max: number): string | null =>
  typeof x === 'string' && x.length > 0 && x.length <= max ? x : null;
const MAX_MS = 1e13;
/** A string that may be empty. Control characters are rejected so text stays on one line. */
const plain = (x: unknown, max: number): string | null =>
  typeof x === 'string' &&
  x.length <= max &&
  !Array.from({ length: x.length }, (_, i) => x.charCodeAt(i)).some((c) => c < 32)
    ? x
    : null;

export function validPts(x: unknown, allowEmpty = false): number[] | null {
  if (
    !Array.isArray(x) ||
    (x.length === 0 && !allowEmpty) ||
    x.length > DEFAULTS.maxStrokePoints * 2 ||
    x.length % 2 !== 0
  )
    return null;
  const out: number[] = [];
  for (const v of x) {
    const n = num(v, 0, 1);
    if (n === null) return null;
    out.push(n);
  }
  return out;
}

const tool = (x: unknown): 'pen' | 'highlighter' | null =>
  x === 'pen' || x === 'highlighter' ? x : null;

export function validStroke(x: unknown): Stroke | null {
  if (!isObj(x)) return null;
  const id = str(x.id, DEFAULTS.maxIdChars);
  const slide = int(x.slide, 0, DEFAULTS.maxSlides);
  const t = tool(x.tool);
  const color = int(x.color, 0, DEFAULTS.penSlots - 1);
  const pts = validPts(x.pts);
  const l = int(x.l, 0, Number.MAX_SAFE_INTEGER);
  if (id === null || slide === null || t === null || color === null || pts === null || l === null)
    return null;
  return { id, slide, tool: t, color, pts, l };
}

/** The unit-square coordinates of a mark, or null when one is out of range. */
function corners(x: Record<string, unknown>) {
  const [px, py, px2, py2] = [num(x.x, 0, 1), num(x.y, 0, 1), num(x.x2, 0, 1), num(x.y2, 0, 1)];
  return px === null || py === null || px2 === null || py2 === null
    ? null
    : { x: px, y: py, x2: px2, y2: py2 };
}

/** The optional number, text and reference of a mark, or null when one of them is invalid. */
function markExtras(x: Record<string, unknown>) {
  const n = x.n === undefined ? 0 : int(x.n, 0, DEFAULTS.marks.maxNumber);
  const text = x.text === undefined ? '' : plain(x.text, DEFAULTS.marks.maxTextChars);
  const ref = x.ref === undefined ? '' : plain(x.ref, DEFAULTS.marks.maxRefChars);
  const doneOk = x.done === undefined || typeof x.done === 'boolean';
  return n === null || text === null || ref === null || !doneOk ? null : { n, text, ref };
}

export function validMark(x: unknown): Mark | null {
  if (!isObj(x) || (x.kind !== 'pin' && x.kind !== 'box')) return null;
  const id = str(x.id, DEFAULTS.maxIdChars);
  const slide = int(x.slide, 0, DEFAULTS.maxSlides);
  const l = int(x.l, 0, Number.MAX_SAFE_INTEGER);
  const at = corners(x);
  if (id === null || slide === null || l === null || at === null) return null;
  const extras = markExtras(x);
  if (extras === null) return null;
  return {
    id,
    slide,
    kind: x.kind,
    ...at,
    ...extras,
    done: x.done === true,
    l,
  };
}

export function validTimer(x: unknown): TimerState | null {
  if (!isObj(x) || typeof x.running !== 'boolean') return null;
  const baseMs = num(x.baseMs, 0, MAX_MS);
  const since = num(x.since, 0, MAX_MS);
  return baseMs === null || since === null ? null : { running: x.running, baseMs, since };
}

export const VALID = { int, num, str, isObj, MAX_MS, tool };
