// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_FILES,
  ENV_NAMES,
  ENV_PAGES,
  LOOK_COLOUR,
  LOOK_GRID,
  LOOK_MARK,
  LOOK_MOTION,
  LOOK_SPACING,
  LOOK_STAGE,
  LOOK_TYPE,
} from './generated';

const ASSETS = `${ENV_FILES.assetsDir}/` as const;

/**
 * The one place for render values: stage geometry, type scale, spacing, motion and limits. CSS
 * generators read from here, so a design token changes in exactly one line.
 */
export const RENDER_DEFAULTS = {
  stage: {
    width: LOOK_STAGE.width,
    heights: LOOK_STAGE.heights,
    fill: LOOK_STAGE.fill,
    safe: LOOK_STAGE.safe,
    grid: LOOK_GRID,
    spacing: LOOK_SPACING,
  },
  /** Type scale in px at 1920 wide, from the design system. Themes scale titles and body. */
  type: LOOK_TYPE,
  motion: LOOK_MOTION,
  /** Build-time auto-fit: the longest text that keeps each size step, in characters. */
  fit: {
    hero: [36, 52, 70],
    statement: [80, 120, 160],
    quote: [90, 150, 200],
    /** Font size factor per step, step 0 is the full size. */
    scale: [1, 0.875, 0.75, 0.64],
  },
  /** Ids the pages use themselves. Slide ids always start with `s-`, so they never collide. */
  reservedIds: ['pnx-data', 'pnx-slides', 'pnx-notes-root'],
  /** Fixed colours of surfaces that no theme restyles: the QR card is always dark on light so scanners read it. */
  colour: LOOK_COLOUR,
  images: {
    maxBytes: 8 * 1024 * 1024,
    /** Narrower images look soft on a projector. */
    minWidth: 1600,
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'],
  },
  /** Video files of video slides: what a single page takes, and where a folder gets a hint. */
  video: {
    singleFileMaxBytes: 16 * 1024 * 1024,
    folderWarnBytes: 200 * 1024 * 1024,
    mimeTypes: ['video/mp4', 'video/webm'],
    /** Major brands of mp4 files that carry video. */
    videoBrands: [
      'isom',
      'iso2',
      'iso4',
      'iso5',
      'iso6',
      'mp41',
      'mp42',
      'avc1',
      'M4V ',
      'M4VH',
      'M4VP',
      'MSNV',
      'dash',
    ],
  },
  /** The longest address of a demo slide, the same limit as every other address. */
  demo: { maxUrl: 300 },
  qr: {
    /** Quiet zone in modules, required by the QR standard. */
    quietZone: 4,
    maxBytes: 271,
  },
  /** Names of the files in the default (multi-file) output. */
  files: {
    deck: ENV_PAGES.deck,
    notes: ENV_PAGES.notes,
    css: `${ASSETS}${ENV_NAMES.css}`,
    deckJs: `${ASSETS}${ENV_NAMES.deckJs}`,
    notesJs: `${ASSETS}${ENV_NAMES.notesJs}`,
    assetDir: ASSETS,
  },
  /** CSS class the runtime puts on the visible slide. Entrance animations hang on it. */
  activeClass: 'is-active',
  /** Contrast minimums (WCAG 2.2) the built-in themes must meet. */
  contrast: { text: 7, secondary: 4.5, accent: 4.5, large: 3, onAccent: 4.5 },
  /** Fallback seconds per slide when the deck has neither timing nor duration. */
  timing: { fallbackSeconds: 60 },
  notes: { maxParagraphs: 40 },
} as const;

/** The pnyx mark in the corner of every slide. Sizes are px at 1920 wide, like the rest of the stage. */
export const MARK_DEFAULTS = {
  /** The mark sits in the bottom right corner. */
  corner: 'bottom-right',
  /** Offsets from the stage edge. Sideways it follows the slide padding, which is the safe margin. */
  offset: LOOK_MARK.offset,
  /** Height of the logo mark, the gap and the size of the wordmark beside it. */
  logoHeight: LOOK_MARK.logoHeight,
  gap: LOOK_MARK.gap,
  fontSize: LOOK_MARK.fontSize,
  opacity: LOOK_MARK.opacity,
  /** The highest z-index there is, so a slide stylesheet cannot cover the mark. */
  zIndex: LOOK_MARK.zIndex,
  /** The same path as `assets/logo/mark-currentcolor.svg`. */
  viewBox: '14 8 68 84',
  path: 'M14 8H56A26 26 0 1 1 56 60H54V82H64V92H14V82H24V16H14ZM35 16H43V82H35ZM54 18H56A16 16 0 1 1 56 50H54Z',
  word: 'pnyx',
} as const;
