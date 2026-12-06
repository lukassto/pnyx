// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { THRESHOLDS } from '../config/thresholds';
import type { Rule } from '../types';
import { finding, perSlide } from './finding';
import { round } from './geometry';

const N = THRESHOLDS.notes;

export const notesMissing: Rule = {
  id: 'notes-missing',
  code: 'E_LINT_MISSING_NOTES',
  severity: 'warning',
  tags: ['deterministic'],
  summary: 'A slide has no speaker notes.',
  rationale:
    'The slide carries the point, the notes carry what the speaker says. Without notes the speaker page is empty.',
  fix: 'Add a "Notes:" section with what you will say.',
  check: (m) =>
    perSlide(m, (slide) => (slide.notesWords === 0 ? [finding(slide, `#s-${slide.id}`)] : [])),
};

export const notesLength: Rule = {
  id: 'notes-length',
  code: 'E_LINT_NOTES_TOO_LONG',
  severity: 'warning',
  tags: ['deterministic'],
  summary: 'Notes are longer than 300 words.',
  rationale:
    'Notes are a cue, not a script. Speakers read long notes aloud and lose the audience. Short notes are fine.',
  fix: 'Write cues, not a script.',
  check: (m) =>
    perSlide(m, (slide) =>
      slide.notesWords > N.maxWords
        ? [finding(slide, `#s-${slide.id}`, { measured: slide.notesWords, limit: N.maxWords })]
        : [],
    ),
};

export const notesPace: Rule = {
  id: 'notes-pace',
  code: 'E_LINT_NOTES_PACE',
  severity: 'warning',
  tags: ['deterministic'],
  summary: 'The notes take longer to say than the slide is planned for.',
  rationale:
    'At 150 words per minute the notes show whether the planned time of a slide is realistic.',
  fix: 'Shorten the notes or give the slide more time.',
  check: (m) =>
    perSlide(m, (slide) => {
      const needed = (slide.notesWords / N.wordsPerMinute) * 60;
      return slide.notesWords >= N.minCheckedWords &&
        slide.timingSec > 0 &&
        needed > slide.timingSec
        ? [finding(slide, `#s-${slide.id}`, { measured: round(needed, 0), limit: slide.timingSec })]
        : [];
    }),
};
