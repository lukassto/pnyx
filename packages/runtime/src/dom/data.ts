// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fill } from '../messages';
import type { TbData } from '../types';
import { DEFAULTS } from '../config/defaults';
import type { Env } from './env';

/** Read the JSON data element. Returns null when it is missing or malformed. */
export function readData(doc: Document): TbData | null {
  const el = doc.getElementById('pnx-data');
  if (!el?.textContent) return null;
  try {
    const d = JSON.parse(el.textContent) as TbData;
    return d.v === 1 &&
      Array.isArray(d.slides) &&
      d.slides.length > 0 &&
      d.slides.length <= DEFAULTS.maxSlides
      ? d
      : null;
  } catch {
    return null;
  }
}

/** Looks up an interface message and fills its placeholders. */
export type Translate = (key: string, values?: Record<string, string | number>) => string;

/** The strings come from `data.ui`. A missing key shows the key, which makes the gap visible. */
export const translator =
  (data: TbData): Translate =>
  (key, values) =>
    fill(data.ui[key] ?? key, values);

/**
 * The corner the slides hold: where the pnyx mark sits (`bottom-right`, `top-left`, ...), or the
 * slide number when the mark is off. Both are read from the markup the renderer wrote. The
 * runtime only reads it, to keep its own controls clear of that corner.
 */
export function markCorner(root: ParentNode): string {
  const c =
    root.querySelector('[data-pnx-watermark]')?.getAttribute('data-corner') ??
    root.querySelector('.pnx-slide-num')?.getAttribute('data-corner') ??
    '';
  return /^(top|bottom)-(left|right)$/.test(c) ? c : '';
}

/** How the page was opened, from the address and the system settings. */
export interface Mode {
  readonly print: boolean;
  readonly isStatic: boolean;
  readonly reduced: boolean;
}

/** Reads the page mode from the address (`?static`, `?print`) and reduced motion. */
export function readMode(env: Env): Mode {
  const q = new URLSearchParams(env.win.location.search);
  const reduced = ((): boolean => {
    try {
      return env.win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  })();
  return { print: q.has('print') || q.get('mode') === 'print', isStatic: q.has('static'), reduced };
}
