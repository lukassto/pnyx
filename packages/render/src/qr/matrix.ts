// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { penalty } from './penalty';
import { ALIGNMENT, LEVEL_BITS, sizeOf } from './tables';
import type { Level } from './tables';

/** Rows of modules, true for dark. */
export type Grid = boolean[][];

function setCell(grid: Grid, x: number, y: number, value: boolean): void {
  const row = grid[y];
  if (row !== undefined) row[x] = value;
}

const masks: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

const square = <T>(size: number, value: T): T[][] =>
  Array.from({ length: size }, () => Array.from<T>({ length: size }).fill(value));

/** Alignment pattern centres, without the three that would overlap a finder pattern. */
function alignmentCentres(version: number): (readonly [number, number])[] {
  const centres = ALIGNMENT[version - 1] ?? [];
  const last = centres.length - 1;
  return centres.flatMap((cy, i) =>
    centres.flatMap((cx, j) =>
      (i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)
        ? []
        : [[cx, cy] as const],
    ),
  );
}

/** Draws the fixed patterns and returns the grid and the map of function modules. */
function frame(version: number): { grid: Grid; fixed: Grid } {
  const size = sizeOf(version);
  const grid = square(size, false);
  const fixed = square(size, false);
  // Finder and alignment patterns overlap the edge and each other, so out of range cells are dropped.
  const set = (x: number, y: number, dark: boolean): void => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    setCell(grid, x, y, dark);
    setCell(fixed, x, y, true);
  };
  for (let i = 0; i < size; i += 1) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ] as const)
    for (let dy = -4; dy <= 4; dy += 1)
      for (let dx = -4; dx <= 4; dx += 1) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, ring !== 2 && ring !== 4);
      }
  for (const [cx, cy] of alignmentCentres(version))
    for (let dy = -2; dy <= 2; dy += 1)
      for (let dx = -2; dx <= 2; dx += 1)
        set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  // The 9 and 8 cell strips reserve the format information next to the finder patterns.
  for (let i = 0; i < 9; i += 1) {
    set(8, i, false);
    set(i, 8, false);
  }
  for (let i = 0; i < 8; i += 1) {
    set(size - 1 - i, 8, false);
    set(8, size - 1 - i, false);
  }
  set(8, size - 8, true);
  if (version >= 7) {
    for (let i = 0; i < 18; i += 1) {
      set(size - 11 + (i % 3), Math.floor(i / 3), false);
      set(Math.floor(i / 3), size - 11 + (i % 3), false);
    }
  }
  return { grid, fixed };
}

function placeData(grid: Grid, fixed: Grid, codewords: readonly number[]): void {
  const size = grid.length;
  let index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    // The vertical timing pattern in column 6 is skipped entirely.
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1)
      for (let k = 0; k < 2; k += 1) {
        const x = right - k;
        const y = ((right + 1) & 2) === 0 ? size - 1 - step : step;
        if (fixed[y]?.[x] === true) continue;
        const word = codewords[index >>> 3] ?? 0;
        setCell(grid, x, y, ((word >>> (7 - (index & 7))) & 1) === 1);
        index += 1;
      }
  }
}

function drawInfo(grid: Grid, version: number, level: Level, mask: number): void {
  const size = grid.length;
  const put = (x: number, y: number, dark: boolean): void => {
    setCell(grid, x, y, dark);
  };
  const data = (LEVEL_BITS[level] << 3) | mask;
  let rest = data;
  for (let i = 0; i < 10; i += 1) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
  const bits = ((data << 10) | rest) ^ 0x5412;
  const bit = (i: number): boolean => ((bits >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i += 1) put(8, i, bit(i));
  put(8, 7, bit(6));
  put(8, 8, bit(7));
  put(7, 8, bit(8));
  for (let i = 9; i < 15; i += 1) put(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i += 1) put(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i += 1) put(8, size - 15 + i, bit(i));
  if (version < 7) return;
  let v = version;
  for (let i = 0; i < 12; i += 1) v = (v << 1) ^ ((v >>> 11) * 0x1f25);
  const vbits = (version << 12) | v;
  for (let i = 0; i < 18; i += 1) {
    const dark = ((vbits >>> i) & 1) === 1;
    put(size - 11 + (i % 3), Math.floor(i / 3), dark);
    put(Math.floor(i / 3), size - 11 + (i % 3), dark);
  }
}

/** Builds the module grid of a QR code for the given codewords, choosing the best mask. */
export function buildMatrix(
  version: number,
  level: Level,
  codewords: readonly number[],
  forcedMask?: number,
): Grid {
  const { grid, fixed } = frame(version);
  placeData(grid, fixed, codewords);
  let best: Grid | undefined;
  let bestScore = Infinity;
  masks.forEach((rule, mask) => {
    if (forcedMask !== undefined && forcedMask !== mask) return;
    const candidate = grid.map((row, y) =>
      row.map((dark, x) => (fixed[y]?.[x] === true ? dark : dark !== rule(x, y))),
    );
    drawInfo(candidate, version, level, mask);
    const score = penalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  });
  return best ?? grid;
}
