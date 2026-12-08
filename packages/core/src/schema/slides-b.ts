// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { addCustom, countWords, inline, localRef, plain, tone, url } from './primitives';
import type { IssueSink } from './primitives';

const T = DEFAULTS.text;
const W = DEFAULTS.words;
const I = DEFAULTS.items;

const slideTitle = inline(T.title, W.title);

const card = z.strictObject({
  title: inline(T.label, W.cardHeading),
  text: inline(T.cardText, W.cardBody),
  icon: plain(T.short).optional(),
  tone: tone.optional(),
  /** A picture above the heading, from the deck folder. */
  image: z.strictObject({ src: localRef, alt: plain(T.alt) }).optional(),
});

/** Two to four cards with a heading and a short body. */
export const cardsShape = {
  title: slideTitle.optional(),
  cards: z.array(card).min(I.cards.min).max(I.cards.max),
};

/** With four cards every body must be short, otherwise the cards overflow. */
export function checkCards(value: { cards: { text: string }[] }, ctx: IssueSink): void {
  if (value.cards.length < I.cards.max) return;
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
  text: inline(T.note, W.stepDescription).optional(),
});

/** An ordered process. */
export const stepsShape = {
  title: slideTitle.optional(),
  steps: z.array(step).min(I.steps.min).max(I.steps.max),
  loop: z.boolean().optional(),
};

/** A small table with an optional highlighted column. */
export const tableShape = {
  title: slideTitle.optional(),
  columns: z.array(inline(T.label, W.tableCell)).min(I.tableColumns.min).max(I.tableColumns.max),
  rows: z
    .array(z.array(inline(T.cell, W.tableCell)))
    .min(I.tableRows.min)
    .max(I.tableRows.max),
  highlight: z.number().int().min(1).max(I.tableColumns.max).optional(),
};

/** Rows must be as wide as the header and the highlighted column must exist. */
export function checkTable(
  value: { columns: unknown[]; rows: unknown[][]; highlight?: number | undefined },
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
  if (value.highlight !== undefined && value.highlight > columns) {
    addCustom(ctx, 'E_SCHEMA_TABLE_HIGHLIGHT_RANGE', { index: value.highlight, columns }, [
      'highlight',
    ]);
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
