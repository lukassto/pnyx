// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Key } from './types';

/** A single line being typed, with the caret position. */
export interface LineState {
  buf: string;
  pos: number;
  err: string | null;
}

export const newLine = (text = ''): LineState => ({ buf: text, pos: text.length, err: null });

/** True for a key that types text. Paste may deliver several characters at once. */
export const isPrintable = (k: Key): boolean =>
  k.ch !== undefined && k.ch.length >= 1 && k.ch >= ' ' && k.ctrl !== true && k.meta !== true;

const ctrlKey = (k: Key, name: string): boolean => k.ctrl === true && k.name === name;

/** Moves the cursor for arrows, Home/End and Ctrl+A/E. Returns false for any other key. */
function moveCursor(o: LineState, k: Key, name: string | undefined): boolean {
  if (name === 'left') o.pos = Math.max(0, o.pos - 1);
  else if (name === 'right') o.pos = Math.min(o.buf.length, o.pos + 1);
  else if (name === 'home' || ctrlKey(k, 'a')) o.pos = 0;
  else if (name === 'end' || ctrlKey(k, 'e')) o.pos = o.buf.length;
  else return false;
  return true;
}

/** Shared single-line editing: arrows, Home/End, Backspace, Delete, Ctrl+A/E/U and typing. */
export function editLine(o: LineState, k: Key, name: string | undefined): void {
  const b = o.buf;
  if (moveCursor(o, k, name)) return;
  if (name === 'backspace') {
    if (o.pos > 0) {
      o.buf = b.slice(0, o.pos - 1) + b.slice(o.pos);
      o.pos--;
    }
  } else if (name === 'delete') o.buf = b.slice(0, o.pos) + b.slice(o.pos + 1);
  else if (ctrlKey(k, 'u')) {
    o.buf = '';
    o.pos = 0;
  } else if (isPrintable(k)) {
    const ch = k.ch ?? '';
    o.buf = b.slice(0, o.pos) + ch + b.slice(o.pos);
    o.pos += ch.length;
  }
}
