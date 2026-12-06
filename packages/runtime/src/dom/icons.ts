// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from './env';

/** One path per icon on a 24 grid, drawn with a 1.7 round stroke. */
const PATHS = {
  pointer: 'M6 3l12 8.5-5.2 1.2L16 19.5l-2.4 1.1-3.2-6.8L6 17.5z',
  laser:
    'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8',
  pen: 'M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19zM14 7l3 3',
  highlighter: 'M9 20H4v-4l9.5-9.5 4 4zM13 7l4 4M13 20h7',
  eraser: 'M8 20h12M5 15l8.5-8.5a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 19H8z',
  mark: 'M12 21s6-5.2 6-10a6 6 0 0 0-12 0c0 4.8 6 10 6 10zM12 9.5a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z',
  undo: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  redo: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
  clear: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.6 9.4a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1.1 1-1.1 1.8M12 16.8h.01',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  overview: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4l13 8-13 8z',
} as const;

export type IconName = keyof typeof PATHS;

export function icon(env: Env, name: IconName): SVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = env.doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `pnx-ic pnx-ic-${name}`);
  const path = env.doc.createElementNS(ns, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}
