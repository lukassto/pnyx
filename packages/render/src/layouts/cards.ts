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

type CardsSlide = Extract<Slide, { type: 'cards' }>;
type Card = CardsSlide['cards'][number];

/** The sign of a tone when the card names no icon: the meaning shows as a shape, not a colour. */
const TONE_ICONS: Readonly<Record<string, string>> = {
  good: 'circle-check',
  bad: 'triangle-alert',
};

/** The picture above a card heading, or nothing when the card has none or the file is missing. */
function cardImage(card: Card, ctx: LayoutContext): Html {
  const ref = card.image === undefined ? undefined : ctx.image(card.image.src);
  return card.image === undefined || ref === undefined
    ? NONE
    : html`<img class="pnx-card-img" src="${text(ref.url)}" alt="${text(card.image.alt)}" decoding="async" />`;
}

/** The chip before the heading: the card's number, its icon, or the sign of its tone. */
function chip(slide: CardsSlide, index: number, ctx: LayoutContext): Html {
  if (slide.numbered === true)
    return html`<span class="pnx-icon-chip pnx-card-no">${text(String(index + 1))}</span>`;
  const card = slide.cards[index];
  return iconOrGlyph(card?.icon ?? TONE_ICONS[card?.tone ?? ''], ctx);
}

/**
 * Each card is a subgrid of four rows (picture, heading, text, code), so the headings and the
 * bodies of a row of cards start at the same height whatever wraps. Four to six cards place the
 * second row explicitly, below a spacer track of one gap. `data-size` steps the type down: `l` for
 * two and three cards, `m` for four, `s` for five and six.
 */
const CSS = `
.pnx-cards .pnx-body{container-type:size}
.pnx-cards .pnx-card-grid{--pnx-cols:3;--pnx-cp:56px 52px 48px;--pnx-ct:52px;--pnx-cx:36px;--pnx-ci:76px;--pnx-ch:220px;display:grid;grid-template-columns:repeat(var(--pnx-cols),minmax(0,1fr));grid-template-rows:auto auto 1fr auto;column-gap:var(--pnx-gap);row-gap:0;width:100%;min-height:min(66cqh,580px);align-self:center}
.pnx-cards .pnx-card-grid[data-count="2"]{--pnx-cols:2}
.pnx-cards .pnx-card-grid[data-rows="2"]{grid-template-rows:auto auto 1fr auto var(--pnx-gap) auto auto 1fr auto}
.pnx-cards .pnx-card-grid[data-size="m"]{--pnx-cols:2;--pnx-cp:40px 44px 36px;--pnx-ct:50px;--pnx-ci:64px;--pnx-ch:140px;min-height:min(74cqh,560px)}
.pnx-cards .pnx-card-grid[data-size="s"]{--pnx-cp:32px 36px 30px;--pnx-ct:40px;--pnx-cx:32px;--pnx-ci:64px;--pnx-ch:96px}
.pnx-cards .pnx-card{--pnx-tone:var(--pnx-accent);grid-row:span 4;display:grid;grid-template-rows:subgrid;row-gap:0;align-content:start;padding:var(--pnx-cp);background:var(--pnx-surface);border:var(--pnx-bd);border-radius:var(--pnx-radius-card);position:relative;min-width:0}
.pnx-cards .pnx-card[data-row="2"]{grid-row:6/span 4}
.pnx-cards .pnx-card[data-tone="accent"]{border-color:color-mix(in srgb,var(--pnx-accent) 60%,transparent)}
.pnx-cards .pnx-card-img{grid-row:1;display:block;width:100%;height:var(--pnx-ch);object-fit:cover;border-radius:calc(var(--pnx-radius-card)*.6);margin-bottom:28px}
.pnx-cards .pnx-card-head{grid-row:2;display:flex;flex-direction:column;align-items:flex-start;gap:28px;margin-bottom:20px;min-width:0}
.pnx-cards .pnx-card-grid[data-rows="2"] .pnx-card-head{flex-direction:row;align-items:center;gap:24px;margin-bottom:14px}
.pnx-cards .pnx-icon-chip{flex:none;width:var(--pnx-ci);height:var(--pnx-ci);border-radius:calc(var(--pnx-radius-card)*.6);display:grid;place-items:center;font-size:calc(var(--pnx-ci)*.5);color:var(--pnx-tone);background:color-mix(in srgb,var(--pnx-tone) 14%,transparent)}
.pnx-cards .pnx-icon-chip .pnx-ico{width:52%;height:52%}
.pnx-cards .pnx-card-no{font-family:var(--pnx-font-mono);font-size:calc(var(--pnx-cx)*var(--pnx-scale-body));font-weight:700;line-height:1.1}
.pnx-cards .pnx-card-title{font-family:var(--pnx-font-heading);font-size:calc(var(--pnx-ct)*var(--pnx-scale-title));line-height:1.1;font-weight:700;letter-spacing:-.01em;color:var(--pnx-ink);text-wrap:balance;min-width:0}
.pnx-cards .pnx-card-text{grid-row:3;font-size:calc(var(--pnx-cx)*var(--pnx-scale-body));line-height:1.38;color:var(--pnx-muted);text-wrap:pretty}
.pnx-cards .pnx-card-code{grid-row:4;margin:24px 0 0;padding:14px 20px;border-radius:calc(var(--pnx-radius-card)*.5);background:var(--pnx-code-bg,var(--pnx-bg));border:var(--pnx-bd);font:24px/1.4 var(--pnx-font-mono);color:var(--pnx-code-plain,var(--pnx-ink));white-space:pre-wrap;overflow-wrap:anywhere}
.pnx-cards .pnx-card-grid[data-size="s"] .pnx-card-code{font-size:22px}
.pnx-cards .pnx-card-code code{font:inherit;padding:0;background:none;color:inherit}`;

/** The type size class of a grid: large for two and three cards, medium for four, small beyond. */
const sizeOf = (count: number): string => (count <= 3 ? 'l' : count === 4 ? 'm' : 's');

/** Cards that start the second row of a grid: from the third of four, from the fourth of five or six. */
const rowOf = (index: number, count: number): Html =>
  count >= 4 && index >= (count === 4 ? 2 : 3) ? html` data-row="2"` : NONE;

export const cardsLayout = defineLayout('cards', {
  fields: ['title', 'cards', 'numbered'],
  css: CSS,
  render: (slide, ctx) =>
    html`${head(slide.title)}
      <div class="pnx-body">
        <div
          class="pnx-card-grid pnx-seq"
          data-count="${slide.cards.length}"
          data-size="${text(sizeOf(slide.cards.length))}"
          data-rows="${slide.cards.length >= 4 ? 2 : 1}"
        >
          ${join(
            slide.cards.map(
              (card, index) =>
                html`<article class="pnx-card" ${ownAnim(card.animate)} data-tone="${text(card.tone ?? 'neutral')}"${rowOf(index, slide.cards.length)}>
                  ${cardImage(card, ctx)}
                  <div class="pnx-card-head">
                    ${chip(slide, index, ctx)}
                    <h3 class="pnx-card-title">${inline(card.title)}</h3>
                  </div>
                  <p class="pnx-card-text">${inline(card.text)}</p>
                  ${card.code === undefined ? NONE : html`<pre class="pnx-card-code"><code>${text(card.code)}</code></pre>`}
                </article>`,
            ),
          )}
        </div>
      </div>`,
});
