// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, NONE, text } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { displayUrl } from './parts';

export const qrLayout = defineLayout('qr', {
  fields: ['title', 'url', 'caption'],
  css: `
.pnx-qr .pnx-frame{flex-direction:row;align-items:center;gap:112px}
.pnx-qr .pnx-qr-text{flex:1;min-width:0}
.pnx-qr .pnx-hero{font-size:calc(var(--pnx-fs-h1)*1);line-height:1.05}
.pnx-qr .pnx-lead{margin-top:32px;font-size:calc(40px*var(--pnx-scale-body));line-height:1.3;color:var(--pnx-muted);text-wrap:pretty}
.pnx-qr .pnx-url{margin-top:40px;display:inline-block;font-family:var(--pnx-font-mono);font-size:30px;color:var(--pnx-accent);overflow-wrap:anywhere}
.pnx-qr .pnx-qr-card{flex:0 0 580px;width:580px;height:580px;padding:36px;background:var(--pnx-paper);color:var(--pnx-paper-ink);border-radius:calc(var(--pnx-radius-card)*.8);box-shadow:0 30px 80px -30px color-mix(in srgb,var(--pnx-shade) 55%,transparent)}
.pnx-qr .pnx-qr-svg{width:100%;height:100%;display:block}`,
  render: (slide, ctx) => {
    const svg = ctx.qr(slide.url);
    return html`<div class="pnx-qr-text">
        ${
          slide.title === undefined
            ? NONE
            : html`<h1 class="pnx-hero" ${anim()}>${inline(slide.title)}</h1>`
        }${
          slide.caption === undefined
            ? NONE
            : html`<p class="pnx-lead" ${anim()}>${inline(slide.caption)}</p>`
        }
        <p class="pnx-url" ${anim()}>${text(displayUrl(slide.url))}</p>
      </div>
      ${svg === undefined ? NONE : html`<div class="pnx-qr-card" ${anim('zoom')}>${svg}</div>`}`;
  },
});
