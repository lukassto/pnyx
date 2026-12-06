// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { isPrintable } from './edit-line';
import type { Key } from './types';

/** Several lines being typed. Invariant: `lines` is never empty and `row`, `col` point into it. */
export interface MultiState {
  lines: string[];
  row: number;
  col: number;
}

export function newMulti(text: string): MultiState {
  const lines = text === '' ? [''] : text.split('\n');
  const row = lines.length - 1;
  return { lines, row, col: (lines[row] ?? '').length };
}

export const multiText = (m: MultiState): string => m.lines.join('\n').replace(/\s+$/, '');

function newline(m: MultiState): void {
  const line = m.lines[m.row] ?? '';
  m.lines[m.row] = line.slice(0, m.col);
  m.lines.splice(m.row + 1, 0, line.slice(m.col));
  m.row++;
  m.col = 0;
}

function move(m: MultiState, name: string): void {
  const line = m.lines[m.row] ?? '';
  // Vertical moves keep the column but never past the end of a shorter line.
  const clampCol = (): void => void (m.col = Math.min(m.col, (m.lines[m.row] ?? '').length));
  if (name === 'left') {
    if (m.col > 0) m.col--;
    else if (m.row > 0) {
      m.row--;
      m.col = (m.lines[m.row] ?? '').length;
    }
  } else if (name === 'right') {
    if (m.col < line.length) m.col++;
    else if (m.row < m.lines.length - 1) {
      m.row++;
      m.col = 0;
    }
  } else if (name === 'up' && m.row > 0) {
    m.row--;
    clampCol();
  } else if (name === 'down' && m.row < m.lines.length - 1) {
    m.row++;
    clampCol();
  }
}

function erase(m: MultiState, name: string): void {
  const line = m.lines[m.row] ?? '';
  if (name === 'delete') m.lines[m.row] = line.slice(0, m.col) + line.slice(m.col + 1);
  else if (m.col > 0) {
    m.lines[m.row] = line.slice(0, m.col - 1) + line.slice(m.col);
    m.col--;
  } else if (m.row > 0) {
    const prev = m.lines[m.row - 1] ?? '';
    m.lines[m.row - 1] = prev + line;
    m.lines.splice(m.row, 1);
    m.row--;
    m.col = prev.length;
  }
}

/** A plain Enter submits unless the line ends in a backslash, which becomes a line break instead. */
function plainEnter(m: MultiState): 'submit' | undefined {
  const line = m.lines[m.row] ?? '';
  if (m.col !== line.length || !line.endsWith('\\')) return 'submit';
  m.lines[m.row] = line.slice(0, -1);
  m.col = m.lines[m.row]?.length ?? 0;
  newline(m);
  return undefined;
}

const ARROWS = new Set(['left', 'right', 'up', 'down']);

/** Home, End, Ctrl+A/U and typing inside the current line. */
function editInLine(m: MultiState, k: Key, name: string | undefined): void {
  const line = m.lines[m.row] ?? '';
  if (name === 'home' || (k.ctrl === true && k.name === 'a')) m.col = 0;
  else if (name === 'end') m.col = line.length;
  else if (k.ctrl === true && k.name === 'u') {
    m.lines[m.row] = line.slice(m.col);
    m.col = 0;
  } else if (isPrintable(k)) {
    const ch = k.ch ?? '';
    m.lines[m.row] = line.slice(0, m.col) + ch + line.slice(m.col);
    m.col += ch.length;
  }
}

/**
 * Editing keys of the text box. Returns 'submit' for a plain Enter, which a trailing backslash
 * turns into a new line. Ctrl+J, Alt+Enter and pasted line breaks (name `enter`) add a line.
 */
export function editMulti(m: MultiState, k: Key, name: string | undefined): 'submit' | undefined {
  if (name === 'return' && k.shift !== true && k.meta !== true) return plainEnter(m);
  if (name === 'enter' || name === 'return') newline(m);
  else if (name !== undefined && ARROWS.has(name)) move(m, name);
  else if (name === 'backspace' || name === 'delete') erase(m, name);
  else editInLine(m, k, name);
  return undefined;
}
