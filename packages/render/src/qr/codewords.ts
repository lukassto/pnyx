// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { reedSolomon } from './galois';
import { BLOCKS, byteCapacity, dataCodewords, MAX_VERSION } from './tables';
import type { Level } from './tables';

/** The chosen version and error correction level of a code. */
export interface Plan {
  readonly version: number;
  readonly level: Level;
}

/** The smallest version that holds `length` bytes, preferring level M and falling back to L. */
export function choosePlan(length: number): Plan | undefined {
  for (const level of ['M', 'L'] as const)
    for (let version = 1; version <= MAX_VERSION; version += 1)
      if (byteCapacity(version, level) >= length) return { version, level };
  return undefined;
}

function dataBits(bytes: Uint8Array, plan: Plan): number[] {
  const bits: number[] = [];
  const push = (value: number, count: number): void => {
    for (let i = count - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4);
  push(bytes.length, plan.version >= 10 ? 16 : 8);
  for (const byte of bytes) push(byte, 8);
  const capacity = dataCodewords(plan.version, plan.level) * 8;
  push(0, Math.min(4, capacity - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) push(pad, 8);
  return bits;
}

/** Cuts the data codewords into the blocks of the version, group by group. */
function splitBlocks(
  words: readonly number[],
  groups: readonly (readonly [number, number])[],
): number[][] {
  const blocks: number[][] = [];
  let offset = 0;
  for (const [count, size] of groups)
    for (let i = 0; i < count; i += 1) {
      blocks.push(words.slice(offset, offset + size));
      offset += size;
    }
  return blocks;
}

/** Data and error correction codewords of all blocks, interleaved in transmission order. */
export function buildCodewords(bytes: Uint8Array, plan: Plan): number[] {
  const bits = dataBits(bytes, plan);
  const words: number[] = [];
  for (let i = 0; i < bits.length; i += 8)
    words.push(bits.slice(i, i + 8).reduce((acc, bit) => (acc << 1) | bit, 0));
  const spec = BLOCKS[plan.level][plan.version - 1];
  if (spec === undefined) return [];
  const blocks = splitBlocks(words, spec.groups);
  const checks = blocks.map((block) => reedSolomon(block, spec.ec));
  const out: number[] = [];
  const longest = Math.max(...blocks.map((block) => block.length));
  for (let i = 0; i < longest; i += 1)
    for (const block of blocks) if (i < block.length) out.push(block[i] ?? 0);
  for (let i = 0; i < spec.ec; i += 1) for (const check of checks) out.push(check[i] ?? 0);
  return out;
}
