// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { warningIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import type { Deck } from '../model/deck';
import { isVisiblyEmpty } from '../schema/primitives';
import { flowWarnings } from './flow-warnings';
import { cueIssues } from './notes-cues';
import { mediaIssues } from './media';
import { findPlaceholder } from './placeholder';

/** Fields that hold identifiers, addresses or code, not display text. */
const NOT_DISPLAY_TEXT = new Set([
  'type',
  'id',
  'url',
  'src',
  'alt',
  'language',
  'code',
  'notes',
  'icon',
  'date',
  'value',
  'html',
  'layout',
  'class',
  'background',
]);

function* displayStrings(value: unknown, path: string): Generator<[string, string]> {
  if (typeof value === 'string') yield [path, value];
  else if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) yield* displayStrings(item, `${path}[${index}]`);
  } else if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (!NOT_DISPLAY_TEXT.has(key))
        yield* displayStrings(item, path === '' ? key : `${path}.${key}`);
    }
  }
}

/** An empty table header cell is the intended corner above a column of row labels, not a slip. */
const isTableCorner = (type: string, path: string, text: string): boolean =>
  type === 'table' && text === '' && /^columns\[\d+\]$/.test(path);

/** Warnings that need the whole deck: missing notes, empty text, placeholder text, timing against duration. */
export function semanticIssues(deck: Deck): Issue[] {
  const issues: Issue[] = [];
  deck.slides.forEach((slide, index) => {
    const number = index + 1;
    if (slide.notes.trim() === '')
      issues.push(
        warningIssue('E_LINT_MISSING_NOTES', { slide: number }, { slide: number, path: 'notes' }),
      );
    const placeholder = (path: string, text: string): void => {
      const phrase = findPlaceholder(text);
      if (phrase !== undefined)
        issues.push(
          warningIssue('E_LINT_PLACEHOLDER_TEXT', { field: path, phrase }, { slide: number, path }),
        );
    };
    for (const [path, text] of displayStrings(slide, '')) {
      if (isTableCorner(slide.type, path, text)) continue;
      if (isVisiblyEmpty(text))
        issues.push(warningIssue('E_LINT_EMPTY_TEXT', { field: path }, { slide: number, path }));
      else placeholder(path, text);
    }
    placeholder('notes', slide.notes);
    issues.push(...flowWarnings(slide, number));
    issues.push(...cueIssues(slide, number));
  });
  const planned = (deck.meta.duration ?? 0) * 60;
  const fallback = deck.meta.timing?.defaultSeconds ?? 0;
  const timed = deck.slides.some((slide) => slide.timing !== undefined) || fallback > 0;
  if (planned > 0 && timed) {
    const total = deck.slides.reduce((sum, slide) => sum + (slide.timing ?? fallback), 0);
    const tolerance = deck.meta.timing?.tolerance ?? DEFAULTS.deck.timingTolerance;
    if (Math.abs(total - planned) > planned * tolerance) {
      issues.push(
        warningIssue('E_LINT_TIMING_MISMATCH', { total, planned }, { path: 'meta.duration' }),
      );
    }
  }
  return [...issues, ...mediaIssues(deck)];
}
