// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

export interface StageFit {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

/** The most a covering fit may crop of the canvas, as a share: the rounding of a whole-unit canvas. */
const COVER_TOLERANCE = 0.01;

/**
 * Scale a w x h stage into a vw x vh viewport, centred, keeping the aspect ratio (letterbox).
 * With `cover`, a canvas whose shape differs from the viewport by no more than the rounding of its
 * whole-unit size is scaled to fill the viewport, so no hairline of another colour shows at an edge.
 * A larger difference still letterboxes: the canvas is never cropped by more than that rounding.
 */
export function fitStage(vw: number, vh: number, w: number, h: number, cover = false): StageFit {
  if (vw <= 0 || vh <= 0 || w <= 0 || h <= 0) return { scale: 0, x: 0, y: 0 };
  const contain = Math.min(vw / w, vh / h);
  const fill = Math.max(vw / w, vh / h);
  const scale = cover && fill / contain <= 1 + COVER_TOLERANCE ? fill : contain;
  return { scale, x: (vw - w * scale) / 2, y: (vh - h * scale) / 2 };
}

/** The window height the chrome is drawn for, and the largest factor it grows to on a taller window. */
const CHROME_BASE_HEIGHT = 900;
const CHROME_MAX_SCALE = 1.6;

/**
 * The factor the page chrome (controls, counter, handle) grows by in a window `vh` px high, so its
 * icons keep their share of the screen on a large display. 1 up to 900 px, at most 1.6.
 */
export function chromeScale(vh: number): number {
  if (!(vh > 0)) return 1;
  return Math.min(CHROME_MAX_SCALE, Math.max(1, vh / CHROME_BASE_HEIGHT));
}

/** The slide aspect keywords of the theme schema. */
export const ASPECTS = {
  '16:9': { w: 1920, h: 1080 },
  '16:10': { w: 1920, h: 1200 },
  '4:3': { w: 1920, h: 1440 },
} as const;

/** How a `fill` stage follows the window: the smallest canvas and the range of shapes (w / h). */
export interface FillRange {
  readonly w: number;
  readonly h: number;
  readonly min: number;
  readonly max: number;
}

/**
 * The design canvas of a `fill` stage in a vw x vh window. The window's shape is clamped to the
 * range, so a window beyond it letterboxes. The canvas never gets smaller than the base canvas:
 * a shape wider than the base keeps the base height and widens, a narrower one keeps the base
 * width and grows taller, like the 16:10 and 4:3 stages. So a layout never gets less room than
 * on the base canvas, and text scales with the stage height on wide windows. Whole px, because the
 * canvas size is a CSS length that layouts divide.
 */
export function fillCanvas(vw: number, vh: number, range: FillRange): { w: number; h: number } {
  if (!(vw > 0 && vh > 0 && range.w > 0 && range.h > 0)) return { w: range.w, h: range.h };
  const lo = Math.min(range.min, range.max);
  const hi = Math.max(range.min, range.max);
  const shape = Math.min(hi, Math.max(lo, vw / vh));
  return shape >= range.w / range.h
    ? { w: Math.round(range.h * shape), h: range.h }
    : { w: range.w, h: Math.round(range.w / shape) };
}

/**
 * The canvas of the page data's stage: a fixed frame itself, a `fill` stage the canvas of its
 * export window, which the speaker preview and the thumbnails show.
 */
export function canvasOf(aspect: {
  readonly w: number;
  readonly h: number;
  readonly fill?: FillRange | undefined;
}): { w: number; h: number } {
  return aspect.fill === undefined
    ? { w: aspect.w, h: aspect.h }
    : fillCanvas(aspect.w, aspect.h, aspect.fill);
}
