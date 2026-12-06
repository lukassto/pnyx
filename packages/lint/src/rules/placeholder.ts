// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { findPlaceholder } from '@pnyx/core';
import type { Rule } from '../types';
import { contentTexts, finding, perSlide } from './finding';

export const placeholderText: Rule = {
  id: 'placeholder-text',
  code: 'E_LINT_PLACEHOLDER_TEXT',
  // An error, so a deck that still says "Your name" cannot ship unnoticed.
  severity: 'error',
  tags: ['deterministic'],
  summary: 'A slide still shows placeholder text from a template.',
  rationale:
    'Phrases such as "Your name" or "The one thing to remember goes here" mean the slide was never filled in. The audience sees them.',
  fix: 'Replace it with the real text, or remove the slide.',
  check: (m) =>
    perSlide(m, (slide) =>
      contentTexts(slide).flatMap((block) => {
        const phrase = findPlaceholder(block.text);
        return phrase === undefined ? [] : [finding(slide, block.sel, { measured: phrase })];
      }),
    ),
};
