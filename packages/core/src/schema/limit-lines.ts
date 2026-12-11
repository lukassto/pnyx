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
    `Card heading: ${w.cardHeading} words. Card text: ${t.cardText} characters and ${w.cardBody} words (${w.cardBodyWithFour} with ${DEFAULTS.items.cardsDense} to ${DEFAULTS.items.cards.max} cards).`,
    `Step text: ${t.note} characters and ${w.stepDescription} words (${w.stepCycleDescription} on a ring with flow: cycle, a warning).`,
    `List item: ${t.listItem} characters. Paragraph: ${t.paragraph} characters.`,
  ];
}

/**
 * Rules between fields that the shape of one field cannot show, keyed by `type.field`. An agent
 * reads them next to the field, so it does not meet them first as an error.
 */
export function fieldRule(type: string, field: string): string | undefined {
  const t = DEFAULTS.text;
  const command = `A command has up to ${t.commandLines} lines of ${t.commandLine} characters`;
  if (type === 'cards' && field === 'cards')
    return `With ${DEFAULTS.items.cards.max} cards every text is at most ${DEFAULTS.words.cardBodyWithFour} words`;
  if (type === 'steps' && field === 'steps')
    return `${command} with ${DEFAULTS.items.steps.min} steps, one line less for each step more, and none with flow: cycle`;
  if (type === 'demo' && field === 'command') return command;
  return undefined;
}
