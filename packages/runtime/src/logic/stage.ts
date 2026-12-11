// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

export interface StageFit {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

/** Scale a w x h stage into a vw x vh viewport, centred, keeping the aspect ratio (letterbox). */
export function fitStage(vw: number, vh: number, w: number, h: number): StageFit {
  if (vw <= 0 || vh <= 0 || w <= 0 || h <= 0) return { scale: 0, x: 0, y: 0 };
  const scale = Math.min(vw / w, vh / h);
  return { scale, x: (vw - w * scale) / 2, y: (vh - h * scale) / 2 };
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
