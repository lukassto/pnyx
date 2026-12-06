// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { HEX, LOOK_FIELDS, LOOK_NUMBERS, type Look, onColour } from '../logic/look';

/**
 * Put a look on the page: every field as a `data-` attribute that the stylesheet reads (the preset
 * colours live there), the numbers a value stands for as custom properties, and a typed marker
 * colour as variables. The deck page does this with what the speaker sends, it has no settings of
 * its own for the look.
 */
export function applyLook(html: HTMLElement, look: Look): void {
  for (const f of LOOK_FIELDS) html.setAttribute(`data-${f.id.toLowerCase()}`, look[f.id]);
  for (const [id, n] of Object.entries(LOOK_NUMBERS)) {
    const v = n.of[look[id as keyof Look]];
    if (v !== undefined) html.style.setProperty(n.prop, String(v));
  }
  const c = look.markColor;
  const typed = HEX.test(c);
  const vars = {
    '--pnx-anno': c,
    '--pnx-on-anno': typed ? onColour(c) : '',
  };
  for (const [k, v] of Object.entries(vars))
    if (typed) html.style.setProperty(k, v);
    else html.style.removeProperty(k);
}
