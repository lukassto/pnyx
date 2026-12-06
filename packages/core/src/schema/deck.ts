// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { DeckMetaSchema } from './meta';
import { SlideSchema } from './slide';

/** The JSON form of a deck, used by agents. deck.md is the file form of the same value. */
export const DeckSchema = z.strictObject({
  meta: DeckMetaSchema,
  slides: z.array(SlideSchema).min(1).max(DEFAULTS.deck.maxSlides),
});

/** A deck as an author or agent writes it, before defaults. */
export type DeckInput = z.input<typeof DeckSchema>;
