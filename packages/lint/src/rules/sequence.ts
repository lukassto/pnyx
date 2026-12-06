// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { THRESHOLDS } from '../config/thresholds';
import type { Finding, Measurements, Rule } from '../types';
import { finding, perSlide } from './finding';

/** Findings at the slide where a run of equal slides grows past `limit`. */
function runs(
  m: Measurements,
  same: (type: string) => boolean,
  limit: number,
  keyOf: (type: string) => string,
): Finding[] {
  const out: Finding[] = [];
  let length = 0;
  let last = '';
  for (const slide of m.slides) {
    const key = same(slide.type) ? keyOf(slide.type) : '';
    length = key !== '' && key === last ? length + 1 : key === '' ? 0 : 1;
    last = key;
    if (key !== '' && length > limit) {
      out.push(finding(slide, `#s-${slide.id}`, { measured: length, limit }));
    }
  }
  return out;
}

export const repeatedLayout: Rule = {
  id: 'repeated-layout',
  code: 'E_LINT_REPEATED_LAYOUT',
  severity: 'warning',
  tags: ['browser', 'deterministic'],
  summary: 'More than two slides in a row use the same layout.',
  rationale: 'Identical slides in a row bore the audience. A different treatment keeps attention.',
  fix: 'Use a different slide type for part of the content.',
  check: (m) =>
    runs(
      m,
      () => true,
      THRESHOLDS.repeatedLayout,
      (type) => type,
    ),
};

export const heroStreak: Rule = {
  id: 'hero-streak',
  code: 'E_LINT_HERO_STREAK',
  severity: 'warning',
  tags: ['browser', 'deterministic'],
  summary: 'More than two large-type slides in a row.',
  rationale:
    'Titles, sections, statements and numbers carry almost no detail. A run of them says little.',
  fix: 'Insert a slide with detail or a visual.',
  check: (m) =>
    runs(
      m,
      (type) => (THRESHOLDS.heroTypes as readonly string[]).includes(type),
      THRESHOLDS.heroStreak,
      () => 'hero',
    ),
};

export const noVisual: Rule = {
  id: 'no-visual',
  code: 'E_LINT_NO_VISUAL',
  severity: 'warning',
  tags: ['browser'],
  summary: 'A content slide has text only.',
  rationale:
    'Slides carry a visual element: an image, cards, steps, a table or code. Plain text belongs in the notes.',
  fix: 'Add an image, cards or a stat.',
  check: (m) =>
    perSlide(m, (slide) =>
      slide.visuals === 0 && !(THRESHOLDS.textOnlyTypes as readonly string[]).includes(slide.type)
        ? [finding(slide, `#s-${slide.id}`)]
        : [],
    ),
};

export const presenterText: Rule = {
  id: 'presenter-text',
  code: 'E_LINT_PRESENTER_TEXT',
  severity: 'error',
  tags: ['browser'],
  summary: 'Text meant for the speaker is visible on the slide.',
  rationale:
    'Notes shown to the audience spoil the talk and can leak. Elements marked data-presenter and text that starts with "Notes:" count.',
  fix: 'Move it into the notes.',
  check: (m) =>
    perSlide(m, (slide) => [
      ...slide.presenter.map((sel) => finding(slide, sel)),
      ...slide.texts
        .filter((t) => !t.code && /^(speaker )?(notes?|notizen|заметки)\s*:/i.test(t.text))
        .map((t) => finding(slide, t.sel)),
    ]),
};

export const motionReduced: Rule = {
  id: 'reduced-motion',
  code: 'E_LINT_MOTION_NOT_REDUCED',
  severity: 'warning',
  tags: ['browser'],
  summary: 'Animations keep running when the system asks for reduced motion.',
  rationale:
    'The deck is rendered a second time with prefers-reduced-motion set. Animations that are long or endless there ignore the preference.',
  fix: 'Stop or shorten motion under prefers-reduced-motion.',
  check: (m) =>
    m.motion.running > 0
      ? [finding(m.slides[0], m.motion.selectors.join(', '), { measured: m.motion.running })]
      : [],
};
