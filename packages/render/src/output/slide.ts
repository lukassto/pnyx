// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { inlineToPlain, parseInline } from '@pnyx/core';
import type { Deck, Slide, Theme } from '@pnyx/core';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { withDefaultIcons } from '../html/inline-icons';
import { inline } from '../html/inline';
import type { ImageRef, LayoutContext } from '../layouts/context';
import type { Layout } from '../layouts/registry';
import { NO_LOOK } from '../extend/look';
import type { SlideLook } from '../extend/look';
import { numberHtml, progressHtml } from './numbering';
import type { Numbering } from './numbering';

type LayoutOptions = NonNullable<Theme['layouts']>[keyof NonNullable<Theme['layouts']>];

/** What one slide section needs besides the slide itself. */
export interface SlideDeps {
  readonly deck: Deck;
  readonly theme: Theme;
  readonly ctx: LayoutContext;
  readonly layout: Layout;
  readonly logo: ImageRef | undefined;
  /** Markup of the layout when it was rendered before, with its motion applied. */
  readonly body?: Html;
  readonly look?: SlideLook;
  /** The corner mark, last in the section so it wins stacking ties. Absent with `watermark: false`. */
  readonly mark?: Html;
  /** Pictures behind the frame, from the theme or the slide. */
  readonly layers?: Html;
  readonly numbering?: Numbering;
  readonly total?: number;
}

/** Layouts that have a clean page without the footer. */
const NO_FOOTER = new Set(['title', 'closing']);

function options(theme: Theme, type: string): LayoutOptions {
  const layouts = theme.layouts;
  return layouts?.[type];
}

/** The footer row: brand text and the slide number, the number on the side of its corner. */
function footLine(left: readonly string[], num: Html, corner: string | undefined): Html {
  if (left.length === 0 && num === NONE) return NONE;
  const words =
    left.length === 0 ? NONE : html`<span>${withDefaultIcons(inline(left.join('  /  ')))}</span>`;
  if (num === NONE) return html`<footer class="pnx-foot">${words}</footer>`;
  const side = corner === 'bottom-left' ? 'left' : 'right';
  const parts = side === 'left' ? html`${num}${words}` : html`${words}${num}`;
  return html`<footer class="pnx-foot" data-num="${text(side)}">${parts}</footer>`;
}

function footer({ deck, theme, logo, numbering, total }: SlideDeps, type: string, n: number): Html {
  const brand = deck.meta.brand;
  const left = [brand?.name, brand?.footer ?? theme.brand?.footer].filter(
    (value): value is string => value !== undefined,
  );
  const mark =
    logo === undefined
      ? NONE
      : html`<img
          class="pnx-logo"
          data-pos="${text(theme.brand?.logoPosition ?? 'top-right')}"
          src="${text(logo.url)}"
          alt=""
        />`;
  const num = numbering === undefined ? NONE : numberHtml(numbering, n, total ?? n);
  const line = NO_FOOTER.has(type) ? NONE : footLine(left, num, numbering?.corner);
  return html`${mark}${line}`;
}

const progressOf = (deps: SlideDeps, n: number): Html =>
  deps.numbering === undefined ? NONE : progressHtml(deps.numbering, n, deps.total ?? n);

const langAttr = (slide: Slide, deckLang: string): Html =>
  slide.lang === undefined || slide.lang === deckLang ? NONE : html` lang="${text(slide.lang)}"`;

/** Alignment, density, accent and layout attributes, from the look first and then the theme. */
function slideAttrs(slide: Slide, deps: SlideDeps, look: SlideLook): Html {
  const opt = options(deps.theme, slide.type);
  const align = look.align ?? opt?.align;
  const density = look.density ?? opt?.density;
  return join([
    align === undefined ? NONE : html` data-align="${text(align)}"`,
    density === undefined ? NONE : html` data-density="${text(density)}"`,
    opt?.accent === true ? html` data-accent="true"` : NONE,
    deps.layout.template === true ? html` data-layout="${text(deps.layout.type)}"` : NONE,
  ]);
}

/** The section element of one slide, wrapped around the markup of its layout. */
export function renderSlideHtml(slide: Slide, index: number, deps: SlideDeps): Html {
  const look = deps.look ?? NO_LOOK;
  return html`<section
    class="pnx-slide pnx-${text(slide.type)}${text(look.classes)}"
    id="s-${text(slide.id)}"
    data-index="${index}"
    data-type="${text(slide.type)}"${langAttr(slide, deps.deck.meta.lang)}
    ${slideAttrs(slide, deps, look)}${look.attrs}
  >
    ${look.background}${deps.layers ?? NONE}
    <div class="pnx-frame">${deps.body ?? deps.layout.render(slide, deps.ctx)}</div>
    ${footer(deps, slide.type, index + 1)}${progressOf(deps, index + 1)}${deps.mark ?? NONE}
  </section>`;
}

const plain = (value: string): string => inlineToPlain(parseInline(value).nodes);

/** A short plain-text title for the slide list and the overview. */
export function slideTitle(slide: Slide): string {
  const record = slide as unknown as Record<string, unknown>;
  const pick = (key: string): string | undefined =>
    typeof record[key] === 'string' ? plain(record[key]) : undefined;
  if (slide.type === 'stat') return `${slide.value} ${plain(slide.label)}`;
  return pick('title') ?? pick('text') ?? slide.id;
}
