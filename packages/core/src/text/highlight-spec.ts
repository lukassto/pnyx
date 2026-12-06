// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

/** One inclusive range of line numbers. */
export type LineRange = readonly [from: number, to: number];

/** A parsed highlight spec: one group of line ranges per build step, or the reason it is invalid. */
export type HighlightSpec =
  | { readonly ok: true; readonly groups: readonly (readonly LineRange[])[] }
  | { readonly ok: false; readonly reason: string };

const PART = /^(\d{1,3})(?:-(\d{1,3}))?$/;

/**
 * Reads a step spec such as `1-3|5|7-9`. A `|` starts the next step, a `,` joins parts of one
 * step (`1,3|5`). Every step needs at least one line and ranges must run upwards.
 */
export function parseHighlightSpec(spec: string): HighlightSpec {
  const max = DEFAULTS.visuals.maxHighlightSteps;
  const groups: LineRange[][] = [];
  for (const step of spec.split('|')) {
    const ranges: LineRange[] = [];
    for (const part of step.split(',')) {
      const match = PART.exec(part.trim());
      if (match === null) return { ok: false, reason: `"${part.trim()}" is not a line or range` };
      const from = Number(match[1]);
      const to = match[2] === undefined ? from : Number(match[2]);
      if (from < 1 || to < from)
        return { ok: false, reason: `"${part.trim()}" is not an upward range of lines from 1` };
      ranges.push([from, to]);
    }
    groups.push(ranges);
  }
  if (groups.length > max)
    return { ok: false, reason: `${groups.length} steps, the limit is ${max}` };
  return { ok: true, groups };
}

/** The highest line number a spec names. */
export const highestLine = (groups: readonly (readonly LineRange[])[]): number =>
  Math.max(0, ...groups.flatMap((ranges) => ranges.map(([, to]) => to)));

/** The 1-based steps (groups) that a line belongs to. */
export const stepsOfLine = (groups: readonly (readonly LineRange[])[], line: number): number[] =>
  groups.flatMap((ranges, index) =>
    ranges.some(([from, to]) => line >= from && line <= to) ? [index + 1] : [],
  );
