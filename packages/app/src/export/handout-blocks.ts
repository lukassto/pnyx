// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import type { HandoutInput } from '../ports';
import { fitAspect } from './handout-geometry';
import type { Rect } from './handout-geometry';
import type { DrawItem } from './handout-items';
import { fitText, wrapText } from './text-wrap';
import type { Measure } from './text-wrap';

const H = APP_DEFAULTS.handout;
const RULE_SPACING = H.notesPt.max * H.lineGap * 1.8;

export type Slide = HandoutInput['slides'][number];

export const heading = (slide: Slide): string => `${slide.number}. ${slide.title}`;

/** The largest font size from max to min at which the text fits the box, else the cut text at min. */
export function fitBlock(
  text: string,
  box: { w: number; h: number },
  measure: Measure,
): { size: number; lines: string[]; truncated: boolean } {
  for (let size: number = H.notesPt.max; size >= H.notesPt.min; size -= 0.5) {
    const lines = wrapText(text, box.w, size, measure);
    if (lines.length * size * H.lineGap <= box.h) return { size, lines, truncated: false };
  }
  const size = H.notesPt.min;
  const room = Math.max(1, Math.floor(box.h / (size * H.lineGap)));
  const lines = wrapText(text, box.w, size, measure).slice(0, room);
  const last = lines.at(-1) ?? '';
  lines[lines.length - 1] = fitText(`${last} …`, box.w, size, measure);
  return { size, lines, truncated: true };
}

export function textLines(
  lines: readonly string[],
  x: number,
  top: number,
  size: number,
): DrawItem[] {
  return lines.map((text, i) => ({
    kind: 'text',
    x,
    y: top + size + i * size * H.lineGap,
    size,
    text,
    tone: 'ink',
  }));
}

export function ruledLines(
  x: number,
  w: number,
  top: number,
  bottom: number,
  max: number,
): DrawItem[] {
  const count = Math.min(max, Math.floor((bottom - top) / RULE_SPACING));
  return Array.from({ length: Math.max(0, count) }, (_, i) => ({
    kind: 'rule',
    x1: x,
    x2: x + w,
    y: top + (i + 1) * RULE_SPACING,
    tone: 'frame',
  }));
}

export function thumb(index: number, area: Rect, aspect: number): { items: DrawItem[]; box: Rect } {
  const box = fitAspect(area, aspect);
  return {
    box,
    items: [
      { kind: 'image', slide: index, ...box },
      { kind: 'frame', ...box },
    ],
  };
}
