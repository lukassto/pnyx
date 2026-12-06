// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, NONE, text } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { fitAttr } from './fit';

export const quoteLayout = defineLayout('quote', {
  fields: ['text', 'author', 'source'],
  css: `
.pnx-quote .pnx-frame{justify-content:safe center}
.pnx-quote .pnx-qmark{font-family:var(--pnx-font-heading);font-size:420px;line-height:.6;height:190px;color:var(--pnx-accent);opacity:.9;display:block;margin-bottom:12px;font-weight:800}
.pnx-quote .pnx-quote-text{font-family:var(--pnx-font-heading);font-size:calc(76px*var(--pnx-scale-title)*var(--pnx-fit,1));line-height:1.14;font-weight:600;letter-spacing:-.02em;max-width:1500px;text-wrap:balance}
.pnx-quote .pnx-quote-text em{font-style:normal;color:var(--pnx-accent)}
.pnx-quote .pnx-cite{margin-top:56px;display:flex;align-items:center;gap:24px;font-size:30px;color:var(--pnx-muted)}
.pnx-quote .pnx-cite i{width:64px;height:3px;background:var(--pnx-accent);display:block}
.pnx-quote .pnx-cite b{color:var(--pnx-ink);font-weight:600}
.pnx-quote[data-align="center"] .pnx-quote-text{margin:0 auto}
.pnx-quote[data-align="center"] .pnx-cite{justify-content:center}`,
  render: (slide) =>
    html`<span class="pnx-qmark" ${anim('fade-in')} aria-hidden="true">${text('“')}</span>
      <blockquote class="pnx-quote-text" ${anim()}${fitAttr(slide.text, 'quote')}>
        ${inline(slide.text, { breaks: true })}
      </blockquote>
      ${
        slide.author === undefined && slide.source === undefined
          ? NONE
          : html`<p class="pnx-cite" ${anim()}>
              <i></i
              ><span
                >${
                  slide.author === undefined ? NONE : html`<b>${inline(slide.author)}</b>`
                }${slide.author !== undefined && slide.source !== undefined ? text(', ') : NONE}${
                  slide.source === undefined ? NONE : inline(slide.source)
                }</span
              >
            </p>`
      }`,
});
