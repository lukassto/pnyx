// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { qrSvg } from '@pnyx/render';
import { APP_DEFAULTS } from '../config/defaults';

const RUN = /M(\d+) (\d+)h(\d+)v1h-\d+z/g;

/** The dark modules of the SVG as a grid of booleans, row by row. */
function moduleGrid(svg: string): { grid: boolean[][]; size: number } {
  const size = Number(/viewBox="0 0 (\d+)/.exec(svg)?.[1]);
  const grid = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  for (const m of svg.matchAll(RUN)) {
    const [x, y, w] = [Number(m[1]), Number(m[2]), Number(m[3])];
    for (let i = 0; i < w; i++) {
      const row = grid[y];
      if (row !== undefined) row[x + i] = true;
    }
  }
  return { grid, size };
}

/** A QR code as lines of half-block characters, built from the SVG that the renderer draws. */
export function qrLines(text: string): string[] | undefined {
  const svg = qrSvg(text, '');
  if (svg === undefined) return undefined;
  const { grid, size } = moduleGrid(svg);
  const [both, top, bottom, none] = [
    APP_DEFAULTS.qr.dark,
    APP_DEFAULTS.qr.half[0],
    APP_DEFAULTS.qr.half[1],
    APP_DEFAULTS.qr.light,
  ];
  const lines: string[] = [];
  // The renderer draws dark on a light quiet zone. A terminal is usually dark, so invert.
  for (let y = 0; y < size; y += 2) {
    let line = '';
    for (let x = 0; x < size; x++) {
      const a = !(grid[y]?.[x] ?? false);
      const b = !(grid[y + 1]?.[x] ?? false);
      line += a && b ? both : a ? top : b ? bottom : none;
    }
    lines.push(line);
  }
  return lines;
}
