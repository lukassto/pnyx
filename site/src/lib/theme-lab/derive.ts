import { parseColor } from '@pnyx/render';
import type { Theme } from '@pnyx/core';

type Colors = Theme['colors'];

const hex = (n: number): string => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');

/** Mixes two colours, `amount` of `b` into `a`, as an opaque hex string. Returns `a` when one does not parse. */
function mix(a: string, b: string, amount: number): string {
  const x = parseColor(a);
  const y = parseColor(b);
  if (x === undefined || y === undefined) return a;
  const channel = (p: number, q: number): string => hex(p + (q - p) * amount);
  return `#${channel(x.r, y.r)}${channel(x.g, y.g)}${channel(x.b, y.b)}`;
}

/** Colours that follow from the six edited ones, and which edited colours they depend on. */
const DERIVED: readonly (readonly [keyof Colors, readonly (keyof Colors)[], (c: Colors) => string])[] = [
  ['bgAlt', ['bg', 'surface'], (c) => mix(c.bg, c.surface, 0.5)],
  ['dim', ['muted', 'bg'], (c) => mix(c.muted, c.bg, 0.4)],
  ['line', ['bg', 'ink', 'surface'], (c) => mix(c.surface, c.ink, 0.12)],
];

/**
 * Applies edited colours to a theme's colours and recomputes the derived ones whose inputs changed.
 * An untouched theme keeps its hand-tuned values exactly.
 */
export function deriveColors(base: Colors, edits: Partial<Colors>): Colors {
  const merged: Colors = { ...base, ...edits };
  for (const [key, inputs, compute] of DERIVED)
    if (inputs.some((input) => merged[input] !== base[input])) merged[key] = compute(merged);
  return merged;
}
