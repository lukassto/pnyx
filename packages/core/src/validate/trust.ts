// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue, warningIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import type { Deck } from '../model/deck';
import { sanitizeHtml } from '../sanitize/html';
import type { TrustLevel } from '../schema/extend';

const RANK: Readonly<Record<TrustLevel, number>> = { strict: 0, extended: 1, custom: 2 };

/** The trust level of a deck, `strict` when it declares none. */
export const trustOf = (deck: Pick<Deck, 'meta'>): TrustLevel => deck.meta.trust ?? 'strict';
/** The order of trust levels, so a raise can be detected. */
export const trustRank = (level: TrustLevel): number => RANK[level];

/** Slide types that need the `extended` level, with the words the issue uses. */
const NEEDS_EXTENDED: Readonly<Record<string, string>> = {
  html: 'A "html" slide',
  custom: 'A "custom" slide',
};

/** The error for a slide type that needs more trust than the deck level, or undefined. */
export function typeTrustIssue(type: string, level: TrustLevel, number: number): Issue | undefined {
  const feature = NEEDS_EXTENDED[type];
  if (feature === undefined || RANK[level] >= RANK.extended) return undefined;
  return errorIssue(
    'E_TRUST_REQUIRED',
    { feature, needed: 'extended', level },
    { slide: number, path: 'type' },
  );
}

/**
 * Trust problems of a deck: slide types above the deck level are errors, and everything the
 * sanitizer would remove from an HTML slide is a warning, so the author sees it before render.
 */
export function trustIssues(deck: Deck): { errors: Issue[]; warnings: Issue[] } {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const level = trustOf(deck);
  deck.slides.forEach((slide, index) => {
    const number = index + 1;
    const refused = typeTrustIssue(slide.type, level, number);
    if (refused !== undefined) {
      errors.push(refused);
      return;
    }
    if (slide.type !== 'html') return;
    for (const problem of sanitizeHtml(slide.html).problems) {
      warnings.push(warningIssue(problem.code, problem.params, { slide: number, path: 'html' }));
    }
  });
  return { errors, warnings };
}
