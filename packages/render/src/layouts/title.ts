// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, NONE, text } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { fitAttr } from './fit';
import { kicker } from './parts';

export const titleLayout = defineLayout('title', {
  fields: ['title', 'subtitle', 'kicker', 'author', 'date'],
  css: `
.pnx-title-slide,.pnx-title .pnx-frame{justify-content:safe center}
.pnx-title .pnx-hero{max-width:1480px}
.pnx-title .pnx-lead{margin-top:40px;max-width:1240px;font-size:calc(46px*var(--pnx-scale-body));line-height:1.3;color:var(--pnx-muted);text-wrap:pretty}
.pnx-title .pnx-byline{margin-top:72px;display:flex;gap:20px;align-items:center;font-size:26px;color:var(--pnx-muted);letter-spacing:.02em}
.pnx-title .pnx-byline i{width:48px;height:2px;background:var(--pnx-accent);display:block}
.pnx-title[data-align="center"] .pnx-byline{justify-content:center}
.pnx-title[data-align="center"] .pnx-lead,.pnx-title[data-align="center"] .pnx-hero{margin-left:auto;margin-right:auto}`,
  render: (slide) => {
    const by = [slide.author, slide.date].filter((v): v is string => v !== undefined);
    return html`${kicker(slide.kicker)}
      <h1 class="pnx-hero" ${anim()}${fitAttr(slide.title, 'hero')}>${inline(slide.title)}</h1>
      ${
        slide.subtitle === undefined
          ? NONE
          : html`<p class="pnx-lead" ${anim()}>${inline(slide.subtitle)}</p>`
      }${
        by.length === 0
          ? NONE
          : html`<p class="pnx-byline" ${anim()}><i></i>${text(by.join('  /  '))}</p>`
      }`;
  },
});
