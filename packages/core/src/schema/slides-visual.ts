// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { chartLabel, chartNumber, resolveHighlight } from '../chart/data';
import type { ChartInput } from '../chart/data';
import { checkDiagramSource } from '../diagram/source';
import { addCustom, inline, plain, sourceText } from './primitives';
import type { IssueSink } from './primitives';

const T = DEFAULTS.text;
const W = DEFAULTS.words;
const V = DEFAULTS.visuals;
const slideTitle = inline(T.title, W.title);

/** A BCP 47 language tag such as `de`, `ru-RU` or `zh-Hant-TW`. */
export const langTag = z
  .string()
  .min(2)
  .max(V.maxLang)
  .superRefine((value, ctx) => {
    if (
      !/^[A-Za-z]{2,3}(?:-[A-Za-z]{4})?(?:-(?:[A-Za-z]{2}|\d{3}))?(?:-[A-Za-z0-9]{5,8})*$/.test(
        value,
      )
    )
      addCustom(ctx, 'E_SCHEMA_LANG_INVALID', { lang: value.slice(0, 40) });
  });

const scalar = z.union([z.number(), z.string().min(1).max(V.chart.valueLength)]);
const labelScalar = z.union([z.number(), plain(V.chart.labelLength)]);

const series = z.strictObject({
  name: z.union([z.number(), plain(V.chart.seriesName)]).optional(),
  values: z.array(scalar).min(V.chart.minLabels).max(V.chart.maxLabels),
});

/** A bar, line or donut chart in pure SVG. Labels and series values line up by position. */
export const chartShape = {
  kind: z.enum(V.chart.kinds),
  title: slideTitle.optional(),
  labels: z.array(labelScalar).min(V.chart.minLabels).max(V.chart.maxLabels),
  series: z.array(series).min(1).max(V.chart.maxSeries),
  highlight: z
    .union([z.number().int().min(1).max(V.chart.maxLabels), plain(V.chart.seriesName)])
    .optional(),
  unit: plain(V.chart.unit).optional(),
  caption: inline(T.caption, W.caption).optional(),
};

const chartShapeIssue = (ctx: IssueSink, reason: string, path: (string | number)[]): void => {
  addCustom(ctx, 'E_SCHEMA_CHART_SHAPE', { reason }, path);
};

/** Point count and number format of one series. */
function checkSeriesValues(
  value: ChartInput,
  entry: ChartInput['series'][number],
  s: number,
  ctx: IssueSink,
): void {
  const points = value.labels.length;
  if (entry.values.length !== points)
    addCustom(
      ctx,
      'E_SCHEMA_CHART_POINTS',
      { series: s + 1, count: entry.values.length, labels: points },
      ['series', s, 'values'],
    );
  entry.values.forEach((raw, v) => {
    const number = chartNumber(raw);
    const reason =
      number === undefined
        ? 'is not a plain decimal number'
        : number < 0 && value.kind !== 'line'
          ? `is negative, and ${value.kind} charts start at zero`
          : undefined;
    if (reason !== undefined)
      addCustom(ctx, 'E_SCHEMA_CHART_VALUE', { value: String(raw), reason }, [
        'series',
        s,
        'values',
        v,
      ]);
  });
}

function checkDonut(value: ChartInput, ctx: IssueSink): void {
  const points = value.labels.length;
  if (value.series.length > 1) chartShapeIssue(ctx, 'a donut shows one series', ['series']);
  if (points > V.chart.maxSegments)
    chartShapeIssue(
      ctx,
      `a donut has at most ${V.chart.maxSegments} segments, this one has ${points}`,
      ['labels'],
    );
  const total = (value.series[0]?.values ?? []).reduce<number>(
    (sum, raw) => sum + (chartNumber(raw) ?? 0),
    0,
  );
  if (total <= 0)
    chartShapeIssue(ctx, 'the values of a donut must add up to more than zero', ['series']);
}

/** Cross-field rules of a chart. Each message names the field and the number that broke it. */
export function checkChart(value: ChartInput, ctx: IssueSink): void {
  const multi = value.series.length > 1;
  value.series.forEach((entry, s) => {
    checkSeriesValues(value, entry, s, ctx);
    if (multi && entry.name === undefined)
      chartShapeIssue(
        ctx,
        `series ${s + 1} needs a "name", because there is no legend and the lines or bars are labelled directly`,
        ['series', s],
      );
  });
  if (value.kind === 'donut') checkDonut(value, ctx);
  const bars = value.labels.length * value.series.length;
  if (value.kind === 'bar' && bars > V.chart.maxBars)
    chartShapeIssue(ctx, `${bars} bars, the limit is ${V.chart.maxBars}`, ['series']);
  checkHighlight(value, ctx);
}

function checkHighlight(value: ChartInput, ctx: IssueSink): void {
  const { highlight } = value;
  if (highlight === undefined) return;
  if (typeof highlight === 'number') {
    if (highlight > value.labels.length || (value.series.length > 1 && value.kind !== 'donut'))
      addCustom(
        ctx,
        'E_SCHEMA_CHART_HIGHLIGHT',
        {
          highlight: String(highlight),
          options:
            value.series.length > 1
              ? `a series name (${value.series.map((e) => e.name ?? '?').join(', ')})`
              : `a point from 1 to ${value.labels.length}`,
        },
        ['highlight'],
      );
    return;
  }
  const found = resolveHighlight(value);
  if (found.point === undefined && found.series === undefined)
    addCustom(
      ctx,
      'E_SCHEMA_CHART_HIGHLIGHT',
      {
        highlight,
        options: `a point from 1 to ${value.labels.length}, a label (${value.labels.map(chartLabel).join(', ')}) or a series name`,
      },
      ['highlight'],
    );
}

/** A Mermaid definition that the build draws as SVG. The source is checked before any renderer sees it. */
export const diagramShape = {
  title: slideTitle.optional(),
  source: sourceText(V.diagram.maxSource),
  caption: inline(T.caption, W.caption).optional(),
};

/** Turns the problems of a diagram source into schema issues. */
export function checkDiagram(value: { source: string }, ctx: IssueSink): void {
  const check = checkDiagramSource(value.source);
  for (const problem of check.problems) {
    if (problem.code === 'KIND')
      addCustom(
        ctx,
        'E_SCHEMA_DIAGRAM_KIND',
        { found: problem.detail || 'nothing', allowed: V.diagram.kinds.join(', ') },
        ['source'],
      );
    else if (problem.code === 'FORBIDDEN')
      addCustom(ctx, 'E_SCHEMA_DIAGRAM_FORBIDDEN', { what: problem.detail }, ['source']);
    else addCustom(ctx, 'E_SCHEMA_DIAGRAM_TOO_BIG', { detail: problem.detail }, ['source']);
  }
}

/** Frames and effects of images: CSS only, coloured by the theme. */
export const frameFields = {
  frame: z.enum(V.frames).optional(),
  effect: z.enum(V.effects).optional(),
};
