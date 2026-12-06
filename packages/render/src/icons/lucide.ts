// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { staticHtml } from '../html/safe';
import type { Html } from '../html/safe';
import { LUCIDE } from './data/lucide';

/** The bundled Lucide subset as inline SVG that uses `currentColor`. */
export const LUCIDE_PACK: Readonly<Record<string, Html>> = Object.fromEntries(
  Object.entries(LUCIDE).map(([name, shapes]) => [
    name,
    staticHtml(
      `<svg class="pnx-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`,
    ),
  ]),
);
