// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { RENDER_DEFAULTS } from '../config/defaults';

const T = RENDER_DEFAULTS.type;
const S = RENDER_DEFAULTS.stage.safe;
const K = RENDER_DEFAULTS.colour;

/** Type scale tokens and the fixed colours (paper, QR ink, shadow tints). Titles and body scale with the theme, the footer and captions do not. */
export function tokenCss(): string {
  const title = (px: number): string => `calc(${px}px*var(--pnx-scale-title))`;
  const body = (px: number): string => `calc(${px}px*var(--pnx-scale-body))`;
  return `:root{--pnx-fs-hero:${title(T.hero)};--pnx-fs-statement:${title(T.statement)};--pnx-fs-number:${title(T.bigNumber)};--pnx-fs-h1:${title(T.h1)};--pnx-fs-h2:${title(T.h2)};--pnx-fs-title:${title(T.title)};--pnx-fs-h3:${title(T.h3)};--pnx-fs-body:${body(T.body)};--pnx-fs-small:${body(T.bodySmall)};--pnx-fs-caption:${T.caption}px;--pnx-fs-footer:${T.footer}px;--pnx-transition-duration:${RENDER_DEFAULTS.motion.slideMs}ms;--pnx-vt-ms:var(--pnx-transition-duration);--pnx-safe-top:${S.top}px;--pnx-safe-bottom:${S.bottom}px;--pnx-paper:${K.paper};--pnx-paper-ink:${K.ink};--pnx-shade:${K.shade};--pnx-shade-cool:${K.shadeCool}}`;
}

/**
 * The stage is scaled to fit the smaller screen side, so on a 16:9 screen a taller stage (16:10,
 * 4:3) shrinks all its text. The footer and the kicker are the smallest text, so they grow by the
 * height ratio to the 16:9 stage and keep the effective size a 16:9 deck has. Nothing for 16:9.
 */
export function liftCss(aspect: keyof typeof RENDER_DEFAULTS.stage.heights): string {
  const heights = RENDER_DEFAULTS.stage.heights;
  const lift = Math.round((heights[aspect] / heights['16:9']) * 1e4) / 1e4;
  if (lift === 1) return '';
  return `.pnx-foot{font-size:calc(var(--pnx-fs-footer)*${lift})}.pnx-kicker{font-size:calc(${T.caption - 2}px*${lift})}`;
}
