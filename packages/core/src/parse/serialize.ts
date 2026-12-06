// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { Scalar, stringify } from 'yaml';
import type { Deck } from '../model/deck';
import { DeckMetaSchema } from '../schema/meta';
import { slideKeyOrder } from '../schema/slide';
import type { Slide } from '../schema/slide';

const YAML_OPTIONS = {
  version: '1.2',
  schema: 'core',
  lineWidth: 0,
  indent: 2,
  blockQuote: 'literal',
  minContentWidth: 0,
  aliasDuplicateObjects: false,
} as const;

/**
 * Block literals lose or change lines that start with whitespace or end with it. Such multi-line
 * strings are written double-quoted with escapes, which round-trips exactly.
 */
const needsQuotes = (text: string): boolean =>
  text.includes('\n') &&
  (/^\s/.test(text) || text.split('\n').some((line) => /\s$/.test(line) && line !== ''));

function protect(value: unknown): unknown {
  if (typeof value === 'string') {
    if (!needsQuotes(value)) return value;
    const scalar = new Scalar(value);
    scalar.type = 'QUOTE_DOUBLE';
    return scalar;
  }
  if (Array.isArray(value)) return value.map(protect);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, protect(item)]));
  }
  return value;
}

const dump = (value: object): string => stringify(protect(value), YAML_OPTIONS);

/** Copies only the keys in `order`, in that order, and skips undefined values. */
function ordered(
  source: Record<string, unknown>,
  order: readonly string[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of order) if (source[key] !== undefined) out[key] = source[key];
  return out;
}

function serializeSlide(slide: Slide): string {
  const { type, notes } = slide;
  const fields = ordered(
    slide,
    slideKeyOrder(type)
      .slice(1)
      .filter((key) => key !== 'notes'),
  );
  const notesPart = notes.trim() === '' ? '' : `\nNotes:\n${notes.trim()}\n`;
  return `::: ${type}\n${dump(fields)}:::\n${notesPart}`;
}

/**
 * Writes the canonical deck.md: fixed key order, ids always present, notes under `Notes:`.
 * Parsing the output gives back an equal deck, and serializing that again gives the same text.
 */
export function serializeDeck(deck: Deck): string {
  const meta = ordered(deck.meta, Object.keys(DeckMetaSchema.shape));
  const head = `---\n${dump(meta)}---\n\n`;
  return head + deck.slides.map(serializeSlide).join('\n---\n\n');
}
