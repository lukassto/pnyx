// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** A label or value as written in deck.md: YAML turns `2024` into a number, `"2024"` stays text. */
export type ChartScalar = string | number;

const NUMBER = /^-?\d{1,15}(?:\.\d{1,9})?$/;

/** A number from a number or a plain decimal string. Undefined for everything else. */
export function chartNumber(value: ChartScalar): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  return NUMBER.test(value.trim()) ? Number(value) : undefined;
}

/** A label as shown on the axis or legend. */
export const chartLabel = (value: ChartScalar): string => String(value);

interface ChartSeriesInput {
  readonly name?: ChartScalar | undefined;
  readonly values: readonly ChartScalar[];
}

/** A chart as written in deck.md, before its values are read as numbers. */
export interface ChartInput {
  readonly kind: 'bar' | 'line' | 'donut';
  readonly labels: readonly ChartScalar[];
  readonly series: readonly ChartSeriesInput[];
  readonly highlight?: number | string | undefined;
}

/** One series with its values read as numbers. */
export interface ChartSeries {
  readonly name: string | undefined;
  readonly values: readonly number[];
}

/** The numeric series of a chart, with unparsable values read as 0 (validation reports them). */
export function chartSeries(chart: Pick<ChartInput, 'series'>): ChartSeries[] {
  return chart.series.map((entry) => ({
    name: entry.name === undefined ? undefined : String(entry.name),
    values: entry.values.map((value) => chartNumber(value) ?? 0),
  }));
}

/** What `highlight` points at: a point of every series, or one series. */
export interface ChartHighlight {
  /** Index of the highlighted point, or undefined. */
  readonly point: number | undefined;
  /** Index of the highlighted series, or undefined. */
  readonly series: number | undefined;
}

/** Resolves `highlight`: a 1-based point, or a series name, or a label of the points. */
export function resolveHighlight(chart: ChartInput): ChartHighlight {
  const { highlight } = chart;
  if (highlight === undefined) return { point: undefined, series: undefined };
  if (typeof highlight === 'number') return { point: highlight - 1, series: undefined };
  const bySeries = chart.series.findIndex(
    (entry) => entry.name !== undefined && String(entry.name) === highlight,
  );
  if (bySeries >= 0 && chart.series.length > 1) return { point: undefined, series: bySeries };
  const byLabel = chart.labels.findIndex((label) => chartLabel(label) === highlight);
  if (byLabel >= 0) return { point: byLabel, series: undefined };
  return bySeries >= 0
    ? { point: undefined, series: bySeries }
    : { point: undefined, series: undefined };
}
