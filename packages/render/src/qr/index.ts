// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { RENDER_DEFAULTS } from '../config/defaults';
import { esc, staticHtml } from '../html/safe';
import type { Html } from '../html/safe';
import { buildCodewords, choosePlan } from './codewords';
import { buildMatrix } from './matrix';
import type { Grid } from './matrix';

/** The module grid for a text, or undefined when it is longer than the largest supported code. */
export function qrMatrix(value: string): Grid | undefined {
  const bytes = new TextEncoder().encode(value);
  const plan = choosePlan(bytes.length);
  if (plan === undefined) return undefined;
  return buildMatrix(plan.version, plan.level, buildCodewords(bytes, plan));
}

/** Length in UTF-8 bytes, which is what the QR capacity counts. */
export const qrBytes = (value: string): number => new TextEncoder().encode(value).length;

/**
 * A QR code as inline SVG with a quiet zone. Dark modules use `currentColor`, the background is
 * drawn by the surrounding CSS. One path with horizontal runs keeps the file small.
 */
export function qrSvg(value: string, label: string): Html | undefined {
  const grid = qrMatrix(value);
  if (grid === undefined) return undefined;
  const quiet = RENDER_DEFAULTS.qr.quietZone;
  const size = grid.length + quiet * 2;
  const parts: string[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] !== true) {
        x += 1;
        continue;
      }
      const start = x;
      while (row[x] === true) x += 1;
      parts.push(`M${start + quiet} ${y + quiet}h${x - start}v1h-${x - start}z`);
    }
  });
  return staticHtml(
    `<svg class="pnx-qr-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><path fill="currentColor" d="${parts.join('')}"/></svg>`,
  );
}
