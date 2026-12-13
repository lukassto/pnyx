// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { el } from '../kit/dom';
import { type Node, isSplit } from '../logic/tree';

/**
 * A small picture of an arrangement: splits as flex boxes sized by their ratios, each area tinted
 * by its first panel, with a dash per tab when it holds several.
 */
export function thumbTree(doc: Document, n: Node): HTMLElement {
  if (!isSplit(n))
    return el(
      doc,
      'div',
      { class: 'pnx-ui-tt-area', 'data-p': n.area[0] ?? 'notes' },
      n.area.length > 1 ? n.area.map(() => el(doc, 'b')) : null,
    );
  const d = el(doc, 'div', { class: 'pnx-ui-tt-split', 'data-dir': n.dir });
  for (const p of n.parts) {
    const part = el(doc, 'div', { class: 'pnx-ui-tt-part' }, thumbTree(doc, p.node));
    part.style.flex = `${p.ratio} 1 0`;
    d.append(part);
  }
  return d;
}
