// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Box } from '../types';
import type { customParts, imageBlocks, measureSlide } from './slide';
import type { drawingParts, svgTextBlock, svgTextBlocks } from './svg-text';
import type { coloredWords, roleOf, textBlock, textBlocks } from './texts';

// Everything in this folder runs inside the page through `page.evaluate`, as a string made from
// `Function.prototype.toString`. A function here may only touch its own arguments and browser
// globals. It must never reference a module-level name, an import or another function: functions
// that need one receive it through the `Helpers` argument.

/** The page functions that call each other, wired together in bundle.ts. */
export interface Helpers {
  readonly selOf: typeof selOf;
  readonly toRgb: typeof toRgb;
  readonly boxOf: typeof boxOf;
  readonly missingGlyphs: typeof missingGlyphs;
  readonly backgroundOf: typeof backgroundOf;
  readonly wordBoxesOf: typeof wordBoxesOf;
  readonly svgFit: typeof svgFit;
  readonly textBlocks: typeof textBlocks;
  readonly textBlock: typeof textBlock;
  readonly coloredWords: typeof coloredWords;
  readonly roleOf: typeof roleOf;
  readonly measureSlide: typeof measureSlide;
  readonly imageBlocks: typeof imageBlocks;
  readonly customParts: typeof customParts;
  readonly svgTextBlocks: typeof svgTextBlocks;
  readonly svgTextBlock: typeof svgTextBlock;
  readonly drawingParts: typeof drawingParts;
}

/** A CSS selector for an element, relative to a slide, at most three levels deep. */
export function selOf(el: Element, root: Element): string {
  const parts: string[] = [];
  let node: Element | null = el;
  while (node !== null && node !== root && parts.length < 3) {
    const cls =
      typeof node.className === 'string'
        ? node.className.split(/\s+/).find((c) => c.startsWith('pnx-') && c !== 'pnx-slide')
        : undefined;
    const parent: Element | null = node.parentElement;
    const index = parent === null ? 1 : Array.prototype.indexOf.call(parent.children, node) + 1;
    parts.unshift(
      `${node.tagName.toLowerCase()}${cls === undefined ? '' : `.${cls}`}:nth-child(${index})`,
    );
    node = parent;
  }
  return `#${root.id} ${parts.join(' > ')}`.trim();
}

/** Any CSS colour as `rgba(r, g, b, a)` in sRGB, through a one pixel canvas. */
export function toRgb(css: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx === null) return css;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = 'black';
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgba(${r}, ${g}, ${b}, ${Math.round((a / 255) * 100) / 100})`;
}

/** A rectangle relative to the origin of a slide. */
export function boxOf(rect: DOMRect, origin: DOMRect): Box {
  return { x: rect.left - origin.left, y: rect.top - origin.top, w: rect.width, h: rect.height };
}

/** True when a Cyrillic character of the text is drawn as the missing-glyph box of its font. */
export function missingGlyphs(font: string, text: string): boolean {
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx === null) return false;
  const draw = (ch: string): string => {
    ctx.clearRect(0, 0, 48, 48);
    ctx.font = font;
    ctx.fillText(ch, 4, 36);
    return ctx.getImageData(0, 0, 48, 48).data.join(',');
  };
  // U+0378 is unassigned, so it is always drawn as the box of the first font that has one.
  const tofu = draw('͸');
  const seen = new Set<string>();
  for (const ch of text) {
    if (ch < 'Ѐ' || ch > 'ӿ' || seen.has(ch)) continue;
    seen.add(ch);
    if (draw(ch) === tofu) return true;
  }
  return false;
}

/** The nearest opaque background colour at or above an element, transparent when there is none. */
export function backgroundOf(el: Element, h: Pick<Helpers, 'toRgb'>): string {
  for (let up: Element | null = el; up !== null; up = up.parentElement) {
    const color = h.toRgb(getComputedStyle(up).backgroundColor);
    if (!color.endsWith(', 0)')) return color;
  }
  return h.toRgb('transparent');
}

/** Appends the rectangle of each word of a text node, up to `maxWords` in `into`, with colour index `c`. */
export function wordBoxesOf(
  node: Text,
  origin: DOMRect,
  maxWords: number,
  c: number,
  into: (Box & { c: number })[],
  h: Pick<Helpers, 'boxOf'>,
): void {
  const range = document.createRange();
  for (const m of node.data.matchAll(/\S+/g)) {
    if (into.length >= maxWords) break;
    range.setStart(node, m.index);
    range.setEnd(node, m.index + m[0].length);
    const rect = range.getClientRects()[0];
    if (rect !== undefined && rect.width > 0) into.push({ ...h.boxOf(rect, origin), c });
  }
}

/** Scale of an SVG with a viewBox as drawn on screen, and where the picture starts inside its box. */
export function svgFit(
  svg: SVGSVGElement,
): { scale: number; dx: number; dy: number; rect: DOMRect } | undefined {
  const view = svg.viewBox.baseVal;
  const rect = svg.getBoundingClientRect();
  if (view.width === 0 || view.height === 0 || rect.width === 0) return undefined;
  const scale = Math.min(rect.width / view.width, rect.height / view.height);
  // `xMidYMin meet`, the alignment of every drawing pnyx makes.
  return {
    scale,
    dx: (rect.width - view.width * scale) / 2 - view.x * scale,
    dy: -view.y * scale,
    rect,
  };
}
