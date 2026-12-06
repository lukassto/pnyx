// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Selectors } from '../config/thresholds';
import type { Box } from '../types';
import type { Helpers } from './dom-measure';
import type { RawText } from './raw';

// Runs inside the page like the other files of this folder: only arguments and browser globals.

/** Text blocks of one slide: every block-level element that holds text. */
export function textBlocks(
  slide: Element,
  sel: Selectors,
  maxWords: number,
  h: Helpers,
): RawText[] {
  const origin = slide.getBoundingClientRect();
  const out: RawText[] = [];
  for (const el of Array.from(slide.querySelectorAll('*'))) {
    const block = h.textBlock(el, slide, origin, sel, maxWords, h);
    if (block !== undefined) out.push(block);
  }
  return out;
}

/**
 * The text of one block-level element, or undefined when it holds none that is drawn. The words of
 * its text nodes (and of inline children) are measured one by one, so Node can count lines.
 */
export function textBlock(
  el: Element,
  slide: Element,
  origin: DOMRect,
  sel: Selectors,
  maxWords: number,
  h: Helpers,
): RawText | undefined {
  const isInline = (node: Element): boolean => getComputedStyle(node).display === 'inline';
  const textNodes = (root: Element, into: Text[]): void => {
    for (const child of Array.from(root.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) into.push(child as Text);
      else if (child instanceof Element && isInline(child) && !child.matches(sel.skipText)) {
        textNodes(child, into);
      }
    }
  };
  if (el.matches(sel.skipText) || el.closest(sel.skipText) !== null || isInline(el)) return;
  const nodes: Text[] = [];
  textNodes(el, nodes);
  const live = nodes.filter((n) => n.data.trim() !== '');
  const style = getComputedStyle(el);
  if (style.visibility === 'hidden' || style.display === 'none') return;
  const words = h.coloredWords(live, el, origin, maxWords, h);
  if (words.wordBoxes.length === 0) return;
  const text = words.text;
  const family = `${style.fontWeight} ${Number.parseFloat(style.fontSize)}px ${style.fontFamily}`;
  const inScope = (selector: string): boolean => el.closest(selector) !== null;
  const cyrillic = /[Ѐ-ӿ]/.test(text);
  return {
    sel: h.selOf(el, slide),
    role: h.roleOf(el, sel),
    fontSize: Number.parseFloat(style.fontSize),
    weight: Number.parseInt(style.fontWeight, 10),
    family: style.fontFamily,
    colors: words.colors,
    opacity: Number.parseFloat(style.opacity),
    bg: h.backgroundOf(el, h),
    text: text.slice(0, 80),
    align: style.textAlign,
    cyrillic,
    glyphsOk: !cyrillic || (document.fonts.check(family, text) && !h.missingGlyphs(family, text)),
    emoji: (text.match(/\p{Emoji_Presentation}|\p{Extended_Pictographic}️/gu) ?? []).length,
    code: inScope(sel.code),
    decor: inScope('[aria-hidden="true"]'),
    wordBoxes: words.wordBoxes,
  };
}

/** The word rectangles, the distinct fill colours and the whitespace-normalised text of text nodes. */
export function coloredWords(
  nodes: readonly Text[],
  el: Element,
  origin: DOMRect,
  maxWords: number,
  h: Helpers,
): { wordBoxes: (Box & { c: number })[]; colors: string[]; text: string } {
  const wordBoxes: (Box & { c: number })[] = [];
  const colors: string[] = [];
  let text = '';
  for (const node of nodes) {
    const own = getComputedStyle(node.parentElement ?? el);
    // The fill colour is what is drawn, `color` alone misses gradient text.
    const fill = h.toRgb(own.webkitTextFillColor || own.color);
    if (!colors.includes(fill)) colors.push(fill);
    text += `${node.data} `;
    h.wordBoxesOf(node, origin, maxWords, colors.indexOf(fill), wordBoxes, h);
  }
  return { wordBoxes, colors, text: text.replace(/\s+/g, ' ').trim() };
}

/** Where a text sits on the slide: footer, title, caption or body. */
export function roleOf(el: Element, sel: Selectors): 'footer' | 'title' | 'caption' | 'body' {
  if (el.closest(sel.footer) !== null) return 'footer';
  if (el.closest(sel.title) !== null) return 'title';
  if (el.closest(sel.caption) !== null) return 'caption';
  return 'body';
}
