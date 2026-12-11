// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';

const D = APP_DEFAULTS.connect.diff;

interface Op {
  readonly kind: ' ' | '+' | '-';
  readonly text: string;
}

/** The table of common suffix lengths: `table[i][j]` for the lines from `i` and `j` on. */
function suffixTable(a: readonly string[], b: readonly string[]): Uint32Array {
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      table[i * width + j] =
        a[i] === b[j]
          ? (table[(i + 1) * width + j + 1] ?? 0) + 1
          : Math.max(table[(i + 1) * width + j] ?? 0, table[i * width + j + 1] ?? 0);
  return table;
}

/** The longest-common-subsequence edit script of two short line lists. */
function script(a: readonly string[], b: readonly string[]): Op[] {
  const width = b.length + 1;
  const table = suffixTable(a, b);
  const at = (i: number, j: number): number => table[i * width + j] ?? 0;
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    const left = a[i];
    const right = b[j];
    if (left !== undefined && left === right) {
      ops.push({ kind: ' ', text: left });
      i++;
      j++;
    } else if (left !== undefined && (right === undefined || at(i + 1, j) >= at(i, j + 1))) {
      ops.push({ kind: '-', text: left });
      i++;
    } else if (right !== undefined) {
      ops.push({ kind: '+', text: right });
      j++;
    }
  }
  return ops;
}

const marked = (kind: Op['kind'], lines: readonly string[]): Op[] =>
  lines.map((text) => ({ kind, text }));

/** The lines that differ with the unchanged lines on both ends cut off, as an edit script. */
function edits(a: readonly string[], b: readonly string[]): Op[] {
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  )
    tail++;
  const midA = a.slice(head, a.length - tail);
  const midB = b.slice(head, b.length - tail);
  const middle =
    midA.length * midB.length > D.maxCells
      ? [...marked('-', midA), ...marked('+', midB)]
      : script(midA, midB);
  return [...marked(' ', a.slice(0, head)), ...middle, ...marked(' ', a.slice(a.length - tail))];
}

/**
 * A line diff of two texts for a person to read: removed lines start with `-`, added lines with
 * `+`, and a few unchanged lines around each change give the place. Identical texts give no lines.
 * A very large change is shown whole instead of being compared.
 */
export function lineDiff(before: string, after: string): string[] {
  const split = (text: string): string[] =>
    text === '' ? [] : text.replace(/\n$/, '').split('\n');
  const ops = edits(split(before), split(after));
  const keep = new Set<number>();
  ops.forEach((op, index) => {
    if (op.kind === ' ') return;
    for (let k = index - D.context; k <= index + D.context; k++) keep.add(k);
  });
  const out: string[] = [];
  let last = -2;
  ops.forEach((op, index) => {
    if (!keep.has(index)) return;
    if (index !== last + 1 && out.length > 0) out.push(D.gap);
    out.push(`${op.kind} ${op.text}`);
    last = index;
  });
  return out;
}
