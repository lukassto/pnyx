// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { html, join, NONE, text } from '../../html/safe';
import type { Html } from '../../html/safe';
import { niceScale, r1, spread, textWidth } from './geometry';
import type { ChartModel } from './model';

const TICK = 26;
const NAME = 30;

/** Lines with a light grid, tick labels, and direct labels at the end of every line. */
export function lines(model: ChartModel): Html {
  const { w, h } = model.size;
  const all = model.series.flatMap((s) => s.values);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const zero = lo >= 0 && hi - lo > hi * 0.5 ? 0 : lo;
  const scale = niceScale(Math.min(zero, lo), hi, 4);
  const multi = model.series.length > 1;
  const endTexts = model.series.map(
    (s, i) =>
      `${multi ? `${s.name ?? ''}  ` : ''}${s.texts[s.values.length - 1] ?? ''}`.trim() ||
      String(i),
  );
  const right = Math.min(w * 0.3, Math.max(...endTexts.map((t) => textWidth(t, NAME))) + 40);
  const left = Math.max(...scale.ticks.map((t) => textWidth(String(t), TICK))) + 24;
  const top = 20;
  const base = h - TICK - 30;
  const n = model.labels.length;
  const x = (i: number): number => left + (i / (n - 1)) * (w - left - right);
  const y = (v: number): number =>
    base - ((v - scale.min) / (scale.max - scale.min || 1)) * (base - top);
  const grid = scale.ticks.map(
    (t) =>
      html`<line class="pnx-c-grid" x1="${r1(left)}" y1="${r1(y(t))}" x2="${r1(w - right)}" y2="${r1(y(t))}"/><text class="pnx-c-tick" x="${r1(left - 16)}" y="${r1(y(t))}" text-anchor="end" dominant-baseline="central">${text(String(t))}</text>`,
  );
  const every = Math.max(
    1,
    Math.ceil(
      Math.max(...model.labels.map((l) => textWidth(l, TICK))) / ((w - left - right) / n) + 0.15,
    ),
  );
  const cats = model.labels.map((label, i) =>
    i % every === 0 || (i === n - 1 && (n - 1) % every === 0)
      ? html`<text class="pnx-c-cat" x="${r1(x(i))}" y="${r1(h - 8)}" text-anchor="middle">${text(label)}</text>`
      : NONE,
  );
  const ends = spread(
    model.series.map((s) => y(s.values[n - 1] ?? 0)),
    NAME * 1.25,
    top + NAME / 2,
    base,
  );
  const paths = model.series.map((series, s) => {
    const c = model.colour(s, 0);
    const d = series.values.map((v, i) => `${i === 0 ? 'M' : 'L'}${r1(x(i))} ${r1(y(v))}`).join('');
    const dots = series.values.map((v, i) => {
      const marked =
        model.point === i || (i === n - 1 && model.point === undefined) || (!multi && n <= 6);
      const showValue = model.point === i && !multi;
      return marked
        ? html`<circle class="pnx-c-dot" data-c="${text(c)}" cx="${r1(x(i))}" cy="${r1(y(v))}" r="9"/>${showValue ? html`<text class="pnx-c-val" data-c="${text(c)}" x="${r1(x(i))}" y="${r1(y(v) - 22)}" text-anchor="middle">${text(series.texts[i] ?? '')}</text>` : NONE}`
        : NONE;
    });
    const label = html`<text class="pnx-c-val" data-c="${text(c)}" x="${r1(w - right + 20)}" y="${r1(ends[s] ?? 0)}" dominant-baseline="central">${text(endTexts[s] ?? '')}</text>`;
    return html`<path class="pnx-c-line" data-c="${text(c)}" d="${text(d)}"/>${join(dots)}${label}`;
  });
  return html`${join(grid)}${join(cats)}${join(paths)}`;
}
