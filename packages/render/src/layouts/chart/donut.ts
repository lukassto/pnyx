// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { html, join, text } from '../../html/safe';
import type { Html } from '../../html/safe';
import { formatNumber, r1, spread } from './geometry';
import type { ChartModel } from './model';

const LABEL = 30;

const point = (cx: number, cy: number, r: number, turn: number): [number, number] => [
  cx + r * Math.sin(turn * 2 * Math.PI),
  cy - r * Math.cos(turn * 2 * Math.PI),
];

/** A ring of stroked arcs, each labelled outside at its middle with its name and share. */
export function donut(model: ChartModel, total: string): Html {
  const { w, h } = model.size;
  const values = model.series[0]?.values ?? [];
  const sum = values.reduce((a, b) => a + b, 0) || 1;
  const cx = w / 2;
  const cy = h / 2;
  const outer = Math.min(h / 2 - 24, w / 4);
  const ring = outer * 0.3;
  const radius = outer - ring / 2;
  let from = 0;
  const arcs: Html[] = [];
  const marks: { side: 1 | -1; angle: number; i: number }[] = [];
  values.forEach((value, i) => {
    const share = value / sum;
    const gap = values.length > 1 ? 0.004 : 0;
    const a = from + gap;
    const b = from + share - gap;
    const [x1, y1] = point(cx, cy, radius, a);
    const [x2, y2] = point(cx, cy, radius, Math.min(b, a + 0.9999));
    const large = b - a > 0.5 ? 1 : 0;
    arcs.push(
      html`<path class="pnx-c-arc" data-c="${text(model.colour(0, i))}" d="M${r1(x1)} ${r1(y1)}A${r1(radius)} ${r1(radius)} 0 ${large} 1 ${r1(x2)} ${r1(y2)}" stroke-width="${r1(ring)}"/>`,
    );
    const mid = from + share / 2;
    marks.push({ side: mid < 0.5 ? 1 : -1, angle: mid, i });
    from += share;
  });
  const placed = new Map<number, number>();
  for (const side of [1, -1] as const) {
    const group = marks.filter((m) => m.side === side);
    const ys = spread(
      group.map((m) => point(cx, cy, outer + 40, m.angle)[1]),
      LABEL * 2.8,
      40,
      h - 40,
    );
    group.forEach((m, k) => placed.set(m.i, ys[k] ?? 0));
  }
  const labels = marks.map((m) => {
    const [ax, ay] = point(cx, cy, outer + 6, m.angle);
    const y = placed.get(m.i) ?? ay;
    const x = cx + m.side * (outer + 64);
    const anchor = m.side === 1 ? 'start' : 'end';
    const share = `${formatNumber(((values[m.i] ?? 0) / sum) * 100)}%`;
    const value = model.series[0]?.texts[m.i] ?? '';
    const shown = value.endsWith('%') ? value : `${value}, ${share}`;
    const c = model.colour(0, m.i);
    return html`<polyline class="pnx-c-leader" points="${r1(ax)},${r1(ay)} ${r1(x - m.side * 12)},${r1(y)}"/>
      <text class="pnx-c-cat" data-c="${text(c)}" x="${r1(x)}" y="${r1(y - 18)}" text-anchor="${text(anchor)}">${text(model.labels[m.i] ?? '')}</text>
      <text class="pnx-c-val" data-c="${text(c)}" x="${r1(x)}" y="${r1(y + 20)}" text-anchor="${text(anchor)}">${text(shown)}</text>`;
  });
  const hi = model.point;
  const centre = hi === undefined ? total : `${formatNumber(((values[hi] ?? 0) / sum) * 100)}%`;
  return html`${join(arcs)}<text class="pnx-c-centre" x="${r1(cx)}" y="${r1(cy)}" text-anchor="middle" dominant-baseline="central">${text(centre)}</text>${join(labels)}`;
}
