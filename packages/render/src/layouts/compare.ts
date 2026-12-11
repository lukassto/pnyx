// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, join, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { head } from './parts';

interface Side {
  title: string;
  items: string[];
  tone?: string | undefined;
}

const side = (value: Side): Html =>
  html`<section
    class="pnx-side"
    ${anim()}
    data-size="${text(value.items.length >= 4 ? 'dense' : 'roomy')}"
    data-tone="${text(value.tone ?? 'neutral')}"
  >
    <h3 class="pnx-side-title">${inline(value.title)}</h3>
    <ul>
      ${join(value.items.map((item) => html`<li>${inline(item)}</li>`))}
    </ul>
  </section>`;

export const compareLayout = defineLayout('compare', {
  fields: ['title', 'left', 'right'],
  css: `
.pnx-compare .pnx-versus{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:var(--pnx-gap);align-items:stretch;width:100%;position:relative;min-height:78%}
.pnx-compare .pnx-side{display:flex;flex-direction:column;background:var(--pnx-surface);border:var(--pnx-bd);border-radius:var(--pnx-radius-card);padding:56px 56px}
.pnx-compare .pnx-side-title{font-family:var(--pnx-font-heading);font-size:var(--pnx-fs-title);line-height:1.1;font-weight:700;color:var(--pnx-tone);padding-bottom:28px;margin-bottom:12px;border-bottom:2px solid color-mix(in srgb,var(--pnx-tone) 40%,transparent)}
.pnx-compare [data-tone="neutral"] .pnx-side-title{color:var(--pnx-ink)}
.pnx-compare ul{list-style:none;padding:0;display:flex;flex-direction:column;flex:1;justify-content:space-evenly;gap:6px}
.pnx-compare li{position:relative;padding:16px 0 16px 64px;font-size:var(--pnx-fs-body);line-height:1.28}
.pnx-compare [data-size="dense"] li{font-size:calc(34px*var(--pnx-scale-body));padding:8px 0 8px 64px;line-height:1.22}
.pnx-compare [data-size="dense"] li::before{top:12px}
.pnx-compare [data-size="dense"] .pnx-side-title{font-size:var(--pnx-fs-h2);padding-bottom:20px}
.pnx-compare [data-size="dense"] .pnx-side{padding:32px 48px}
.pnx-compare li::before{content:"";position:absolute;left:0;top:21px;width:36px;height:36px;border-radius:50%;background:color-mix(in srgb,var(--pnx-tone) 18%,transparent);box-shadow:inset 0 0 0 2px var(--pnx-tone)}
.pnx-compare [data-tone="good"] li::after{content:"";position:absolute;left:12px;top:29px;width:12px;height:20px;border:solid var(--pnx-tone);border-width:0 4px 4px 0;transform:rotate(45deg) scale(.8);transform-origin:center}
.pnx-compare [data-tone="bad"] li::after{content:"\\00d7";position:absolute;left:8px;top:13px;font-size:46px;line-height:46px;color:var(--pnx-tone);font-weight:700}
.pnx-compare [data-tone="accent"] li::after,.pnx-compare [data-tone="neutral"] li::after{content:"";position:absolute;left:13px;top:34px;width:10px;height:10px;border-radius:50%;background:var(--pnx-tone)}
.pnx-compare .pnx-vs{align-self:center;width:84px;height:84px;border-radius:50%;display:grid;place-items:center;font-family:var(--pnx-font-mono);font-size:28px;color:var(--pnx-muted);border:2px solid var(--pnx-line);background:var(--pnx-bg);text-transform:uppercase}`,
  render: (slide, ctx) =>
    html`${head(slide.title)}
      <div class="pnx-body">
        <div class="pnx-versus">
          ${side(slide.left)}<span class="pnx-vs">${text(ctx.say('versus'))}</span
          >${side(slide.right)}
        </div>
      </div>`,
});
