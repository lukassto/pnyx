// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, text } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { kicker } from './parts';

export const statLayout = defineLayout('stat', {
  fields: ['value', 'label', 'kicker'],
  css: `
.pnx-stat .pnx-frame{justify-content:safe center}
.pnx-stat .pnx-value{font-family:var(--pnx-font-heading);font-size:calc(var(--pnx-fs-number)*1);line-height:.95;font-weight:800;letter-spacing:-.04em;color:var(--pnx-accent);font-variant-numeric:tabular-nums}
.pnx-stat .pnx-stat-label{margin-top:32px;max-width:1300px;font-size:calc(56px*var(--pnx-scale-body));line-height:1.2;color:var(--pnx-ink);text-wrap:balance}
.pnx-stat[data-align="center"] .pnx-stat-label{margin-left:auto;margin-right:auto}`,
  render: (slide) =>
    html`${kicker(slide.kicker)}
      <p class="pnx-value" ${anim('zoom')}>${text(slide.value)}</p>
      <p class="pnx-stat-label" ${anim()}>${inline(slide.label)}</p>`,
});
