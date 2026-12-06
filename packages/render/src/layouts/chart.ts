// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inlineToPlain, parseInline } from '@pnyx/core';
import { inline } from '../html/inline';
import { bars } from './chart/bars';
import { donut } from './chart/donut';
import { formatNumber, withUnit } from './chart/geometry';
import { lines } from './chart/lines';
import { chartModel, highestPoint } from './chart/model';
import type { ChartModel } from './chart/model';
import { defineLayout } from './define';
import type { LayoutContext } from './context';
import { head } from './parts';

const WIDTH = 1728;
/** Stage height minus safe areas, footer, title block and caption: what is left for the drawing. */
const RESERVED = { base: 218, title: 170, caption: 80 };

const KIND_KEY = { bar: 'chartBar', line: 'chartLine', donut: 'chartDonut' } as const;

/** A sentence per series for screen readers: kind, every value, and the highest one. */
function summary(model: ChartModel, ctx: LayoutContext): string {
  const rows = model.series.map((series) => {
    const pairs = model.labels.map((label, i) => `${label}: ${series.texts[i] ?? ''}`).join('; ');
    return series.name === undefined ? pairs : `${series.name}. ${pairs}`;
  });
  const top = highestPoint(model);
  const best = ctx.say('chartHighest', {
    label: model.labels[top] ?? '',
    value: model.series[0]?.texts[top] ?? '',
  });
  return `${ctx.say(KIND_KEY[model.kind])}. ${rows.join(' | ')}. ${best}`;
}

function drawing(model: ChartModel): Html {
  if (model.kind === 'donut') {
    const total = withUnit(
      formatNumber((model.series[0]?.values ?? []).reduce((a, b) => a + b, 0)),
      model.unit,
    );
    return donut(model, total);
  }
  return model.kind === 'bar' ? bars(model) : lines(model);
}

export const chartLayout = defineLayout('chart', {
  fields: ['kind', 'title', 'labels', 'series', 'highlight', 'unit', 'caption'],
  css: `
.pnx-chart .pnx-chart-fig{width:100%;height:100%;min-height:0;display:flex;flex-direction:column;gap:20px}
.pnx-chart .pnx-chart-box{flex:1;min-height:0;display:flex}
.pnx-chart .pnx-chart-svg{width:100%;height:100%;display:block;overflow:visible;font-family:var(--pnx-font-body);font-variant-numeric:tabular-nums;font-feature-settings:"tnum"}
.pnx-chart [data-c="hl"],.pnx-chart [data-c="s0"]{--c:var(--pnx-accent)}
.pnx-chart [data-c="s1"]{--c:var(--pnx-accent-alt)}
.pnx-chart [data-c="s2"]{--c:var(--pnx-good)}
.pnx-chart [data-c="s3"]{--c:var(--pnx-muted)}
.pnx-chart [data-c="s4"]{--c:var(--pnx-ink)}
.pnx-chart [data-c="mute"]{--c:color-mix(in srgb,var(--pnx-muted) 60%,var(--pnx-bg))}
.pnx-chart [data-c="r0"]{--c:var(--pnx-accent)}
.pnx-chart [data-c="r1"]{--c:color-mix(in srgb,var(--pnx-accent) 80%,var(--pnx-muted))}
.pnx-chart [data-c="r2"]{--c:color-mix(in srgb,var(--pnx-accent) 62%,var(--pnx-muted))}
.pnx-chart [data-c="r3"]{--c:color-mix(in srgb,var(--pnx-accent) 46%,var(--pnx-muted))}
.pnx-chart [data-c="r4"]{--c:color-mix(in srgb,var(--pnx-accent) 34%,var(--pnx-muted))}
.pnx-chart [data-c="r5"]{--c:color-mix(in srgb,var(--pnx-accent) 24%,var(--pnx-muted))}
.pnx-chart [data-c="r6"]{--c:color-mix(in srgb,var(--pnx-accent) 14%,var(--pnx-muted))}
.pnx-chart [data-c="r7"]{--c:var(--pnx-muted)}
.pnx-chart .pnx-c-bar{stroke:var(--c);fill:none}
.pnx-chart .pnx-c-line{stroke:var(--c);fill:none;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
.pnx-chart .pnx-c-dot{fill:var(--c);stroke:var(--pnx-bg);stroke-width:4}
.pnx-chart .pnx-c-arc{stroke:var(--c);fill:none}
.pnx-chart .pnx-c-swatch{fill:var(--c)}
.pnx-chart .pnx-c-grid{stroke:var(--pnx-line);stroke-width:2}
.pnx-chart .pnx-c-axis{stroke:var(--pnx-muted);stroke-width:3}
.pnx-chart .pnx-c-leader{stroke:var(--pnx-dim);stroke-width:2;fill:none}
.pnx-chart .pnx-c-tick{font-size:26px;fill:var(--pnx-muted)}
.pnx-chart .pnx-c-cat{font-size:28px;fill:var(--pnx-ink)}
.pnx-chart .pnx-c-name{font-size:28px;font-weight:700;fill:var(--c)}
.pnx-chart .pnx-c-val{font-size:32px;font-weight:700;fill:var(--pnx-ink)}
.pnx-chart .pnx-c-val[data-c="hl"],.pnx-chart .pnx-c-val[data-c^="s"]{fill:var(--c)}
.pnx-chart .pnx-c-val[data-c="mute"]{fill:var(--pnx-muted)}
.pnx-chart .pnx-c-centre{font-family:var(--pnx-font-heading);font-size:92px;font-weight:800;fill:var(--pnx-ink)}
.pnx-chart .pnx-caption{font-size:26px;color:var(--pnx-muted)}`,
  render: (slide, ctx) => {
    const stage = ctx.stage ?? { w: 1920, h: 1080 };
    const reserved =
      RESERVED.base +
      (slide.title === undefined ? 0 : RESERVED.title) +
      (slide.caption === undefined ? 0 : RESERVED.caption);
    const size = { w: WIDTH, h: Math.round(Math.min(1000, Math.max(420, stage.h - reserved))) };
    const model = chartModel(slide, size);
    const label = `${ctx.say(KIND_KEY[model.kind])}${slide.title === undefined ? '' : `: ${inlineToPlain(parseInline(slide.title).nodes)}`}`;
    const id = `s-${slide.id}-`;
    return html`${head(slide.title)}
      <div class="pnx-body">
        <figure class="pnx-chart-fig">
          <div class="pnx-chart-box" ${anim('draw-svg')}>
            <svg class="pnx-chart-svg" viewBox="0 0 ${size.w} ${size.h}" preserveAspectRatio="xMidYMin meet" role="img" aria-labelledby="${text(id)}-t ${text(id)}-d">
              <title id="${text(id)}-t">${text(label)}</title>
              <desc id="${text(id)}-d">${text(summary(model, ctx))}</desc>
              ${drawing(model)}
            </svg>
          </div>
          ${slide.caption === undefined ? NONE : html`<figcaption class="pnx-caption" ${anim()}>${inline(slide.caption)}</figcaption>`}
        </figure>
      </div>`;
  },
});
