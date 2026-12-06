// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { TbSlide } from '../types';

type PageMode = 'overview' | 'print';

export interface Location {
  readonly slide: number | null;
  readonly step: number;
  readonly mode: PageMode | null;
}

/**
 * Read the address. The slide comes from the hash: a slide id (`#intro`, `#s-intro`) or a
 * 1-based number (`#3`). The build step comes from `?step=` (or `#3.2`), the view from
 * `?mode=overview|print`. Unknown or out-of-range values are ignored.
 */
export function parseLocation(
  search: string,
  hash: string,
  slides: readonly Pick<TbSlide, 'id'>[],
): Location {
  const q = new URLSearchParams(search);
  const fromHash = parseHash(hash, slides);
  const stepParam = q.get('step');
  const step =
    stepParam !== null && /^\d{1,3}$/.test(stepParam) ? Number(stepParam) : (fromHash?.step ?? 0);
  const mode = q.get('mode');
  return {
    slide: fromHash?.slide ?? null,
    step,
    mode: mode === 'overview' || mode === 'print' ? mode : null,
  };
}

/** The address for a position: `?step=` only above zero, other parameters kept, hash is the slide id. */
export function formatLocation(search: string, slideId: string, step: number): string {
  const q = new URLSearchParams(search);
  if (step > 0) q.set('step', String(step));
  else q.delete('step');
  const qs = q.toString();
  return `${qs ? `?${qs}` : '?'}#${encodeURIComponent(slideId)}`.replace(/^\?#/, '#');
}

/** Resolve a hash to a slide index: a 1-based number (`#3`), a slide id (`#s-intro` or `#intro`), optionally with `.step`. */
export function parseHash(
  hash: string,
  slides: readonly Pick<TbSlide, 'id'>[],
): { slide: number; step: number } | null {
  const raw = decodeSafe(hash.replace(/^#/, '')).trim();
  if (raw === '') return null;
  const [head = '', stepPart] = raw.split('.', 2);
  const step = stepPart !== undefined && /^\d{1,3}$/.test(stepPart) ? Number(stepPart) : 0;
  if (/^\d{1,5}$/.test(head)) {
    const n = Number(head) - 1;
    return n >= 0 && n < slides.length ? { slide: n, step } : null;
  }
  const id = head.replace(/^s-/, '');
  const idx = slides.findIndex((s) => s.id === id);
  return idx >= 0 ? { slide: idx, step } : null;
}

function decodeSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
