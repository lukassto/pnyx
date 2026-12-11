// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { THRESHOLDS } from '../config/thresholds';
import type { Rule, TextBlock } from '../types';
import { contentTexts, finding, perSlide } from './finding';
import { round } from './geometry';

const T = THRESHOLDS;

/** A label, tag or header cell: too few words for shortening to help. */
const isShort = (t: TextBlock): boolean => t.role !== 'body' || t.words < T.font.bodyMinWords;

export const minFont: Rule = {
  id: 'min-font-size',
  code: 'E_LINT_FONT_TOO_SMALL',
  severity: 'error',
  tags: ['browser'],
  summary: 'Text is smaller than 22 px, or a sentence of body text is smaller than 32 px.',
  rationale:
    'The stage is 1920 px wide and is shown from a distance. Below 22 px nothing is legible, body text needs 32 px.',
  fix: 'Shorten the text instead of shrinking it, or split the slide.',
  variants: {
    label:
      'Set the label to at least 22 px, or remove it. A label that is only decoration can carry aria-hidden="true", which the lint skips.',
  },
  check: (m) =>
    perSlide(m, (slide) =>
      contentTexts(slide).flatMap((t) => {
        if (t.fontSize < T.font.min - 0.01)
          return [
            finding(slide, t.sel, {
              measured: round(t.fontSize),
              limit: T.font.min,
              ...(isShort(t) ? { variant: 'label' } : {}),
            }),
          ];
        if (
          t.role === 'body' &&
          !t.code &&
          t.words >= T.font.bodyMinWords &&
          t.fontSize < T.font.bodyMin - 0.01
        )
          return [
            finding(slide, t.sel, {
              measured: round(t.fontSize),
              limit: T.font.bodyMin,
              severity: 'warning',
            }),
          ];
        return [];
      }),
    ),
};

export const orphan: Rule = {
  id: 'orphan',
  code: 'E_LINT_ORPHAN_WORD',
  severity: 'warning',
  tags: ['browser'],
  summary: 'The last line of a wrapped block has a single word.',
  rationale: 'A lone word on the last line looks accidental and wastes a line.',
  fix: 'Rephrase the text so the last line has at least two words.',
  check: (m) =>
    perSlide(m, (slide) =>
      contentTexts(slide)
        // Code wraps by characters, not words: a lone token on its last line is not a widow.
        .filter((t) => !t.code && t.lines >= 2 && t.lastLineWords < T.lastLineWords)
        .map((t) => finding(slide, t.sel, { measured: t.lastLineWords, limit: T.lastLineWords })),
    ),
};

export const titleWraps: Rule = {
  id: 'title-wraps',
  code: 'E_LINT_TITLE_WRAPS',
  severity: 'warning',
  tags: ['browser'],
  summary: 'The title wraps to four lines or more.',
  rationale: 'A title is read at a glance. Four lines are a paragraph.',
  fix: 'Shorten the title.',
  check: (m) =>
    perSlide(m, (slide) => {
      const title = slide.texts.find((t) => t.role === 'title');
      return title !== undefined && title.lines > T.titleMaxLines
        ? [finding(slide, title.sel, { measured: title.lines, limit: T.titleMaxLines })]
        : [];
    }),
};

export const centredBody: Rule = {
  id: 'centred-body',
  code: 'E_LINT_CENTRED_BODY',
  severity: 'warning',
  tags: ['browser'],
  summary: 'Body text of several lines is centred.',
  rationale:
    'Centred paragraphs have ragged starts and are hard to read. Titles and statements may be centred.',
  fix: 'Align body text to the left.',
  check: (m) =>
    perSlide(m, (slide) =>
      (T.heroTypes as readonly string[]).includes(slide.type)
        ? []
        : contentTexts(slide)
            .filter((t) => t.role === 'body' && t.align === 'center' && t.lines >= 2)
            .map((t) => finding(slide, t.sel)),
    ),
};

export const emoji: Rule = {
  id: 'emoji',
  code: 'E_LINT_EMOJI',
  severity: 'warning',
  tags: ['browser', 'deterministic'],
  summary: 'Text contains emoji.',
  rationale:
    'Emoji look different on every system and read as informal. Icons are drawn by the theme.',
  fix: 'Use a card icon or an image instead.',
  check: (m) =>
    perSlide(m, (slide) =>
      contentTexts(slide)
        .filter((t) => t.emoji > 0)
        .map((t) => finding(slide, t.sel, { measured: t.emoji })),
    ),
};

export const cyrillic: Rule = {
  id: 'cyrillic-glyphs',
  code: 'E_LINT_CYRILLIC_GLYPHS',
  severity: 'error',
  tags: ['browser'],
  summary: 'Cyrillic text is drawn with missing glyph boxes.',
  rationale:
    'A font without Cyrillic shows empty boxes. The check draws the characters and compares them with the missing-glyph box.',
  fix: 'Choose a theme with a Cyrillic font.',
  check: (m) =>
    perSlide(m, (slide) =>
      slide.texts.filter((t) => t.cyrillic && !t.glyphsOk).map((t) => finding(slide, t.sel)),
    ),
};
