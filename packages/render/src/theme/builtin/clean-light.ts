// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { LOOK_THEMES } from '../../config/generated';

/** Light and neutral. Signature: a thin accent bar on the left of the slide and soft shadows. */
export const CLEAN_LIGHT: Theme = {
  name: 'clean-light',
  label: 'Clean light',
  mode: 'light',
  aspect: 'fill',
  colors: LOOK_THEMES['clean-light'].colors,
  colorsAlt: LOOK_THEMES['clean-light'].colorsAlt,
  fonts: {
    body: { family: 'Inter', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    heading: { family: 'Inter', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    mono: { family: 'JetBrains Mono', fallback: 'monospace', cyrillicFallback: 'JetBrains Mono' },
  },
  fontFiles: [
    { family: 'Inter', src: 'fonts/inter.woff2', subsets: ['latin', 'cyrillic'] },
    { family: 'JetBrains Mono', src: 'fonts/jetbrainsmono.woff2', subsets: ['latin', 'cyrillic'] },
  ],
  scale: { title: 1, body: 1 },
  radius: { card: '14px', image: '10px', button: '10px' },
  spacing: { gap: '24px', padding: '96px' },
};
