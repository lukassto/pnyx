// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { errorIssue } from '../issues/make';
import { mapZodIssues } from '../issues/from-zod';
import type { Issue } from '../issues/types';
import { finalizeSlides } from '../model/ids';
import type { Deck } from '../model/deck';
import { fail, ok } from '../result';
import type { Result } from '../result';
import { DeckMetaSchema } from '../schema/meta';
import { semanticIssues } from './semantic';
import { independentIssues } from './independent';
import type { NumberedSlide } from './independent';
import { trustIssues, trustOf } from './trust';
import { validateSlide } from './slide';

/** Every error and warning found in a deck. */
export interface ValidationReport {
  ok: boolean;
  errors: Issue[];
  warnings: Issue[];
}

/** A validated deck with its warnings. */
export interface CheckedDeck {
  deck: Deck;
  warnings: Issue[];
}

/** Validates the meta block and returns issues plus the normalised meta. */
function checkMeta(raw: unknown, root: unknown = raw) {
  const parsed = DeckMetaSchema.safeParse(raw);
  if (parsed.success) return ok(parsed.data);
  const prefixed = parsed.error.issues.map((issue) => ({
    ...issue,
    path: ['meta', ...issue.path],
  }));
  return fail(mapZodIssues(prefixed, { root }, []));
}

/**
 * Validates a deck given as plain JSON (`{ meta, slides }`), the form agents send. Slide ids and
 * notes may be missing; the result has them filled in. All errors are reported, not only the first.
 */
export function checkDeckInput(input: unknown): Result<CheckedDeck> {
  if (typeof input !== 'object' || input === null) {
    return fail([
      errorIssue('E_SCHEMA_TYPE_MISMATCH', { field: 'deck', expected: 'an object', shape: '' }),
    ]);
  }
  const raw = input as { meta?: unknown; slides?: unknown };
  const issues: Issue[] = [];
  const meta = checkMeta(raw.meta, input);
  if (!meta.ok) issues.push(...meta.error);
  const slides: NumberedSlide[] = [];
  if (!Array.isArray(raw.slides)) {
    issues.push(errorIssue('E_SCHEMA_REQUIRED', { field: 'slides' }, { path: 'slides' }));
  } else {
    if (raw.slides.length === 0)
      issues.push(errorIssue('E_SCHEMA_NO_SLIDES', {}, { path: 'slides' }));
    if (raw.slides.length > DEFAULTS.deck.maxSlides) {
      issues.push(
        errorIssue(
          'E_SCHEMA_TOO_MANY_SLIDES',
          { count: raw.slides.length, max: DEFAULTS.deck.maxSlides },
          { path: 'slides' },
        ),
      );
    }
    raw.slides.forEach((slide: unknown, index) => {
      const checked = validateSlide(slide, index + 1);
      if (checked.ok) slides.push({ number: index + 1, slide: checked.value });
      else issues.push(...checked.error);
    });
  }
  issues.push(...independentIssues(meta.ok ? trustOf({ meta: meta.value }) : undefined, slides));
  if (issues.length > 0 || !meta.ok) return fail(issues);
  const deck: Deck = { meta: meta.value, slides: finalizeSlides(slides.map((e) => e.slide)) };
  return ok({ deck, warnings: [...semanticIssues(deck), ...trustIssues(deck).warnings] });
}

/** Full validation of a deck value: schema errors plus semantic warnings. Never throws. */
export function validateDeck(deck: Deck): ValidationReport {
  const checked = checkDeckInput(deck);
  if (!checked.ok) return { ok: false, errors: [...checked.error], warnings: [] };
  return { ok: true, errors: [], warnings: checked.value.warnings };
}
