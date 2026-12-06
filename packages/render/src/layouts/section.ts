// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, NONE } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { fitAttr } from './fit';
import { kicker } from './parts';

export const sectionLayout = defineLayout('section', {
  fields: ['title', 'kicker', 'text'],
  css: `
.pnx-section .pnx-frame{justify-content:safe center}
.pnx-section .pnx-rule{display:block;width:120px;height:6px;border-radius:3px;background:var(--pnx-accent);margin-bottom:48px}
.pnx-section .pnx-hero{max-width:1500px}
.pnx-section .pnx-lead{margin-top:36px;max-width:1100px;font-size:calc(44px*var(--pnx-scale-body));color:var(--pnx-muted);text-wrap:pretty}
.pnx-section[data-align="center"] .pnx-rule{margin-left:auto;margin-right:auto}`,
  render: (slide) =>
    html`<i class="pnx-rule" ${anim()}></i>${kicker(slide.kicker)}
      <h1 class="pnx-hero" ${anim()}${fitAttr(slide.title, 'hero')}>${inline(slide.title)}</h1>
      ${
        slide.text === undefined
          ? NONE
          : html`<p class="pnx-lead" ${anim()}>${inline(slide.text)}</p>`
      }`,
});
