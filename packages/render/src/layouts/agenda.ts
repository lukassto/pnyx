// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, join, text } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';

export const agendaLayout = defineLayout('agenda', {
  fields: ['title', 'items'],
  css: `
.pnx-agenda .pnx-frame{flex-direction:row;align-items:center;gap:96px}
.pnx-agenda .pnx-agenda-title{flex:0 0 36%}
.pnx-agenda .pnx-hero{font-size:calc(var(--pnx-fs-h1)*var(--pnx-fit,1));line-height:1.05}
.pnx-agenda .pnx-list{flex:1;list-style:none;padding:0;border-top:2px solid var(--pnx-line);align-self:center;min-height:70%;display:flex;flex-direction:column}
.pnx-agenda .pnx-list li{flex:1;display:flex;align-items:center;gap:40px;padding:22px 0;border-bottom:2px solid var(--pnx-line);font-size:calc(54px*var(--pnx-scale-body));line-height:1.15;font-weight:500}
.pnx-agenda .pnx-list[data-count="5"] li,.pnx-agenda .pnx-list[data-count="6"] li{font-size:calc(42px*var(--pnx-scale-body));padding:14px 0}
.pnx-agenda .pnx-no{font-family:var(--pnx-font-mono);font-size:34px;font-weight:500;color:var(--pnx-accent);min-width:64px}`,
  render: (slide, ctx) =>
    html`<div class="pnx-agenda-title">
        <h1 class="pnx-hero" ${anim()}>${inline(slide.title ?? ctx.say('agenda'))}</h1>
      </div>
      <ol class="pnx-list pnx-seq" data-count="${slide.items.length}">
        ${join(
          slide.items.map(
            (item, index) =>
              html`<li${anim()}><span class="pnx-no">${text(String(index + 1).padStart(2, '0'))}</span><span>${inline(item)}</span></li>`,
          ),
        )}
      </ol>`,
});
