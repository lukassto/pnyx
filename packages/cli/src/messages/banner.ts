// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fill } from '@pnyx/app';
import type { Params } from '@pnyx/app';

/** Texts of the banner. The tagline is one constant, shown dim under the name. */
const BANNER = {
  name: '{name} {version}',
  tagline: 'agent-made slide decks, synced speaker page',
  /** Short form for a narrow terminal. */
  taglineShort: 'agent-made slide decks',
} as const;

export type BannerKey = keyof typeof BANNER;

export const bannerText = (key: BannerKey, params?: Params): string => fill(BANNER[key], params);
export const TAGLINE = BANNER.tagline;
