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
}

/** Layouts that have a clean page without the footer. */
const NO_FOOTER = new Set(['title', 'closing']);

function options(theme: Theme, type: string): LayoutOptions {
  const layouts = theme.layouts;
  return layouts?.[type];
}

function footer({ deck, theme, logo }: SlideDeps, type: string): Html {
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
  const line =
    left.length === 0 || NO_FOOTER.has(type)
      ? NONE
      : html`<footer class="pnx-foot"><span>${withDefaultIcons(inline(left.join('  /  ')))}</span></footer>`;
  return html`${mark}${line}`;
}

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
    ${look.background}
    <div class="pnx-frame">${deps.body ?? deps.layout.render(slide, deps.ctx)}</div>
    ${footer(deps, slide.type)}${deps.mark ?? NONE}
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
