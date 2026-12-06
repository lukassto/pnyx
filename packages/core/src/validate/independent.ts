// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import type { TrustLevel } from '../schema/extend';
import type { SlideInput } from '../schema/slide';
import { typeTrustIssue } from './trust';

/** A slide that passed the schema, with its 1-based position in the source. */
export interface NumberedSlide {
  readonly number: number;
  readonly slide: SlideInput;
}

/**
 * Errors that need only the slides that parsed: a slide type above the trust level and an id used
 * twice. They run even when other slides failed, so one pass reports every kind of error. `level`
 * is undefined when the front matter failed, because then the trust level is not known.
 */
export function independentIssues(
  level: TrustLevel | undefined,
  slides: readonly NumberedSlide[],
): Issue[] {
  const issues: Issue[] = [];
  const seen = new Set<string>();
  for (const { number, slide } of slides) {
    const refused = level === undefined ? undefined : typeTrustIssue(slide.type, level, number);
    if (refused !== undefined) issues.push(refused);
    if (slide.id === undefined) continue;
    if (seen.has(slide.id))
      issues.push(
        errorIssue('E_LINT_DUPLICATE_ID', { id: slide.id }, { slide: number, path: 'id' }),
      );
    seen.add(slide.id);
  }
  return issues;
}
