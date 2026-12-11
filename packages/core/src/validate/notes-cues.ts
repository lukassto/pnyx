// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { warningIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import { CUE_KINDS, MAX_CUES, parseNotes } from '../notes/cues';
import { slideItemCount } from '../notes/items';
import type { Slide } from '../schema/slide';

/** Warnings about the cue lines in the notes of one slide. */
export function cueIssues(slide: Slide, number: number): Issue[] {
  const { segments, problems } = parseNotes(slide.notes);
  const at = { slide: number, path: 'notes' };
  const issues: Issue[] = [];
  for (const problem of problems) {
    if (problem.reason === 'empty')
      issues.push(
        warningIssue(
          'E_LINT_NOTES_CUE_EMPTY',
          { slide: number, line: problem.line, word: problem.word },
          at,
        ),
      );
    else
      issues.push(
        warningIssue(
          'E_LINT_NOTES_CUE_UNKNOWN',
          {
            slide: number,
            line: problem.line,
            word: problem.word,
            allowed: CUE_KINDS.map((kind) => `[${kind}]`).join(', '),
          },
          at,
        ),
      );
  }
  const cues = segments.filter((segment) => segment.kind === 'cue');
  if (cues.length > MAX_CUES)
    issues.push(
      warningIssue(
        'E_LINT_NOTES_TOO_MANY_CUES',
        { slide: number, count: cues.length, max: MAX_CUES },
        at,
      ),
    );
  const count = slideItemCount(slide);
  for (const cue of cues) {
    if (
      cue.cue === 'point' &&
      cue.arg !== undefined &&
      count !== undefined &&
      Number(cue.arg) > count
    )
      issues.push(
        warningIssue('E_LINT_NOTES_CUE_POINT_RANGE', { slide: number, item: cue.arg, count }, at),
      );
  }
  return issues;
}
