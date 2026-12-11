// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from '../dom/env';

/**
 * The icons only the speaker page uses, on the 24 grid and stroke of `dom/icons.ts`. They live here
 * so the deck bundle does not carry them.
 */
const PATHS = {
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  swap: 'M7 7h13l-3-3M17 17H4l3 3',
  layout: 'M4 5h16v14H4zM10 5v14M10 11h10',
  notes: 'M5 4h14v16H5zM8.5 9h7M8.5 12.5h7M8.5 16h4',
  slide: 'M3 6h18v11H3zM9 21h6M12 17v4',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  present: 'M3 5h18v11H3zM8 20h8M12 16v4M10 8.5v5l4-2.5z',
  max: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  close: 'M6 6l12 12M18 6L6 18',
  save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  reset: 'M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5',
  chevron: 'M6 9l6 6 6-6',
  eraseMarks: 'M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  timer: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 1.5h6',
} as const;

export type SpeakerIcon = keyof typeof PATHS;

/** An inline SVG icon of the speaker page, hidden from assistive technology like its label's twin. */
export function sicon(env: Env, name: SpeakerIcon): SVGElement {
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
