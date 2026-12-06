// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Rounds to one decimal, so output is short and identical on every run. */
export const r1 = (value: number): number => Math.round(value * 10) / 10;

/** An axis range with its tick values. */
export interface Scale {
  readonly min: number;
  readonly max: number;
  readonly ticks: readonly number[];
}

/** A "nice" axis: round step (1, 2, 2.5, 5 times a power of ten), the data inside. */
export function niceScale(low: number, high: number, wanted: number): Scale {
  const span = high - low || Math.abs(high) || 1;
  const raw = span / Math.max(1, wanted);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  const min = Math.floor(low / step + 1e-9) * step;
  const max = Math.ceil(high / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let value = min; value <= max + step / 2; value += step)
    ticks.push(Math.round(value * 1e6) / 1e6);
  return { min, max, ticks };
}

/** Shows a number the way people write it: at most two decimals, no trailing zeros. */
export function formatNumber(value: number): string {
  const text = (Math.round(value * 100) / 100).toString();
  return text === '-0' ? '0' : text;
}

/** Value with its unit: `24M`, `24 M€`, `62%`. A unit that starts with a letter gets a space. */
export function withUnit(value: string, unit: string | undefined): string {
  if (unit === undefined) return value;
  return /^\p{L}/u.test(unit) ? `${value} ${unit}` : `${value}${unit}`;
}

/** Moves label centres apart so that neighbours are at least `gap` apart, inside [low, high]. */
export function spread(
  centres: readonly number[],
  gap: number,
  low: number,
  high: number,
): number[] {
  const order = centres.map((c, i) => ({ c, i })).sort((a, b) => a.c - b.c);
  const out = order.map((o) => o.c);
  for (let pass = 0; pass < 8; pass += 1) {
    for (let k = 1; k < out.length; k += 1) {
      const need = (out[k - 1] ?? 0) + gap - (out[k] ?? 0);
      if (need > 0) {
        out[k - 1] = (out[k - 1] ?? 0) - need / 2;
        out[k] = (out[k] ?? 0) + need / 2;
      }
    }
    out.forEach((v, k) => {
      out[k] = Math.min(high, Math.max(low, v));
    });
  }
  const result = new Array<number>(centres.length).fill(0);
  order.forEach((o, k) => {
    result[o.i] = out[k] ?? o.c;
  });
  return result;
}

/** Estimated text width in px for a label at a font size, for layout decisions only. */
export const textWidth = (value: string, size: number): number => value.length * size * 0.56;
