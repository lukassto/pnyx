// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fill } from '@pnyx/app';
import type { Params } from '@pnyx/app';

/** Texts of the logo banner. The tagline is one constant, shown dim next to the wordmark. */
const BANNER = {
  tagline: 'agent-made slide decks, synced speaker page',
  /** Short form beside the compact mark. */
  taglineShort: 'agent-made slide decks',
  compactName: 'pnyx {version}',
} as const;

export type BannerKey = keyof typeof BANNER;

export const bannerText = (key: BannerKey, params?: Params): string => fill(BANNER[key], params);
export const TAGLINE = BANNER.tagline;
