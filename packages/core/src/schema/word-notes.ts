// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** A tighter word limit that holds only in a case, such as "8 words with 4 or more cards". */
export interface WordsWhen {
  readonly words: number;
  readonly when: string;
}

/**
 * Conditional word limits by schema instance. The rule itself is a refinement of the whole slide,
 * so it is invisible in the field; the generated field lines read it from here, which shows an
 * agent the limit before it hits the error.
 */
export const WORDS_WHEN = new WeakMap<object, WordsWhen>();

/** Notes a conditional word limit on a text schema and returns the schema. */
export function withWordsWhen<T extends object>(schema: T, note: WordsWhen): T {
  WORDS_WHEN.set(schema, note);
  return schema;
}
