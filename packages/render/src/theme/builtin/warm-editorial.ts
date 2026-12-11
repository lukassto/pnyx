// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { LOOK_THEMES } from '../../config/generated';

/** Paper and serif type. Signature: big serif numerals, hairlines and a 3% paper grain. */
export const WARM_EDITORIAL: Theme = {
  name: 'warm-editorial',
  label: 'Warm editorial',
  mode: 'light',
  aspect: 'fill',
  colors: LOOK_THEMES['warm-editorial'].colors,
  fonts: {
    body: { family: 'Source Sans 3', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    heading: { family: 'Source Serif 4', fallback: 'serif', cyrillicFallback: 'Source Sans 3' },
    mono: { family: 'Source Code Pro', fallback: 'monospace', cyrillicFallback: 'JetBrains Mono' },
  },
  fontFiles: [
    { family: 'Source Serif 4', src: 'fonts/sourceserif4.woff2', subsets: ['latin', 'cyrillic'] },
    { family: 'Source Sans 3', src: 'fonts/sourcesans3.woff2', subsets: ['latin', 'cyrillic'] },
    { family: 'Source Code Pro', src: 'fonts/sourcecodepro.woff2', subsets: ['latin', 'cyrillic'] },
  ],
  scale: { title: 1, body: 1.04 },
  radius: { card: '4px', image: '2px', button: '2px' },
  spacing: { gap: '28px', padding: '104px' },
  layouts: { statement: { align: 'left' }, quote: { align: 'left' } },
};
