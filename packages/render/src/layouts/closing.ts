// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { isSafeUrl } from '@pnyx/core';
import { anim } from '../css/animations';
import { html, NONE, text } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { fitAttr } from './fit';
import { displayUrl } from './parts';

export const closingLayout = defineLayout('closing', {
  fields: ['title', 'text', 'url', 'qr'],
  css: `
.pnx-closing .pnx-frame{flex-direction:row;align-items:center;gap:96px}
.pnx-closing .pnx-closing-text{flex:1;min-width:0}
.pnx-closing .pnx-lead{margin-top:36px;font-size:calc(46px*var(--pnx-scale-body));line-height:1.3;color:var(--pnx-muted);text-wrap:pretty}
.pnx-closing .pnx-url{margin-top:56px;display:inline-block;padding:16px 32px;font-family:var(--pnx-font-mono);font-size:34px;color:var(--pnx-accent);border:2px solid var(--pnx-accent);border-radius:var(--pnx-radius-button);text-decoration:none}
.pnx-closing .pnx-qr-card{flex:0 0 440px;width:440px;height:440px;padding:28px;background:var(--pnx-paper);color:var(--pnx-paper-ink);border-radius:calc(var(--pnx-radius-card)*.8);box-shadow:0 30px 80px -30px color-mix(in srgb,var(--pnx-shade) 55%,transparent)}
.pnx-closing .pnx-qr-svg{width:100%;height:100%;display:block}`,
  render: (slide, ctx) => {
    const svg = slide.qr === true && slide.url !== undefined ? ctx.qr(slide.url) : undefined;
    const link =
      slide.url === undefined
        ? NONE
        : isSafeUrl(slide.url)
          ? html`<a class="pnx-url" ${anim()} href="${text(slide.url)}" rel="noopener noreferrer"
              >${text(displayUrl(slide.url))}</a
            >`
          : html`<span class="pnx-url" ${anim()}>${text(displayUrl(slide.url))}</span>`;
    return html`<div class="pnx-closing-text">
        <h1 class="pnx-hero" ${anim()}${fitAttr(slide.title, 'hero')}>${inline(slide.title)}</h1>
        ${
          slide.text === undefined
            ? NONE
            : html`<p class="pnx-lead" ${anim()}>${inline(slide.text)}</p>`
        }${link}
      </div>
      ${svg === undefined ? NONE : html`<div class="pnx-qr-card" ${anim('zoom')}>${svg}</div>`}`;
  },
});
