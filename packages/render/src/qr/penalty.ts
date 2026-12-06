// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Grid } from './matrix';

const FINDER = /00001011101|10111010000/g;

function runs(line: readonly boolean[]): number {
  let score = 0;
  let length = 1;
  for (let i = 1; i <= line.length; i += 1) {
    if (i < line.length && line[i] === line[i - 1]) length += 1;
    else {
      if (length >= 5) score += 3 + (length - 5);
      length = 1;
    }
  }
  return score;
}

const finders = (line: readonly boolean[]): number =>
  (line
    .map((dark) => (dark ? '1' : '0'))
    .join('')
    .match(FINDER)?.length ?? 0) * 40;

/** The four mask penalty rules of the QR standard, lower is better. */
export function penalty(grid: Grid): number {
  const size = grid.length;
  let score = 0;
  let dark = 0;
  for (let y = 0; y < size; y += 1) {
    const row = grid[y] ?? [];
    const column = grid.map((r) => r[y] === true);
    score += runs(row) + runs(column) + finders(row) + finders(column);
    for (let x = 0; x < size; x += 1) {
      if (row[x] === true) dark += 1;
      const below = grid[y + 1];
      if (below !== undefined && x + 1 < size) {
        const same = row[x] === row[x + 1] && row[x] === below[x] && row[x] === below[x + 1];
        if (same) score += 3;
      }
    }
  }
  const total = size * size;
  score += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
  return score;
}
