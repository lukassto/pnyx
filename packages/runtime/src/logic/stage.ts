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
