// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { staticHtml } from '../html/safe';
import type { Html } from '../html/safe';
import { LUCIDE_PACK } from './lucide';

/** Port for icons. A pack maps a name to inline SVG that uses `currentColor`. */
export interface IconRegistry {
  get(name: string): Html | undefined;
  /** Every name, sorted. Used for "did you mean" hints. */
  names?(): readonly string[];
}

const svg = (path: string): Html =>
  staticHtml(
    `<svg class="pnx-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`,
  );

/** A few small icons the renderers use themselves. Packs can be layered on top. */
const BUILTIN: Readonly<Record<string, Html>> = {
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  'arrow-right': svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  dot: svg('<circle cx="12" cy="12" r="3.5" fill="currentColor"/>'),
  star: svg(
    '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
  ),
  bolt: svg('<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>'),
  shield: svg('<path d="M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6z"/>'),
  file: svg('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>'),
};

/**
 * The icons that ship with render (the Lucide subset, then the small built-in set that layouts
 * use), with optional packs on top. Later packs win, so existing layouts keep their icons.
 */
export function createIconRegistry(
  ...packs: readonly Readonly<Record<string, Html>>[]
): IconRegistry {
  const merged = new Map<string, Html>();
  for (const pack of [LUCIDE_PACK, BUILTIN, ...packs])
    for (const [name, markup] of Object.entries(pack)) merged.set(name, markup);
  return { get: (name) => merged.get(name), names: () => [...merged.keys()].sort() };
}

/** The registry without project packs. */
export const DEFAULT_ICONS: IconRegistry = createIconRegistry();
