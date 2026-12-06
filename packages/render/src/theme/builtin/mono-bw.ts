// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { LOOK_THEMES } from '../../config/generated';

/** Black and white, nothing else. Signature: giant type and 2px rules. */
export const MONO_BW: Theme = {
  name: 'mono-bw',
  label: 'Mono black and white',
  mode: 'dark',
  aspect: '16:9',
  colors: LOOK_THEMES['mono-bw'].colors,
  fonts: {
    body: { family: 'Inter', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    heading: { family: 'Inter', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    mono: { family: 'Geist Mono', fallback: 'monospace', cyrillicFallback: 'JetBrains Mono' },
  },
  fontFiles: [
    { family: 'Inter', src: 'fonts/inter.woff2', subsets: ['latin', 'cyrillic'] },
    { family: 'Geist Mono', src: 'fonts/geistmono.woff2', subsets: ['latin', 'cyrillic'] },
  ],
  scale: { title: 1.12, body: 1 },
  radius: { card: '0', image: '0', button: '0' },
  spacing: { gap: '24px', padding: '96px' },
  layouts: { title: { align: 'left', density: 'spacious' }, section: { align: 'left' } },
};
