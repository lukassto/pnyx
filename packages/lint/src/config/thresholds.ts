// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import { LOOK_STAGE } from './generated';

/**
 * Every number the lint rules judge against. Limits that the schema already knows come from
 * core's DEFAULTS, the rest are design system values of the fixed frames, 1920 units wide, and
 * shares of the stage for the fill stage, see `stageLimits`.
 */
export const THRESHOLDS = {
  stage: { width: LOOK_STAGE.width, height: LOOK_STAGE.heights['16:9'], deviceScaleFactor: 1 },
  /** The windows a `fill` deck is measured at. */
  fillViewports: LOOK_STAGE.fill.lint,
  /**
   * The fill stage is judged relative to its size: shares of the reference height, the stage height
   * but at most 9/16 of its width, so a tall phone canvas is judged like a 16:9 screen.
   */
  fillShares: { fontMin: 0.014, bodyMin: 0.02, safe: 0.02 },
  /** Safe area in px of a fixed frame: sides and top/bottom. The footer lives in the bottom margin. */
  safe: { x: LOOK_STAGE.safe.x, y: LOOK_STAGE.safe.top },
  font: { min: 22, bodyMin: 32, bodyMinWords: 6, sizeTolerance: 2 },
  /** Range rectangles are taller than the glyphs. The ink starts this share of the font size inside. */
  ink: { inset: 0.12 },
  contrast: { normal: 4.5, large: 3, largePx: 24, largeBoldPx: 18.66, boldWeight: 700 },
  /** Fewest words on the last line of a wrapped block. */
  lastLineWords: 2,
  titleMaxLines: 3,
  /** Images may be shown up to 10 percent larger than their pixels, the design asks for 1600 px. */
  image: { maxStretch: 0.02, minScale: 0.9 },
  alignment: { titleX: 1, grid: 8, gridTolerance: 1, equalHeight: 1 },
  overlap: { minArea: 16, minShare: 0.1 },
  /** Per slide: fonts and sizes beyond the design system. */
  families: 2,
  sizes: 3,
  density: { maxTextShare: 0.35 },
  fill: { minShare: 0.65 },
  columnBalance: { minShare: 0.6 },
  heroStreak: 2,
  repeatedLayout: 2,
  notes: {
    maxWords: 300,
    /** Reading speed in words per minute used to test notes against the slide timing. */
    wordsPerMinute: 150,
    /** Words that do not count as a script yet. */
    minCheckedWords: 40,
  },
  /** Words limits come from the schema so lint and schema never disagree. */
  words: DEFAULTS.words,
  /** Layout types whose big type fills the slide on purpose. */
  heroTypes: ['title', 'section', 'statement', 'stat', 'quote', 'closing'],
  /** Layout types that carry no visual element by design and are exempt from `no-visual`. */
  textOnlyTypes: [
    'qr',
    'links',
    'title',
    'section',
    'statement',
    'stat',
    'quote',
    'closing',
    'agenda',
  ],
  /** Layout types that fill the frame on purpose, exempt from `low-fill`. */
  sparseTypes: ['qr', 'title', 'section', 'statement', 'stat', 'quote', 'closing', 'agenda'],
} as const;

/** Selectors of the markup that `@pnyx/render` produces, handed to the browser as data. */
export const SELECTORS = {
  slide: 'section.pnx-slide',
  title: 'h1, h2, .pnx-hero, .pnx-heading',
  footer: '.pnx-foot, .pnx-logo, [data-pnx-watermark]',
  caption: 'figcaption, [class*="caption"], [class*="kicker"], [class*="link-note"], .pnx-cite',
  cards: '.pnx-card, .pnx-step, .pnx-event, .pnx-node',
  columns: '.pnx-side, .pnx-col-hl, .pnx-shot',
  visuals:
    'img, svg:not(.pnx-ico), canvas, pre, table, .pnx-card, .pnx-step, .pnx-node, .pnx-event, .pnx-qr-card, .pnx-side',
  presenter: '[data-presenter], .pnx-presenter',
  custom: '[data-custom]',
  code: 'pre, .pnx-code-wrap',
  skipText: 'script, style, template, noscript, svg, .pnx-ico',
  /** Drawings made by pnyx (charts, diagrams): their text is measured through `svgTextBlocks`. */
  drawings: 'svg.pnx-chart-svg, svg.pnx-diagram-svg',
} as const;

export type Selectors = typeof SELECTORS;

/** Custom properties that hold the theme colours, read in the browser to judge token use. */
export const TOKEN_VARS = [
  '--pnx-bg',
  '--pnx-bg-alt',
  '--pnx-surface',
  '--pnx-ink',
  '--pnx-muted',
  '--pnx-dim',
  '--pnx-accent',
  '--pnx-accent-alt',
  '--pnx-on-accent',
  '--pnx-good',
  '--pnx-bad',
  '--pnx-line',
] as const;

/** Upper bound of words measured per block, so a huge custom block cannot stall the lint. */
export const MAX_WORDS_PER_BLOCK = 400;

/** Font sizes and the safe margin a stage is judged against, in design units. */
export function stageLimits(stage: { w: number; h: number; fill?: boolean | undefined }): {
  fontMin: number;
  bodyMin: number;
  safeX: number;
  safeY: number;
} {
  const T = THRESHOLDS;
  if (stage.fill !== true)
    return { fontMin: T.font.min, bodyMin: T.font.bodyMin, safeX: T.safe.x, safeY: T.safe.y };
  const ref = Math.min(stage.h, (stage.w * 9) / 16);
  const share = (n: number): number => Math.round(ref * n * 10) / 10;
  return {
    fontMin: share(T.fillShares.fontMin),
    bodyMin: share(T.fillShares.bodyMin),
    safeX: share(T.fillShares.safe),
    safeY: share(T.fillShares.safe),
  };
}
