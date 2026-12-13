// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { LOOK_UI_PREVIEW_OUTLINE, LOOK_UI_PREVIEW_TRACK } from '../../config/generated';
import { svg } from '../../dom/h';
import { type Oklch, oklchCss } from '../logic/colour';
import { el } from './dom';
import type { Translate } from '../../dom/data';

/** The live preview of an accent: a button, link text, a switch and a progress bar. */
export function accentPreview(doc: Document, t: Translate, cur: Oklch): HTMLElement[] {
  const c = oklchCss(cur);
  const ink = oklchCss({ l: cur.l > 0.62 ? 0.18 : 0.98, c: 0.02, h: cur.h });
  const b = el(doc, 'span', { class: 'b' }, t('ui.cpick.button'));
  b.style.background = c;
  b.style.color = ink;
  const a = el(doc, 'span', { class: 'a' }, t('ui.cpick.link'));
  a.style.color = c;
  const tg = el(doc, 'span', { class: 't' });
  tg.style.background = c;
  const fill = el(doc, 'i');
  fill.style.background = c;
  const bar = el(doc, 'div', { class: 'bar' }, fill);
  bar.style.background = LOOK_UI_PREVIEW_TRACK;
  return [el(doc, 'div', { class: 'acc' }, b, a, tg), bar];
}

/** The live preview of an ink colour: a stroke and a dot on a slide background. */
export function inkPreview(doc: Document, cur: Oklch): SVGElement {
  const c = oklchCss(cur);
  const root = svg(doc, 'svg', { viewBox: '0 0 276 64', width: '100%', height: 64 });
  root.append(
    svg(doc, 'path', {
      d: 'M14 44 C60 8 90 60 130 30 S200 10 262 38',
      fill: 'none',
      stroke: c,
      'stroke-width': 6,
      'stroke-linecap': 'round',
    }),
    svg(doc, 'circle', {
      cx: 224,
      cy: 40,
      r: 9,
      fill: c,
      stroke: LOOK_UI_PREVIEW_OUTLINE,
      'stroke-width': 2,
    }),
  );
  return root;
}

/** The before and after chips of the picker. */
export function compareChips(doc: Document, before: Oklch, cur: Oklch): HTMLElement[] {
  return [before, cur].map((v) => {
    const i = el(doc, 'i');
    i.style.background = oklchCss(v);
    return i;
  });
}
