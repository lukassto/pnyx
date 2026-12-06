// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { checkDiagramSource } from '@pnyx/core';
import type { Deck } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../config/defaults';
import { sha256, toHex } from '../csp/sha256';
import type { RenderOptions, ResolvedTheme } from '../types';
import type { DiagramRequest, DiagramTokens } from './types';

const RESERVED = { base: 218, title: 170, caption: 80 };
const DIAGRAM_WIDTH = 1728;

const stack = (family: string, fallback: string, generic: string): string =>
  `'${family}','${fallback}',${generic}`;

function tokens(theme: ResolvedTheme, alt: boolean): DiagramTokens {
  const base = theme.theme.colors;
  const over = alt ? (theme.theme.colorsAlt ?? {}) : {};
  const c = {
    ...base,
    ...Object.fromEntries(Object.entries(over).filter(([, v]) => v !== undefined)),
  };
  const { body, heading } = theme.theme.fonts;
  const dark = (theme.theme.mode === 'dark') !== alt;
  return {
    mode: dark ? 'dark' : 'light',
    bg: c.bg,
    bgAlt: c.bgAlt,
    surface: c.surface,
    ink: c.ink,
    muted: c.muted,
    dim: c.dim,
    accent: c.accent,
    accentAlt: c.accentAlt,
    good: c.good,
    bad: c.bad,
    line: c.line,
    fontBody: stack(body.family, body.cyrillicFallback, body.fallback),
    fontHeading: stack(heading.family, heading.cyrillicFallback, heading.fallback),
  };
}

/** The diagrams of a deck as render requests, in slide order. Slides without a valid kind are skipped. */
export function diagramRequests(
  deck: Deck,
  theme: ResolvedTheme,
  options: Pick<RenderOptions, 'aspect' | 'scheme'> = {},
): DiagramRequest[] {
  const height = RENDER_DEFAULTS.stage.heights[options.aspect ?? theme.theme.aspect];
  const colours = tokens(theme, options.scheme === 'alt');
  const fonts = theme.fonts.map((f) => ({ family: f.family, data: f.data, weights: f.weights }));
  return deck.slides.flatMap((slide) => {
    if (slide.type !== 'diagram') return [];
    const kind = checkDiagramSource(slide.source).kind;
    if (kind === undefined) return [];
    const reserved =
      RESERVED.base +
      (slide.title === undefined ? 0 : RESERVED.title) +
      (slide.caption === undefined ? 0 : RESERVED.caption);
    const h = Math.round(Math.min(1000, Math.max(420, height - reserved)));
    return [
      {
        slide: slide.id,
        source: slide.source,
        kind,
        tokens: colours,
        size: { w: DIAGRAM_WIDTH, h },
        fonts,
      },
    ];
  });
}

/** A stable key of everything that changes the picture, for caches. Fonts count by family only. */
export function diagramKey(request: DiagramRequest, rendererVersion: string): string {
  const body = JSON.stringify([
    rendererVersion,
    request.source,
    request.tokens,
    request.size,
    request.fonts.map((f) => f.family),
  ]);
  return toHex(sha256(new TextEncoder().encode(body)));
}
