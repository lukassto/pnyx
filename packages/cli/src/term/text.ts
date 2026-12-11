// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { term } from '../messages/term';
import { visibleLength } from './style';

/**
 * Breaks plain text at spaces into lines of at most `width` columns. A word longer than the width,
 * such as a path, is cut into pieces, so no line ever wraps in the terminal.
 */
export function wrap(text: string, width: number): string[] {
  const max = Math.max(8, width);
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const pieces = Array.from(word);
    let rest = word;
    while (Array.from(rest).length > max) {
      if (line !== '') lines.push(line);
      line = '';
      lines.push(pieces.splice(0, max).join(''));
      rest = pieces.join('');
    }
    if (line !== '' && visibleLength(line) + 1 + visibleLength(rest) > max) {
      lines.push(line);
      line = rest;
    } else line = line === '' ? rest : `${line} ${rest}`;
  }
  return line === '' ? lines : [...lines, line];
}

/** A run time the way people read it: 412ms, 1.2s, 2m 05s. */
export function elapsed(ms: number): string {
  const whole = Math.max(0, Math.round(ms));
  if (whole < 1000) return term('elapsedMs', { ms: whole });
  if (whole < 60_000) return term('elapsedS', { s: (whole / 1000).toFixed(1) });
  const s = Math.floor(whole / 1000);
  return term('elapsedM', { m: Math.floor(s / 60), s: String(s % 60).padStart(2, '0') });
}

/** The time of day as HH:MM:SS in local time, for the events of the dev screen. */
export function clockTime(ms: number): string {
  const d = new Date(ms);
  return [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
