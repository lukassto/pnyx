// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

/** A stroke is a flat array of normalised coordinates [x0, y0, x1, y1, ...], each in 0..1. */
export type Flat = readonly number[];

const round = (n: number, d: number): number => {
  const f = 10 ** d;
  return Math.round(n * f) / f;
};

const clamp01 = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);

function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Ramer-Douglas-Peucker on a flat point list. Iterative, so long strokes cannot overflow the stack. */
export function simplify(flat: Flat, epsilon: number = DEFAULTS.strokeEpsilon): number[] {
  const n = Math.floor(flat.length / 2);
  if (n <= 2) return flat.slice(0, n * 2);
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;
  const stack: [number, number][] = [[0, n - 1]];
  for (let top = stack.pop(); top !== undefined; top = stack.pop()) {
    const [a, b] = top;
    let worst = -1;
    let worstDist = epsilon;
    for (let i = a + 1; i < b; i++) {
      const d = segDist(
        flat[i * 2]!,
        flat[i * 2 + 1]!,
        flat[a * 2]!,
        flat[a * 2 + 1]!,
        flat[b * 2]!,
        flat[b * 2 + 1]!,
      );
      if (d > worstDist) {
        worst = i;
        worstDist = d;
      }
    }
    if (worst >= 0) {
      keep[worst] = 1;
      stack.push([a, worst], [worst, b]);
    }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i] === 1) out.push(flat[i * 2]!, flat[i * 2 + 1]!);
  return out;
}

/**
 * Moving average over `radius` neighbours on each side, so a shaky hand draws a calmer line. The
 * first and last point stay where they are, and near the ends the window shrinks to what fits.
 */
export function smooth(flat: Flat, radius: number): number[] {
  const n = Math.floor(flat.length / 2);
  if (radius <= 0 || n < 3) return flat.slice(0, n * 2);
  const out: number[] = [flat[0]!, flat[1]!];
  for (let i = 1; i < n - 1; i++) {
    const r = Math.min(radius, i, n - 1 - i);
    let x = 0;
    let y = 0;
    for (let j = i - r; j <= i + r; j++) {
      x += flat[j * 2]!;
      y += flat[j * 2 + 1]!;
    }
    out.push(x / (2 * r + 1), y / (2 * r + 1));
  }
  out.push(flat[(n - 1) * 2]!, flat[(n - 1) * 2 + 1]!);
  return out;
}

/** Clamp, quantise, simplify and cap the number of points. Always returns at least one point pair. */
export function finishStroke(flat: Flat, max: number = DEFAULTS.maxStrokePoints): number[] {
  const clean = flat.map((v) => round(clamp01(v), DEFAULTS.strokeDecimals));
  let eps: number = DEFAULTS.strokeEpsilon;
  let out = simplify(clean, eps);
  while (out.length / 2 > max) {
    eps *= 1.6;
    out = simplify(clean, eps);
  }
  return out.length >= 2 ? out : [0, 0];
}

/** SVG path through the points using midpoint quadratic curves, scaled to w x h. */
export function strokePath(flat: Flat, w: number, h: number): string {
  const n = Math.floor(flat.length / 2);
  if (n === 0) return '';
  const f = (i: number, axis: 0 | 1): string =>
    round(flat[i * 2 + axis]! * (axis === 0 ? w : h), 1).toString();
  if (n === 1) return `M${f(0, 0)} ${f(0, 1)}l0.01 0`;
  let d = `M${f(0, 0)} ${f(0, 1)}`;
  for (let i = 1; i < n - 1; i++) {
    const mx = round(((flat[i * 2]! + flat[i * 2 + 2]!) / 2) * w, 1);
    const my = round(((flat[i * 2 + 1]! + flat[i * 2 + 3]!) / 2) * h, 1);
    d += `Q${f(i, 0)} ${f(i, 1)} ${mx} ${my}`;
  }
  return `${d}L${f(n - 1, 0)} ${f(n - 1, 1)}`;
}

/** True when the point (x, y) lies within `radius` of any segment of the stroke. */
export function hitStroke(
  flat: Flat,
  x: number,
  y: number,
  radius: number = DEFAULTS.eraseRadius,
): boolean {
  const n = Math.floor(flat.length / 2);
  if (n === 1) return Math.hypot(x - flat[0]!, y - flat[1]!) <= radius;
  for (let i = 0; i < n - 1; i++) {
    if (segDist(x, y, flat[i * 2]!, flat[i * 2 + 1]!, flat[i * 2 + 2]!, flat[i * 2 + 3]!) <= radius)
      return true;
  }
  return false;
}
