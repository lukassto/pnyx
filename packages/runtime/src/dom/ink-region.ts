// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h, setVar } from './h';
import { place } from './ink-marks';

/** The hover or drag box with its label. */
export interface Region {
  readonly el: HTMLElement;
  /** Shows the box and its label in 0..1 stage coordinates, or hides it for null. */
  show(
    r: { x: number; y: number; w: number; h: number } | null,
    label: string,
    eased: boolean,
  ): void;
}

/** The hover or drag box with its label. */
export function createRegion(doc: Document): Region {
  const tag = h(doc, 'span', { class: 'pnx-tag' });
  const el = h(doc, 'div', { class: 'pnx-region', hidden: true }, tag);
  return {
    el,
    show: (r, label, eased) => {
      el.hidden = r === null;
      el.classList.toggle('is-eased', eased);
      tag.textContent = label;
      tag.hidden = label === '';
      if (r === null) return;
      place(el, r.x, r.y);
      setVar(el, '--w', `${r.w * 100}%`);
      setVar(el, '--h', `${r.h * 100}%`);
    },
  };
}
