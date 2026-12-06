// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

/**
 * The text limits as lines for an AGENTS.md. Each limit gives characters and words, because both
 * apply: a statement of 30 words fails the word limit although it fits in the characters.
 */
export function limitLines(): string[] {
  const t = DEFAULTS.text;
  const w = DEFAULTS.words;
  return [
    'Text has a character limit and a word limit, and both apply.',
    `Title: ${t.title} characters and ${w.title} words. Statement: ${t.statement} characters and ${w.statement} words. Subtitle: ${t.subtitle} characters and ${w.subtitle} words. Quote: ${t.quote} characters and ${w.quote} words.`,
    `Card heading: ${w.cardHeading} words. Card text: ${t.cardText} characters and ${w.cardBody} words (${w.cardBodyWithFour} with four cards).`,
    `List item: ${t.listItem} characters. Paragraph: ${t.paragraph} characters.`,
  ];
}
