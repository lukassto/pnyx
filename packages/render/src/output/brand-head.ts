// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { MARK_DEFAULTS as M } from '../config/defaults';
import { esc } from '../html/safe';
import { altColors } from '../theme/resolve';

/** The two colours of the active scheme that the browser frame takes over. */
export interface BrandColors {
  readonly bg: string;
  readonly ink: string;
}

/** Plain colour syntax only: nothing that could leave an attribute of the inline SVG. */
const SAFE_COLOUR = /^[#\w(),.%\s/-]+$/;

// The mark sits on a rounded square in the colours of the deck, so the tab and the window icon
// look right in a light and a dark browser. The inner svg scales the mark to its box.
const FRAME = { size: 100, radius: 20, inset: 20 };

function faviconSvg({ bg, ink }: BrandColors): string {
  const box = FRAME.size - 2 * FRAME.inset;
  return [
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${FRAME.size} ${FRAME.size}'>`,
    `<rect width='${FRAME.size}' height='${FRAME.size}' rx='${FRAME.radius}' fill='${bg}'/>`,
    `<svg x='${FRAME.inset}' y='${FRAME.inset}' width='${box}' height='${box}' viewBox='${M.viewBox}'>`,
    `<path fill='${ink}' d='${M.path}'/></svg></svg>`,
  ].join('');
}

/** Characters that end a URL or a tag are escaped, the rest of the SVG stays readable and short. */
const dataUri = (svg: string): string =>
  `data:image/svg+xml,${svg.replace(/[%#<>]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`;

/**
 * The head lines that brand a page in an app window or a tab: the pnyx mark as a self-contained
 * favicon and the theme colour of the browser frame. Nothing here loads from anywhere, so the
 * CSP of the page stays as it is. A colour with odd characters leaves both lines out.
 */
export function brandHead(colors: BrandColors | undefined): string[] {
  if (colors === undefined || !SAFE_COLOUR.test(colors.bg) || !SAFE_COLOUR.test(colors.ink))
    return [];
  // The href needs no escaping: the SVG is built from constants and a whitelisted colour, and the
  // URL encoding above removes every character that could end an attribute or a tag.
  return [
    `<link rel="icon" type="image/svg+xml" href="${dataUri(faviconSvg(colors))}">`,
    `<meta name="theme-color" content="${esc(colors.bg)}">`,
  ];
}

/** The colours of the scheme that the pages open in, which is what the CSS shows first. */
export function schemeColors(theme: Theme, scheme: 'primary' | 'alt'): BrandColors {
  const colors = scheme === 'alt' ? altColors(theme) : theme.colors;
  return { bg: colors.bg, ink: colors.ink };
}
