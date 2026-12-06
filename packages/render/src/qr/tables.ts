// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Error correction level: low or medium. */
export type Level = 'L' | 'M';

/** Error correction per block, then the block groups as [count, data codewords]. Versions 1 to 10. */
interface Spec {
  readonly ec: number;
  readonly groups: readonly (readonly [number, number])[];
}

/** Block layout per level and version. */
export const BLOCKS: Readonly<Record<Level, readonly Spec[]>> = {
  L: [
    { ec: 7, groups: [[1, 19]] },
    { ec: 10, groups: [[1, 34]] },
    { ec: 15, groups: [[1, 55]] },
    { ec: 20, groups: [[1, 80]] },
    { ec: 26, groups: [[1, 108]] },
    { ec: 18, groups: [[2, 68]] },
    { ec: 20, groups: [[2, 78]] },
    { ec: 24, groups: [[2, 97]] },
    { ec: 30, groups: [[2, 116]] },
    {
      ec: 18,
      groups: [
        [2, 68],
        [2, 69],
      ],
    },
  ],
  M: [
    { ec: 10, groups: [[1, 16]] },
    { ec: 16, groups: [[1, 28]] },
    { ec: 26, groups: [[1, 44]] },
    { ec: 18, groups: [[2, 32]] },
    { ec: 24, groups: [[2, 43]] },
    { ec: 16, groups: [[4, 27]] },
    { ec: 18, groups: [[4, 31]] },
    {
      ec: 22,
      groups: [
        [2, 38],
        [2, 39],
      ],
    },
    {
      ec: 22,
      groups: [
        [3, 36],
        [2, 37],
      ],
    },
    {
      ec: 26,
      groups: [
        [4, 43],
        [1, 44],
      ],
    },
  ],
};

/** Largest QR version this encoder builds. */
export const MAX_VERSION = 10;

/** Centres of the alignment patterns by version. */
export const ALIGNMENT: readonly (readonly number[])[] = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];

/** Format information bits for the error correction level. */
export const LEVEL_BITS: Readonly<Record<Level, number>> = { L: 1, M: 0 };

/** Modules per side of a version. */
export const sizeOf = (version: number): number => 17 + 4 * version;

/** Data codewords of a version and level. */
export function dataCodewords(version: number, level: Level): number {
  const spec = BLOCKS[level][version - 1];
  return spec === undefined ? 0 : spec.groups.reduce((sum, [count, size]) => sum + count * size, 0);
}

/** Largest payload in bytes in byte mode. */
export function byteCapacity(version: number, level: Level): number {
  const countBits = version >= 10 ? 16 : 8;
  return Math.floor((dataCodewords(version, level) * 8 - 4 - countBits) / 8);
}
