// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { interpolate } from './format';
import type { MessageParams } from './format';

/**
 * Sentence parts that issue fixes are built from. They are fragments of catalog entries, so they
 * live with the messages and use the same `{name}` placeholders.
 */
export const HINTS = {
  removeOrSpell: 'Remove it or check the spelling.',
  didYouMean: 'Did you mean "{near}"?',
  allowedHere: ' Allowed here: {keys}.',
  allowedSlide: ' Fields of a {type} slide: {keys}, plus id, notes and the look fields.',
  belongsInside: '"{key}" belongs inside "{parent}", not next to "op". Put it there.',
  shape: ' It takes the keys {keys}. Example: {example}.',
} as const;

/** One fragment, with its placeholders filled. */
export const hint = (key: keyof typeof HINTS, params: MessageParams = {}): string =>
  interpolate(HINTS[key], params);
