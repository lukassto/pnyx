// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS, formatSlideNumber } from '@pnyx/core';
import type { Deck, Theme } from '@pnyx/core';
import { html, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';

const D = DEFAULTS.design;

/** How a deck numbers its slides and shows its progress, after deck and theme are merged. */
export interface Numbering {
  /** The format of the number, or undefined when slides carry none. */
  readonly format?: string;
  /** The corner of the number. With the pnyx mark it is always the mark's corner. */
  readonly corner: 'bottom-right' | 'bottom-left';
  readonly progress?: { readonly position: 'top' | 'bottom'; readonly size: number };
}

const formatOf = (value: boolean | string | undefined): string | undefined =>
  value === true ? D.slideNumberDefault : typeof value === 'string' ? value : undefined;

/** The progress bar a theme draws, with its place and height. */
function progressOf(theme: Theme['brand']): NonNullable<Numbering['progress']> {
  return {
    position: theme?.progressPosition ?? 'top',
    size: theme?.progressSize ?? D.progressSize.min * 2,
  };
}

/**
 * The deck's `brand` wins over the theme's. The number sits beside the pnyx mark when the mark is
 * on, so the corner of the quiet controls stays free.
 */
export function numberingOf(deck: Deck, theme: Theme, watermark: boolean): Numbering {
  const own = deck.meta.brand;
  const fromTheme = theme.brand;
  const format = formatOf(own?.slideNumber ?? fromTheme?.slideNumber);
  const progress = (own?.progress ?? fromTheme?.progress) === 'bar';
  const corner = watermark ? 'bottom-right' : (fromTheme?.slideNumberPosition ?? 'bottom-right');
  return {
    ...(format === undefined ? {} : { format }),
    corner,
    ...(progress ? { progress: progressOf(fromTheme) } : {}),
  };
}

/** The slide number as a footer part, or nothing. The format is checked text, escaped here. */
export function numberHtml(numbering: Numbering, n: number, total: number): Html {
  if (numbering.format === undefined) return NONE;
  const label = text(formatSlideNumber(numbering.format, n, total));
  const corner = text(numbering.corner);
  return html`<span class="pnx-slide-num" data-corner="${corner}">${label}</span>`;
}

/** The progress bar of one slide: a share set at build time, so print and export show it too. */
export function progressHtml(numbering: Numbering, n: number, total: number): Html {
  const bar = numbering.progress;
  if (bar === undefined) return NONE;
  const share = String(Number((n / Math.max(1, total)).toFixed(4)));
  return html`<div
    class="pnx-slide-progress"
    data-pos="${text(bar.position)}"
    style="--pnx-sp:${text(share)};--pnx-sph:${Math.round(bar.size)}px"
    aria-hidden="true"
  ></div>`;
}
