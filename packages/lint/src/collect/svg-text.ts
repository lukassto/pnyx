// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Selectors } from '../config/thresholds';
import type { Box, Part } from '../types';
import type { Helpers } from './dom-measure';
import type { RawText } from './raw';

// Runs inside the page like the other files of this folder: only arguments and browser globals.

/**
 * Text of charts and diagrams: every `<text>` of a drawing. They are labels, so they count as
 * captions and are held to the minimum size, the contrast and the overlap rules.
 */
export function svgTextBlocks(
  slide: Element,
  sel: Selectors,
  maxWords: number,
  h: Helpers,
): RawText[] {
  const origin = slide.getBoundingClientRect();
  const out: RawText[] = [];
  for (const el of Array.from(slide.querySelectorAll(sel.drawings + ' text'))) {
    const block = h.svgTextBlock(el, slide, origin, maxWords, h);
    if (block !== undefined) out.push(block);
  }
  return out;
}

/** One `<text>` of a drawing, with its font size as drawn (user units times the viewBox scale). */
export function svgTextBlock(
  el: Element,
  slide: Element,
  origin: DOMRect,
  maxWords: number,
  h: Helpers,
): RawText | undefined {
  const svg = (el as SVGElement).ownerSVGElement;
  const placed = svg === null ? undefined : h.svgFit(svg);
  if (placed === undefined) return;
  const style = getComputedStyle(el);
  const nodes: Text[] = [];
  const walk = (node: Node): void => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) nodes.push(child as Text);
      else walk(child);
    }
  };
  walk(el);
  const wordBoxes: (Box & { c: number })[] = [];
  let text = '';
  for (const node of nodes.filter((n) => n.data.trim() !== '')) {
    text += `${node.data} `;
    h.wordBoxesOf(node, origin, maxWords, 0, wordBoxes, h);
  }
  if (wordBoxes.length === 0) return;
  return {
    sel: h.selOf(el, slide),
    role: 'caption',
    fontSize: Number.parseFloat(style.fontSize) * placed.scale,
    weight: Number.parseInt(style.fontWeight, 10),
    family: style.fontFamily,
    colors: [h.toRgb(style.fill)],
    opacity: Number.parseFloat(style.opacity),
    bg: h.backgroundOf(el, h),
    text: text.replace(/\s+/g, ' ').trim().slice(0, 80),
    align: style.textAnchor === 'middle' ? 'center' : 'left',
    cyrillic: false,
    glyphsOk: true,
    emoji: 0,
    code: false,
    decor: el.closest('[aria-hidden="true"]') !== null,
    wordBoxes,
  };
}

/** The box that a drawing's marks cover, in slide coordinates, for the fill and safe-area rules. */
export function drawingParts(slide: Element, sel: Selectors, h: Helpers): Part[] {
  const origin = slide.getBoundingClientRect();
  const parts: Part[] = [];
  for (const svg of Array.from(slide.querySelectorAll<SVGSVGElement>(sel.drawings))) {
    const placed = h.svgFit(svg);
    if (placed === undefined) continue;
    const bb = svg.getBBox();
    const box = {
      x: placed.rect.left - origin.left + placed.dx + bb.x * placed.scale,
      y: placed.rect.top - origin.top + placed.dy + bb.y * placed.scale,
      w: bb.width * placed.scale,
      h: bb.height * placed.scale,
    };
    parts.push({ sel: h.selOf(svg, slide), box });
  }
  return parts;
}
