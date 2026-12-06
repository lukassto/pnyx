// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { html, join, NONE, text } from '../../html/safe';
import type { Html } from '../../html/safe';
import { r1, textWidth } from './geometry';
import type { ChartModel } from './model';

const LABEL = 28;
const VALUE = 32;

/** Horizontal bars, one per label: the layout for a single series with many or long labels. */
function horizontal(model: ChartModel): Html {
  const { w, h } = model.size;
  const series = model.series[0];
  const values = series?.values ?? [];
  const labelWidth = Math.min(
    w * 0.3,
    Math.max(...model.labels.map((l) => textWidth(l, LABEL))) + 24,
  );
  const valueRoom = Math.max(...(series?.texts ?? []).map((t) => textWidth(t, VALUE))) + 28;
  const top = 8;
  const row = (h - top - 8) / values.length;
  const barH = Math.min(row * 0.62, 54);
  const span = w - labelWidth - valueRoom;
  const max = Math.max(...values, 1e-9);
  const parts = values.map((value, i) => {
    const y = top + row * i + row / 2;
    const len = Math.max(2, (value / max) * span);
    const c = model.colour(0, i);
    return html`<text class="pnx-c-cat" x="${r1(labelWidth - 20)}" y="${r1(y)}" text-anchor="end" dominant-baseline="central">${text(model.labels[i] ?? '')}</text>
      <line class="pnx-c-bar" data-c="${text(c)}" x1="${r1(labelWidth)}" y1="${r1(y)}" x2="${r1(labelWidth + len)}" y2="${r1(y)}" stroke-width="${r1(barH)}"/>
      <text class="pnx-c-val" data-c="${text(c)}" x="${r1(labelWidth + len + 16)}" y="${r1(y)}" dominant-baseline="central">${text(series?.texts[i] ?? '')}</text>`;
  });
  return html`<line class="pnx-c-axis" x1="${r1(labelWidth)}" y1="${top}" x2="${r1(labelWidth)}" y2="${r1(h - 8)}"/>${join(parts)}`;
}

/** Vertical bars, grouped by label when there are several series. */
function vertical(model: ChartModel): Html {
  const { w, h } = model.size;
  const count = model.labels.length;
  const many = model.series.length;
  const base = h - LABEL - 28;
  const top = VALUE + 24 + (many > 1 ? 44 : 0);
  const max = Math.max(...model.series.flatMap((s) => s.values), 1e-9);
  const slot = w / count;
  const groupW = slot * 0.72;
  const gap = many > 1 ? 8 : 0;
  const barW = Math.min(150, (groupW - gap * (many - 1)) / many);
  const used = barW * many + gap * (many - 1);
  const parts: Html[] = [];
  model.labels.forEach((label, i) => {
    const x0 = slot * i + (slot - used) / 2;
    parts.push(
      html`<text class="pnx-c-cat" x="${r1(slot * i + slot / 2)}" y="${r1(h - 8)}" text-anchor="middle">${text(label)}</text>`,
    );
    model.series.forEach((series, s) => {
      const value = series.values[i] ?? 0;
      const x = x0 + s * (barW + gap) + barW / 2;
      const y = base - (value / max) * (base - top);
      const c = model.colour(s, i);
      parts.push(html`<line class="pnx-c-bar" data-c="${text(c)}" x1="${r1(x)}" y1="${r1(base)}" x2="${r1(x)}" y2="${r1(Math.min(y, base - 2))}" stroke-width="${r1(barW)}"/>
        <text class="pnx-c-val" data-c="${text(c)}" x="${r1(x)}" y="${r1(y - 14)}" text-anchor="middle">${text(series.texts[i] ?? '')}</text>`);
    });
  });
  const key =
    many > 1
      ? model.series.map((series, s) => {
          const before = model.series
            .slice(0, s)
            .reduce((sum, e) => sum + textWidth(e.name ?? '', LABEL) + 72, 0);
          return html`<rect class="pnx-c-swatch" data-c="${text(model.colour(s, 0))}" x="${r1(before)}" y="6" width="22" height="22" rx="5"/><text class="pnx-c-name" data-c="${text(model.colour(s, 0))}" x="${r1(before + 34)}" y="17" dominant-baseline="central">${text(series.name ?? '')}</text>`;
        })
      : [NONE];
  return html`${join(key)}<line class="pnx-c-axis" x1="0" y1="${r1(base)}" x2="${w}" y2="${r1(base)}"/>${join(parts)}`;
}

/** Bars with direct value labels, a zero baseline and no value axis. */
export function bars(model: ChartModel): Html {
  return model.series.length === 1 && model.labels.length > 6 ? horizontal(model) : vertical(model);
}
