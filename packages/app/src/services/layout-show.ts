// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { describeSlideTypes, fail, ok, serializeDeck, validateDeckInput } from '@pnyx/core';
import { asProblems } from '../errors';
import type { Res } from '../errors';

/** One slide type as an agent needs it to write the slide: field shapes and a valid deck.md block. */
export interface LayoutDetail {
  readonly type: string;
  readonly fields: readonly { name: string; required: boolean; shape: string }[];
  /** A valid slide of this type in deck.md syntax, ready to copy and fill. */
  readonly block: string;
}

/** Turns a sample slide into its deck.md block, through the same parser and writer as a deck. */
function blockOf(example: Readonly<Record<string, unknown>>): string {
  const checked = validateDeckInput({ meta: { title: 'Example' }, slides: [example] });
  if (!checked.ok) return '';
  const text = serializeDeck(checked.value.deck);
  // The writer starts with the frontmatter; the slide block follows the blank line after it.
  return text.slice(text.indexOf(':::')).trimEnd();
}

/**
 * The fields and an example of one built-in or extended slide type. An unknown type fails with
 * the same issue as a deck that names it, so the fix offers the nearest type and the list.
 */
export function layoutShow(type: string): Res<LayoutDetail> {
  const found = describeSlideTypes().find((d) => d.type === type);
  if (found === undefined) {
    const checked = validateDeckInput({ meta: { title: 'Example' }, slides: [{ type }] });
    const issues = checked.ok ? [] : checked.error;
    // The sample deck is not the person's, so the issue names no slide of it.
    const unknown = issues
      .filter((i) => i.code === 'E_SCHEMA_UNKNOWN_SLIDE_TYPE')
      .map(({ code, severity, message, fix, path }) => ({
        code,
        severity,
        message,
        path,
        ...(fix === undefined ? {} : { fix }),
      }));
    return fail(asProblems(unknown));
  }
  return ok({
    type: found.type,
    fields: found.fields.map((f) => ({ name: f.name, required: f.required, shape: f.shape })),
    block: blockOf(found.example),
  });
}
