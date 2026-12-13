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

/** The trust setting of the owner of the machine: the ceiling and the default of every deck. */
export interface OwnerTrust {
  readonly level: TrustLevel;
  /** Where the setting came from, such as "the flag --trust", for the notices. */
  readonly source: string;
}

/** Free mode is an owner setting above `strict`: decks need no per-deck grant up to that level. */
export const isFreeMode = (owner: OwnerTrust | undefined): boolean =>
  owner !== undefined && RANK[owner.level] > RANK.strict;

/**
 * The level a deck builds at. Without an owner setting it is what the deck declares. With one, a
 * deck that declares nothing gets the owner's level, and a deck that asks for more is capped,
 * with a warning, so a received deck can never raise itself above what the owner allows.
 */
export function effectiveTrust(
  declared: TrustLevel | undefined,
  owner: OwnerTrust | undefined,
): { level: TrustLevel; issues: Issue[] } {
  if (owner === undefined) return { level: declared ?? 'strict', issues: [] };
  if (declared === undefined) return { level: owner.level, issues: [] };
  if (RANK[declared] <= RANK[owner.level]) return { level: declared, issues: [] };
  const params = { asked: declared, ceiling: owner.level, source: owner.source };
  return {
    level: owner.level,
    issues: [warningIssue('E_TRUST_CAPPED', params, { path: 'meta.trust' })],
  };
}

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
