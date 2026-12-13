// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import type { Slide } from '@pnyx/core';
import { anim } from '../css/animations';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import type { LayoutContext } from './context';
import { defineLayout } from './define';
import { head, iconOrGlyph } from './parts';

type Item = Extract<Slide, { type: 'list' }>['items'][number];

/** The sign of a tone when the item names no icon, so the meaning does not rest on colour. */
const TONE_ICONS: Readonly<Record<string, string>> = {
  good: 'circle-check',
  bad: 'triangle-alert',
};

/**
 * The mark before an item: its icon, the sign of its tone, or a small accent bar. An icon name the
 * deck does not know falls back the same way, so every row keeps its mark column.
 */
function mark(item: Item, ctx: LayoutContext): Html {
  for (const name of [item.icon, TONE_ICONS[item.tone ?? '']]) {
    const drawn = iconOrGlyph(name, ctx);
    if (drawn !== NONE) return drawn;
  }
  return html`<span class="pnx-list-bar" aria-hidden="true"></span>`;
}

/**
 * Rows of equal height that fill the slide, each split from the next by a hairline. Up to five
 * items stand in one column, from six on in two. The sizes step down with the count, so eight
 * items with descriptions fit the same area as three.
 */
const CSS = `
.pnx-list .pnx-body{container-type:size}
.pnx-list .pnx-list-items{--pnx-cols:1;--pnx-rows:3;--pnx-rh:190px;--pnx-lt:50px;--pnx-li:68px;display:grid;grid-template-columns:repeat(var(--pnx-cols),minmax(0,1fr));grid-auto-flow:column;grid-template-rows:repeat(var(--pnx-rows),minmax(0,1fr));column-gap:calc(var(--pnx-gap)*3);width:100%;height:min(100%,calc(var(--pnx-rows)*var(--pnx-rh)));align-self:center}
.pnx-list .pnx-list-items[data-rows="4"]{--pnx-rows:4;--pnx-lt:46px}
.pnx-list .pnx-list-items[data-rows="5"]{--pnx-rows:5;--pnx-lt:42px}
.pnx-list .pnx-list-items[data-cols="2"]{--pnx-cols:2;--pnx-rh:168px;--pnx-lt:40px;--pnx-li:60px}
.pnx-list .pnx-list-item{--pnx-tone:var(--pnx-accent);display:grid;grid-template-columns:var(--pnx-li) minmax(0,1fr);column-gap:32px;align-items:center;align-content:center;border-top:var(--pnx-bd);padding:12px 0;min-height:0}
.pnx-list .pnx-list-item:first-child,.pnx-list .pnx-list-item[data-first]{border-top-color:transparent}
.pnx-list .pnx-icon-chip{grid-row:1/span 2;width:var(--pnx-li);height:var(--pnx-li);border-radius:calc(var(--pnx-radius-card)*.6);display:grid;place-items:center;font-size:calc(var(--pnx-li)*.5);color:var(--pnx-tone);background:color-mix(in srgb,var(--pnx-tone) 14%,transparent)}
.pnx-list .pnx-icon-chip .pnx-ico{width:52%;height:52%}
.pnx-list .pnx-list-bar{grid-row:1/span 2;justify-self:center;width:40px;height:5px;border-radius:3px;background:var(--pnx-accent)}
.pnx-list .pnx-list-text{font-family:var(--pnx-font-heading);font-size:calc(var(--pnx-lt)*var(--pnx-scale-title));line-height:1.12;font-weight:700;letter-spacing:-.01em;color:var(--pnx-ink);text-wrap:balance}
.pnx-list .pnx-list-desc{grid-column:2;margin-top:8px;font-size:calc(34px*var(--pnx-scale-body));line-height:1.3;color:var(--pnx-muted);text-wrap:pretty}
.pnx-list .pnx-list-items[data-cols="2"] .pnx-list-desc{font-size:calc(32px*var(--pnx-scale-body))}
.pnx-list .pnx-list-item[data-tone="accent"]{background:linear-gradient(90deg,color-mix(in srgb,var(--pnx-accent) 9%,transparent),transparent 70%);border-radius:calc(var(--pnx-radius-card)*.6);padding-left:20px;margin-left:-20px}
.pnx-list .pnx-list-item[data-tone="accent"] .pnx-list-text{color:var(--pnx-accent)}
.pnx-list .pnx-list-items[data-cols="2"] .pnx-list-item{align-content:start;align-items:start;padding-top:32px}
.pnx-list .pnx-list-items[data-cols="2"] .pnx-list-bar{margin-top:22px}`;

export const listLayout = defineLayout('list', {
  fields: ['title', 'items'],
  css: CSS,
  render: (slide, ctx) => {
    const count = slide.items.length;
    const two = count >= DEFAULTS.items.listTwoColumns;
    const rows = two ? Math.ceil(count / 2) : count;
    return html`${head(slide.title)}
      <div class="pnx-body">
        <ul
          class="pnx-list-items pnx-seq"
          data-cols="${two ? 2 : 1}"
          data-rows="${rows}"
        >
          ${join(
            slide.items.map(
              (item, index) =>
                html`<li class="pnx-list-item" ${anim()} data-tone="${text(item.tone ?? 'neutral')}"${
                  index === rows ? html` data-first` : NONE
                }>
                  ${mark(item, ctx)}
                  <span class="pnx-list-text">${inline(item.text)}</span>
                  ${
                    item.description === undefined
                      ? NONE
                      : html`<span class="pnx-list-desc">${inline(item.description)}</span>`
                  }
                </li>`,
            ),
          )}
        </ul>
      </div>`;
  },
});
