// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Selectors } from '../config/thresholds';
import type { CustomPart, ImageBlock, Part } from '../types';
import type { RawSlide } from './raw';
import type { Helpers } from './dom-measure';

interface NotesData {
  readonly slides?: readonly {
    readonly id: string;
    readonly timingSec?: number;
    readonly notesText?: string;
  }[];
}

/** Measures one slide section. Runs in the page, see dom-measure.ts for the rules. */
export function measureSlide(
  slide: Element,
  data: NotesData,
  sel: Selectors,
  maxWords: number,
  h: Helpers,
): RawSlide {
  const origin = slide.getBoundingClientRect();
  const frame = slide.querySelector('.pnx-frame') ?? slide;
  const parts = (selector: string): Part[] =>
    Array.from(slide.querySelectorAll(selector)).map((el) => ({
      sel: h.selOf(el, slide),
      box: h.boxOf(el.getBoundingClientRect(), origin),
    }));
  const record = data.slides?.find((s) => `s-${s.id}` === slide.id);
  const texts = [
    ...h.textBlocks(slide, sel, maxWords, h),
    ...h.svgTextBlocks(slide, sel, maxWords, h),
  ];
  return {
    id: slide.id.replace(/^s-/, ''),
    index: Number(slide.getAttribute('data-index') ?? 0),
    type: slide.getAttribute('data-type') ?? '',
    width: frame.clientWidth,
    height: frame.clientHeight,
    // Decoration outside the frame (glows, rules) may extend the slide, only the frame holds content.
    scrollWidth: frame.scrollWidth,
    scrollHeight: frame.scrollHeight,
    texts,
    images: h.imageBlocks(slide, origin, h),
    cards: parts(sel.cards),
    graphics: h.drawingParts(slide, sel, h),
    columns: parts(sel.columns),
    visuals: slide.querySelectorAll(sel.visuals).length,
    presenter: Array.from(slide.querySelectorAll(sel.presenter)).map((el) => h.selOf(el, slide)),
    custom: h.customParts(slide, sel.custom, h),
    notesWords: (record?.notesText ?? '').split(/\s+/).filter(Boolean).length,
    timingSec: record?.timingSec ?? 0,
  };
}

/**
 * Every image of the slide with its natural and drawn size. Layer pictures are decoration behind
 * the frame, like a background, so they are left out: they may reach the edges by design.
 */
export function imageBlocks(
  slide: Element,
  origin: DOMRect,
  h: Pick<Helpers, 'selOf' | 'boxOf'>,
): ImageBlock[] {
  const content = Array.from(slide.querySelectorAll('img')).filter(
    (img) => img.closest('.pnx-layers') === null,
  );
  return content.map((img) => {
    const rect = img.getBoundingClientRect();
    return {
      sel: h.selOf(img, slide),
      src: img.getAttribute('src') ?? '',
      natW: img.naturalWidth,
      natH: img.naturalHeight,
      w: rect.width,
      h: rect.height,
      box: h.boxOf(rect, origin),
      complete: img.complete && img.naturalWidth > 0,
      fit: getComputedStyle(img).objectFit,
    };
  });
}

/** The author-written parts of the slide, with the ids and classes their markup defines. */
export function customParts(
  slide: Element,
  selector: string,
  h: Pick<Helpers, 'selOf'>,
): CustomPart[] {
  return Array.from(slide.querySelectorAll(selector)).map((el) => ({
    sel: h.selOf(el, slide),
    ids: [el, ...Array.from(el.querySelectorAll('[id]'))]
      .map((n) => n.id)
      .filter((id) => id !== ''),
    classes: [
      ...new Set(
        [el, ...Array.from(el.querySelectorAll('[class]'))].flatMap((n) => Array.from(n.classList)),
      ),
    ],
    html: el.innerHTML.slice(0, 20000),
  }));
}
