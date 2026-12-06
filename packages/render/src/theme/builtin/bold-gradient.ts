// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { LOOK_THEMES } from '../../config/generated';

/** Deep violet with glass cards. Signature: a slowly rotating conic gradient behind the slide. */
export const BOLD_GRADIENT: Theme = {
  name: 'bold-gradient',
  label: 'Bold gradient',
  mode: 'dark',
  aspect: '16:9',
  colors: LOOK_THEMES['bold-gradient'].colors,
  fonts: {
    body: { family: 'Space Grotesk', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    heading: { family: 'Space Grotesk', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    mono: { family: 'JetBrains Mono', fallback: 'monospace', cyrillicFallback: 'JetBrains Mono' },
  },
  fontFiles: [
    { family: 'Space Grotesk', src: 'fonts/spacegrotesk.woff2', subsets: ['latin'] },
    { family: 'Manrope', src: 'fonts/manrope.woff2', subsets: ['latin', 'cyrillic'] },
    { family: 'JetBrains Mono', src: 'fonts/jetbrainsmono.woff2', subsets: ['latin', 'cyrillic'] },
  ],
  scale: { title: 1, body: 1 },
  radius: { card: '28px', image: '24px', button: '999px' },
  spacing: { gap: '28px', padding: '96px' },
};
