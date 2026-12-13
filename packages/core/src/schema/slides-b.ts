// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { addCustom, countWords, inline, localRef, plain, slug, tone, url } from './primitives';
import type { IssueSink } from './primitives';
import { withWordsWhen } from './word-notes';
import { cardCode, checkStepCommands, commandText } from './command';

const T = DEFAULTS.text;
const W = DEFAULTS.words;
const I = DEFAULTS.items;

const D = DEFAULTS.design;

const slideTitle = inline(T.title, W.title);

/** The entrance preset of one item, in place of the slide's `anim`. */
const itemAnimate = slug.optional();

const card = z.strictObject({
  title: inline(T.label, W.cardHeading),
  text: withWordsWhen(inline(T.cardText, W.cardBody), {
    words: W.cardBodyWithFour,
    when: `with ${I.cardsDense} or more cards`,
  }),
  icon: plain(T.short).optional(),
  tone: tone.optional(),
  /** A picture above the heading, from the deck folder. */
  image: z.strictObject({ src: localRef, alt: plain(T.alt) }).optional(),
  /** One short line of code or a command in monospace at the foot of the card. */
  code: cardCode.optional(),
  animate: itemAnimate,
});

/**
 * Two to six cards with a heading and a short body. Five and six form a grid of three by two.
 * `numbered` puts the position of each card in its chip, in place of the icon.
 */
export const cardsShape = {
  title: slideTitle.optional(),
  cards: z.array(card).min(I.cards.min).max(I.cards.max),
  numbered: z.boolean().optional(),
};

/** With four or more cards every body must be short, otherwise the cards overflow. */
export function checkCards(value: { cards: { text: string }[] }, ctx: IssueSink): void {
  if (value.cards.length < I.cardsDense) return;
  value.cards.forEach((entry, index) => {
    const count = countWords(entry.text);
    if (count > W.cardBodyWithFour) {
      addCustom(
        ctx,
        'E_SCHEMA_CARDS_FOUR_WORDS',
        { card: index + 1, count, max: W.cardBodyWithFour },
        ['cards', index, 'text'],
      );
    }
  });
}

const side = z.strictObject({
  title: inline(T.label, W.cardHeading),
  items: z.array(inline(T.listItem, W.compareItem)).min(I.compareItems.min).max(I.compareItems.max),
  tone: tone.optional(),
});

/** Two options side by side. */
export const compareShape = {
  title: slideTitle.optional(),
  left: side,
  right: side,
};

const step = z.strictObject({
  title: inline(T.stepTitle, W.stepLabel),
  text: withWordsWhen(inline(T.note, W.stepDescription), {
    words: W.stepCycleDescription,
    when: 'with flow: cycle (a warning)',
  }).optional(),
  /** The command that does the step, in an inset panel at the foot of the card. Not on a ring. */
  command: commandText.optional(),
  animate: itemAnimate,
});

/**
 * An ordered process. `flow: cycle` puts the steps on a ring, `animate` lights them in turn,
 * and `drive` says whether a key press or a timer moves the light.
 */
export const stepsShape = {
  title: slideTitle.optional(),
  steps: z.array(step).min(I.steps.min).max(I.steps.max),
  /** One line under the row of steps: what to take away from the process. */
  caption: inline(T.caption, W.caption).optional(),
  loop: z.boolean().optional(),
  flow: z.enum(D.flows).optional(),
  arrows: z.enum(D.arrows).optional(),
  animate: z.enum(D.flowAnimations).optional(),
  drive: z.enum(D.drives).optional(),
  interval: z.number().int().min(D.interval.min).max(D.interval.max).optional(),
  repeat: z.enum(D.repeats).optional(),
};

/**
 * Two drivers would fight over one slide, and commands must fit their cards. The softer checks of a flow (long ring texts, fields that change nothing) are warnings, see
 * `flowWarnings`.
 */
export function checkSteps(
  value: {
    drive?: string | undefined;
    build?: string | undefined;
    flow?: string | undefined;
    steps: { command?: string | undefined }[];
  },
  ctx: IssueSink,
): void {
  if (value.drive === 'auto' && value.build === 'items')
    addCustom(ctx, 'E_SCHEMA_STEPS_TWO_DRIVERS', {}, ['build']);
  checkStepCommands(value, ctx);
}

/** A small table with an optional highlighted column. */
export const tableShape = {
  title: slideTitle.optional(),
  /** Header cells. A cell may be empty, as the top-left corner above a column of row labels. */
  columns: z
    .array(inline(T.label, W.tableCell, 0))
    .min(I.tableColumns.min)
    .max(I.tableColumns.max),
  rows: z
    .array(z.array(inline(T.cell, W.tableCell)))
    .min(I.tableRows.min)
    .max(I.tableRows.max),
  /** One column number, or a list of up to two. */
  highlight: z
    .union([
      z.number().int().min(1).max(I.tableColumns.max),
      z.array(z.number().int().min(1).max(I.tableColumns.max)).min(1).max(I.tableHighlights),
    ])
    .optional(),
};

/** The highlighted column numbers of a table, as a list. */
export const highlightedColumns = (highlight: number | readonly number[] | undefined): number[] =>
  highlight === undefined ? [] : typeof highlight === 'number' ? [highlight] : [...highlight];

/** Rows must be as wide as the header and the highlighted columns must exist. */
export function checkTable(
  value: { columns: unknown[]; rows: unknown[][]; highlight?: number | number[] | undefined },
  ctx: IssueSink,
): void {
  const columns = value.columns.length;
  value.rows.forEach((row, index) => {
    if (row.length !== columns) {
      addCustom(ctx, 'E_SCHEMA_TABLE_ROW_WIDTH', { row: index + 1, count: row.length, columns }, [
        'rows',
        index,
      ]);
    }
  });
  for (const index of highlightedColumns(value.highlight)) {
    if (index > columns)
      addCustom(ctx, 'E_SCHEMA_TABLE_HIGHLIGHT_RANGE', { index, columns }, ['highlight']);
  }
}

const event = z.strictObject({
  label: plain(T.short),
  title: inline(T.label, W.cardHeading),
  text: inline(T.note, W.stepDescription).optional(),
});

/** Labelled events in order. */
export const timelineShape = {
  title: slideTitle.optional(),
  events: z.array(event).min(I.timeline.min).max(I.timeline.max),
};

const linkItem = z.strictObject({
  label: inline(T.label, W.short),
  url,
  note: inline(T.note, W.stepDescription).optional(),
});

/** A list of labelled links. */
export const linksShape = {
  title: slideTitle.optional(),
  links: z.array(linkItem).min(I.links.min).max(I.links.max),
};
