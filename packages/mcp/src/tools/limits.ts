// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import { MCP_DEFAULTS } from '../config/defaults';
import { fill } from '@pnyx/app';
import type { Params } from '@pnyx/app';

/** Numbers that tool descriptions quote. They come from the core limits, never from typing. */
function limitParams(): Params {
  const t = DEFAULTS.text;
  return {
    maxSlides: DEFAULTS.deck.maxSlides,
    maxOps: DEFAULTS.ops.maxOperations,
    title: t.title,
    titleWords: DEFAULTS.words.title,
    statement: t.statement,
    statementWords: DEFAULTS.words.statement,
    cardText: t.cardText,
    cardBodyWords: DEFAULTS.words.cardBody,
    listItem: t.listItem,
    paragraph: t.paragraph,
    notes: DEFAULTS.slide.maxNotesLength,
    cards: DEFAULTS.items.cards.max,
    steps: DEFAULTS.items.steps.max,
    tableRows: DEFAULTS.items.tableRows.max,
    maxImages: MCP_DEFAULTS.limits.maxImages,
  };
}

export const describe = (template: string): string => fill(template, limitParams());
