// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

interface Op {
  tag: ' ' | '-' | '+';
  text: string;
}

/** Lengths of the longest common suffixes: `table[i][j]` is for the lines from `i` and `j` on. */
function lcsTable(a: string[], b: string[]): (i: number, j: number) => number {
  const table: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  const cell = (i: number, j: number): number => table[i]?.[j] ?? 0;
  for (let i = a.length - 1; i >= 0; i -= 1)
    for (let j = b.length - 1; j >= 0; j -= 1) {
      const row = table[i];
      if (row !== undefined)
        row[j] = a[i] === b[j] ? cell(i + 1, j + 1) + 1 : Math.max(cell(i + 1, j), cell(i, j + 1));
    }
  return cell;
}

function diffOps(a: string[], b: string[]): Op[] {
  const cell = lcsTable(a, b);
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      ops.push({ tag: ' ', text: a[i] ?? '' });
      i += 1;
      j += 1;
    } else if (j < b.length && (i === a.length || cell(i, j + 1) > cell(i + 1, j))) {
      ops.push({ tag: '+', text: b[j] ?? '' });
      j += 1;
    } else {
      ops.push({ tag: '-', text: a[i] ?? '' });
      i += 1;
    }
  }
  return ops;
}

/** A line diff (longest common subsequence) with `-` and `+` lines and a little context. Files are small. */
export function lineDiff(before: string, after: string, context = 2): string[] {
  const ops = diffOps(before.split('\n'), after.split('\n'));
  const keep = ops.map(
    (op, k) =>
      op.tag !== ' ' ||
      ops.slice(Math.max(0, k - context), k + context + 1).some((o) => o.tag !== ' '),
  );
  return ops.flatMap((op, k) => (keep[k] ? [`${op.tag} ${op.text}`] : []));
}
