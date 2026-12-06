// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import type { LayoutContext } from './context';

/** Page header with the slide title. Slides without a title get no header. */
export function head(title: string | undefined): Html {
  if (title === undefined) return NONE;
  return html`<header class="pnx-head" ${anim()}>
    <h2 class="pnx-heading">${inline(title)}</h2>
  </header>`;
}

/** Small uppercase line above a title. */
export function kicker(value: string | undefined): Html {
  if (value === undefined) return NONE;
  return html`<p class="pnx-kicker" ${anim()}>${inline(value)}</p>`;
}

/** The part of a URL people read: no scheme, no trailing slash. */
export const displayUrl = (url: string): string =>
  url.replace(/^(?:https?:\/\/|mailto:)/, '').replace(/\/$/, '');

/** An icon from the registry, or a short glyph such as an emoji. Anything else is dropped. */
export function iconOrGlyph(value: string | undefined, ctx: LayoutContext): Html {
  if (value === undefined) return NONE;
  const icon = ctx.icons.get(value);
  if (icon !== undefined) return html`<span class="pnx-icon-chip">${icon}</span>`;
  return Array.from(value).length <= 2
    ? html`<span class="pnx-icon-chip">${text(value)}</span>`
    : NONE;
}
