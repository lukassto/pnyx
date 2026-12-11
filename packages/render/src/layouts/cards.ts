// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ownAnim } from '../css/animations';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import type { Slide } from '@pnyx/core';
import type { LayoutContext } from './context';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { head, iconOrGlyph } from './parts';

type Card = Extract<Slide, { type: 'cards' }>['cards'][number];

/** The picture above a card heading, or nothing when the card has none or the file is missing. */
function cardImage(card: Card, ctx: LayoutContext): Html {
  const ref = card.image === undefined ? undefined : ctx.image(card.image.src);
  return card.image === undefined || ref === undefined
    ? NONE
    : html`<img class="pnx-card-img" src="${text(ref.url)}" alt="${text(card.image.alt)}" decoding="async" />`;
}

export const cardsLayout = defineLayout('cards', {
  fields: ['title', 'cards'],
  css: `
.pnx-cards .pnx-card-grid{display:grid;gap:var(--pnx-gap);width:100%;align-items:stretch;min-height:80%;grid-auto-rows:1fr}
.pnx-cards .pnx-card-grid[data-count="2"]{grid-template-columns:repeat(2,1fr)}
.pnx-cards .pnx-card-grid[data-count="3"]{grid-template-columns:repeat(3,1fr)}
.pnx-cards .pnx-card-grid[data-count="4"]{grid-template-columns:repeat(2,1fr)}
.pnx-cards .pnx-card-grid:not([data-count="2"]):not([data-count="3"]):not([data-count="4"]){grid-template-columns:repeat(3,1fr)}
.pnx-cards .pnx-card{display:flex;flex-direction:column;gap:24px;padding:64px 52px;min-height:400px;background:var(--pnx-surface);border:var(--pnx-bd);border-radius:var(--pnx-radius-card);position:relative}
.pnx-cards [data-tone="neutral"]{--pnx-tone:var(--pnx-accent)}
.pnx-cards .pnx-icon-chip{width:76px;height:76px;border-radius:calc(var(--pnx-radius-card)*.6);display:grid;place-items:center;font-size:40px;color:var(--pnx-tone);background:color-mix(in srgb,var(--pnx-tone) 14%,transparent)}
.pnx-cards .pnx-icon-chip .pnx-ico{width:40px;height:40px}
.pnx-cards .pnx-card-title{font-family:var(--pnx-font-heading);font-size:calc(56px*var(--pnx-scale-title));line-height:1.1;font-weight:700;letter-spacing:-.01em}
.pnx-cards .pnx-card-text{font-size:var(--pnx-fs-body);line-height:1.38;color:var(--pnx-muted);text-wrap:pretty}
.pnx-cards .pnx-card:not([data-tone="neutral"])::before{content:"";position:absolute;left:52px;top:0;width:72px;height:5px;border-radius:0 0 4px 4px;background:var(--pnx-tone)}
.pnx-cards .pnx-card-grid:not([data-count="2"]):not([data-count="3"]) .pnx-card{min-height:0;flex-direction:row;flex-wrap:wrap;align-items:center;gap:8px 28px;padding:32px 40px}
.pnx-cards .pnx-card-grid:not([data-count="2"]):not([data-count="3"]) .pnx-card-title{flex:1 1 60%}
.pnx-cards .pnx-card-grid:not([data-count="2"]):not([data-count="3"]) .pnx-card-text{flex:1 1 100%}
.pnx-cards .pnx-card-grid:not([data-count="2"]):not([data-count="3"]):not([data-count="4"]) .pnx-card{gap:8px 22px;padding:28px 34px;align-content:flex-start}
.pnx-cards .pnx-card-grid:not([data-count="2"]):not([data-count="3"]):not([data-count="4"]) .pnx-card-title{font-size:calc(44px*var(--pnx-scale-title))}
.pnx-cards .pnx-card-grid:not([data-count="2"]):not([data-count="3"]):not([data-count="4"]) .pnx-card-text{font-size:calc(34px*var(--pnx-scale-body))}
.pnx-cards .pnx-card-grid:not([data-count="2"]):not([data-count="3"]):not([data-count="4"]) .pnx-icon-chip{width:64px;height:64px}
.pnx-cards .pnx-card-img{display:block;width:100%;height:220px;object-fit:cover;border-radius:calc(var(--pnx-radius-card)*.6)}
.pnx-cards .pnx-card-grid:not([data-count="2"]):not([data-count="3"]) .pnx-card-img{flex:0 0 100%;height:140px}
.pnx-cards .pnx-card-grid:not([data-count="2"]):not([data-count="3"]):not([data-count="4"]) .pnx-card-img{height:96px}`,
  render: (slide, ctx) =>
    html`${head(slide.title)}
      <div class="pnx-body">
        <div class="pnx-card-grid pnx-seq" data-count="${slide.cards.length}">
          ${join(
            slide.cards.map(
              (card) =>
                html`<article class="pnx-card" ${ownAnim(card.animate)} data-tone="${text(card.tone ?? 'neutral')}">
                  ${cardImage(card, ctx)}${iconOrGlyph(card.icon, ctx)}
                  <h3 class="pnx-card-title">${inline(card.title)}</h3>
                  <p class="pnx-card-text">${inline(card.text)}</p>
                </article>`,
            ),
          )}
        </div>
      </div>`,
});
