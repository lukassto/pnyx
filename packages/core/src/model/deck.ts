// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { DeckMeta } from '../schema/meta';
import type { Slide } from '../schema/slide';

/** The in-memory deck every layer shares. Plain data, safe to JSON-serialise. */
export interface Deck {
  meta: DeckMeta;
  slides: Slide[];
}
