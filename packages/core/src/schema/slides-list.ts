// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { inline, plain, tone } from './primitives';

const T = DEFAULTS.text;
const W = DEFAULTS.words;
const I = DEFAULTS.items;

const listItem = z.strictObject({
  text: inline(T.label * 2, W.listItem),
  /** A line under the item in smaller, quieter type. */
  description: inline(T.note, W.listDescription).optional(),
  /** An icon name from the registry, or a short glyph such as an emoji. */
  icon: plain(T.short).optional(),
  /** `accent` sets the item off, `good` and `bad` mark it with a check or a warning sign. */
  tone: tone.optional(),
});

/**
 * Three to eight points in a vertical list that fills the slide: one column up to five items, two
 * columns from six on.
 */
export const listShape = {
  title: inline(T.title, W.title).optional(),
  items: z.array(listItem).min(I.list.min).max(I.list.max),
};
