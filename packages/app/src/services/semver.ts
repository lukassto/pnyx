// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Compares two versions of the form x.y.z with an optional suffix. Returns -1, 0 or 1. A suffix sorts below none. */
export function compareVersions(a: string, b: string): number {
  const parse = (v: string): { n: number[]; pre: string } => {
    const [core = '', ...rest] = v.replace(/^v/, '').split('-');
    return { n: core.split('.').map((x) => Number.parseInt(x, 10) || 0), pre: rest.join('-') };
  };
  const [x, y] = [parse(a), parse(b)];
  for (let i = 0; i < 3; i += 1) {
    const d = (x.n[i] ?? 0) - (y.n[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  if (x.pre === y.pre) return 0;
  if (x.pre === '') return 1;
  if (y.pre === '') return -1;
  return x.pre < y.pre ? -1 : 1;
}
