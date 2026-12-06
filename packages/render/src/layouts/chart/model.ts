// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { chartLabel, chartNumber, chartSeries, resolveHighlight } from '@pnyx/core';
import type { ChartInput } from '@pnyx/core';
import { formatNumber, withUnit } from './geometry';

interface Series {
  readonly name: string | undefined;
  readonly values: readonly number[];
  readonly texts: readonly string[];
}

/** The data of a chart slide, normalised for the three chart kinds. */
export interface ChartModel {
  readonly kind: 'bar' | 'line' | 'donut';
  readonly labels: readonly string[];
  readonly series: readonly Series[];
  readonly point: number | undefined;
  readonly unit: string | undefined;
  /** Colour class of a point: `hl` (accent), `mute`, `s0` to `s4` (several series) or `r0` to `r7` (donut ramp). */
  colour(series: number, point: number): string;
  readonly size: { readonly w: number; readonly h: number };
}

/** The numbers and labels of a chart slide, with the highlight resolved. Pure, no markup. */
export function chartModel(
  slide: ChartInput & { unit?: string | undefined },
  size: ChartModel['size'],
): ChartModel {
  const found = resolveHighlight(slide);
  const numeric = chartSeries(slide);
  const multi = numeric.length > 1;
  const series = numeric.map((entry, index): Series => {
    const raw = slide.series[index]?.values ?? [];
    const texts = entry.values.map((value, at) => {
      const own = raw[at];
      const shown =
        typeof own === 'string' && chartNumber(own) !== undefined
          ? own.trim()
          : formatNumber(value);
      return withUnit(shown, slide.unit);
    });
    return { name: entry.name, values: entry.values, texts };
  });
  const colour = (s: number, p: number): string => {
    if (slide.kind === 'donut')
      return found.point === undefined ? `r${p}` : found.point === p ? 'hl' : 'mute';
    if (multi) return found.series === undefined ? `s${s}` : found.series === s ? 'hl' : 'mute';
    return found.point === undefined || found.point === p ? 'hl' : 'mute';
  };
  return {
    kind: slide.kind,
    labels: slide.labels.map(chartLabel),
    series,
    point: found.point,
    unit: slide.unit,
    colour,
    size,
  };
}

/** Index of the highest value of the first series, for the text summary. */
export function highestPoint(model: ChartModel): number {
  const values = model.series[0]?.values ?? [];
  return values.indexOf(Math.max(...values));
}
