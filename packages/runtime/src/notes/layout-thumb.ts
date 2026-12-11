// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { svg } from '../dom/h';
import type { LayoutNode, LayoutTree } from '../logic/layout-tree';
import type { Ctx } from './ctx';

/** The size of a thumbnail in its own units; the stylesheet scales it. */
const W = 96;
const H = 60;
const GAP = 2;

/**
 * A tiny picture of an arrangement: one rectangle per area, in the place and share the tree gives
 * it, coloured by its first panel through the stylesheet. Drawn from the tree, so it never differs
 * from what applying the layout shows.
 */
export function layoutThumb(ctx: Ctx, tree: LayoutTree): SVGElement {
  const { doc } = ctx.env;
  const root = svg(doc, 'svg', {
    viewBox: `0 0 ${W} ${H}`,
    class: 'pnx-lthumb',
    'aria-hidden': 'true',
  });
  const draw = (n: LayoutNode, x: number, y: number, w: number, h: number): void => {
    if ('area' in n) {
      root.append(
        svg(doc, 'rect', {
          x: x + GAP / 2,
          y: y + GAP / 2,
          width: Math.max(1, w - GAP),
          height: Math.max(1, h - GAP),
          rx: 2,
          class: 'pnx-lthumb-area',
          'data-panel': n.area[0] ?? '',
        }),
      );
      return;
    }
    let at = 0;
    for (const p of n.parts) {
      const share = p.ratio / 100;
      if (n.dir === 'row') draw(p.node, x + at * w, y, share * w, h);
      else draw(p.node, x, y + at * h, w, share * h);
      at += share;
    }
  };
  draw(tree.root, 0, 0, W, H);
  return root;
}
