// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { LOOK_THEMES } from '../../config/generated';

/** Dark teal with glow and hairline cards. Signature: radial glow plus 1px hairlines. */
export const CYAN_MINT: Theme = {
  name: 'cyan-mint',
  label: 'Cyan mint',
  mode: 'dark',
  aspect: 'fill',
  colors: LOOK_THEMES['cyan-mint'].colors,
  fonts: {
    body: { family: 'Geist', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    heading: { family: 'Geist', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    mono: { family: 'Geist Mono', fallback: 'monospace', cyrillicFallback: 'JetBrains Mono' },
  },
  fontFiles: [
    { family: 'Geist', src: 'fonts/geist.woff2', subsets: ['latin', 'cyrillic'] },
    { family: 'Geist Mono', src: 'fonts/geistmono.woff2', subsets: ['latin', 'cyrillic'] },
  ],
  scale: { title: 1, body: 1 },
  radius: { card: '20px', image: '14px', button: '999px' },
  spacing: { gap: '24px', padding: '96px' },
};
