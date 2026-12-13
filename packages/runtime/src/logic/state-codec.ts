// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { VALID, validMark, validStroke, validTimer } from './protocol';
import { initialState } from './state';
import type { Blackout, NavValue, Reg, SyncState } from './state';

const { int, num, str, isObj, MAX_MS } = VALID;
const MAX_L = Number.MAX_SAFE_INTEGER;
const MODES: readonly string[] = ['none', 'black', 'white'];

const isMode = (v: unknown): v is Blackout => typeof v === 'string' && MODES.includes(v);

function reg<T>(x: unknown, value: (v: unknown) => T | null): Reg<T> | null {
  if (!isObj(x)) return null;
  const v = value(x.v);
  const l = int(x.l, 0, MAX_L);
  const from = str(x.from, DEFAULTS.maxIdChars);
  return v === null || l === null || from === null ? null : { v, l, from };
}

export const navValue = (x: unknown): NavValue | null => {
  if (!isObj(x)) return null;
  const slide = int(x.slide, 0, DEFAULTS.maxSlides);
  const step = int(x.step, 0, 999);
  const tEl = num(x.tEl, 0, MAX_MS);
  return slide === null || step === null || tEl === null ? null : { slide, step, tEl };
};

function table<T extends { id: string }>(
  x: unknown,
  one: (v: unknown) => T | null,
): Record<string, T> | null {
  if (!isObj(x)) return null;
  const out: Record<string, T> = {};
  const entries = Object.entries(x);
  if (entries.length > DEFAULTS.maxSlides * DEFAULTS.maxStrokesPerSlide) return null;
  for (const [key, raw] of entries) {
    const item = one(raw);
    if (item?.id !== key) return null;
    out[key] = item;
  }
  return out;
}

function deadSet(x: Record<string, unknown>): Record<string, true> | null {
  const out: Record<string, true> = {};
  for (const [k, v] of Object.entries(x)) {
    if (v !== true || k.length > DEFAULTS.maxIdChars) return null;
    out[k] = true;
  }
  return out;
}

/** The clear stamp per slide, or null when a slide key or a stamp is out of range. */
function validClears(x: Record<string, unknown>): Record<string, number> | null {
  const clears: Record<string, number> = {};
  for (const [k, v] of Object.entries(x)) {
    const l = int(v, 0, MAX_L);
    if (l === null || int(Number(k), 0, DEFAULTS.maxSlides) === null) return null;
    clears[k] = l;
  }
  return clears;
}

export function validState(x: unknown): SyncState | null {
  if (!isObj(x) || !isObj(x.clears)) return null;
  const nav = reg(x.nav, navValue);
  const blackout = reg<Blackout>(x.blackout, (v) => (isMode(v) ? v : null));
  const timer = reg(x.timer, validTimer);
  // A state from a page that predates the demo flag has none: the demo is closed.
  const demo =
    x.demo === undefined
      ? initialState(0).demo
      : reg(x.demo, (v) => (typeof v === 'boolean' ? v : null));
  // A state from a page without the motion pause has none: the motion runs.
  const motion =
    x.motion === undefined
      ? initialState(0).motion
      : reg(x.motion, (v) => (typeof v === 'boolean' ? v : null));
  const strokes = table(x.strokes, validStroke);
  const marks = table(x.marks, validMark);
  const clears = validClears(x.clears);
  const dead = isObj(x.dead) ? deadSet(x.dead) : null;
  if (!nav || !blackout || !timer || !demo || !motion || !strokes || !marks || !clears || !dead)
    return null;
  return { nav, blackout, timer, demo, motion, strokes, marks, clears, dead };
}
