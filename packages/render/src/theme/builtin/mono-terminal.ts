// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { LOOK_THEMES } from '../../config/generated';

/** Black screen, green phosphor. Signature: a `$` prefix on headings, a caret and a 4% scanline. */
export const MONO_TERMINAL: Theme = {
  name: 'mono-terminal',
  label: 'Mono terminal',
  mode: 'dark',
  aspect: 'fill',
  colors: LOOK_THEMES['mono-terminal'].colors,
  fonts: {
    body: { family: 'JetBrains Mono', fallback: 'monospace', cyrillicFallback: 'JetBrains Mono' },
    heading: {
      family: 'JetBrains Mono',
      fallback: 'monospace',
      cyrillicFallback: 'JetBrains Mono',
    },
    mono: { family: 'JetBrains Mono', fallback: 'monospace', cyrillicFallback: 'JetBrains Mono' },
  },
  fontFiles: [
    { family: 'JetBrains Mono', src: 'fonts/jetbrainsmono.woff2', subsets: ['latin', 'cyrillic'] },
  ],
  scale: { title: 0.88, body: 0.9 },
  radius: { card: '2px', image: '0', button: '0' },
  spacing: { gap: '24px', padding: '96px' },
  layouts: { title: { align: 'left' }, statement: { align: 'left' } },
};
