// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import { finalizeSlides } from '../model/ids';
import type { Deck } from '../model/deck';
import { fail, ok } from '../result';
import type { Result } from '../result';
import type { Slide, SlideInput } from '../schema/slide';
import { validateSlide } from '../validate/slide';
import { applyPatch } from './patch';
import { resolvePosition, resolveTarget, slideAt } from './resolve';
import type { Operation } from './schema';

/** One change an operation made, in a form callers can localise. */
export interface DiffEntry {
  kind: 'add' | 'update' | 'move' | 'remove' | 'notes' | 'theme' | 'meta';
  /** Slide id for slide changes. */
  slide?: string;
  /** Catalog key and parameters, so callers can localise or format the summary. */
  params: Record<string, string | number>;
}

interface Step {
  deck: Deck;
  diff: DiffEntry;
}

type Outcome = Result<Step>;

const withSlides = (deck: Deck, slides: Slide[]): Deck => ({ ...deck, slides });
const one = (issue: Issue): readonly Issue[] => [issue];

function replaceSlide(deck: Deck, index: number, next: SlideInput, path: string): Result<Deck> {
  const clash = deck.slides.findIndex((slide, i) => i !== index && slide.id === next.id);
  if (next.id !== undefined && clash >= 0)
    return fail(one(errorIssue('E_OP_ID_EXISTS', { id: next.id }, { path })));
  const slides = [...deck.slides];
  slides[index] = slideAt(finalizeSlides([next, ...deck.slides.filter((_, i) => i !== index)]), 0);
  return ok(withSlides(deck, slides));
}

type Op<K extends Operation['op']> = Extract<Operation, { op: K }>;

function addSlide(deck: Deck, op: Op<'addSlide'>, path: string): Outcome {
  if (op.slide.id !== undefined && deck.slides.some((slide) => slide.id === op.slide.id)) {
    return fail(
      one(errorIssue('E_OP_ID_EXISTS', { id: op.slide.id }, { path: `${path}.slide.id` })),
    );
  }
  // Without a position a slide goes before the closing slide, so the talk still ends on it.
  const beforeClosing = op.at === undefined && deck.slides.at(-1)?.type === 'closing';
  const place = beforeClosing
    ? ok(deck.slides.length - 1)
    : resolvePosition(deck.slides, op.at, deck.slides.length, `${path}.at`);
  if (!place.ok) return fail(one(place.error));
  const all: SlideInput[] = [...deck.slides];
  all.splice(place.value, 0, op.slide);
  const slides = finalizeSlides(all);
  const added = slideAt(slides, place.value);
  return ok({
    deck: withSlides(deck, slides),
    diff: {
      kind: 'add',
      slide: added.id,
      params: { id: added.id, type: added.type, position: place.value + 1 },
    },
  });
}

function updateSlide(deck: Deck, op: Op<'updateSlide'>, path: string): Outcome {
  const found = resolveTarget(deck.slides, op.target, `${path}.target`);
  if (!found.ok) return fail(one(found.error));
  const slide = slideAt(deck.slides, found.value);
  if (typeof op.patch.type === 'string' && op.patch.type !== slide.type) {
    return fail(
      one(
        errorIssue(
          'E_OP_TYPE_CHANGE',
          { from: slide.type, to: op.patch.type },
          { path: `${path}.patch.type` },
        ),
      ),
    );
  }
  const checked = validateSlide(applyPatch(slide, op.patch), found.value + 1);
  if (!checked.ok) return fail(checked.error);
  const next = replaceSlide(deck, found.value, checked.value, `${path}.patch.id`);
  if (!next.ok) return fail(next.error);
  const id = slideAt(next.value.slides, found.value).id;
  return ok({
    deck: next.value,
    diff: { kind: 'update', slide: id, params: { id, fields: Object.keys(op.patch).join(', ') } },
  });
}

function moveSlide(deck: Deck, op: Op<'moveSlide'>, path: string): Outcome {
  const found = resolveTarget(deck.slides, op.target, `${path}.target`);
  if (!found.ok) return fail(one(found.error));
  const rest = deck.slides.filter((_, i) => i !== found.value);
  const place = resolvePosition(rest, op.to, rest.length, `${path}.to`);
  if (!place.ok) return fail(one(place.error));
  const moved = slideAt(deck.slides, found.value);
  const slides = [...rest];
  slides.splice(place.value, 0, moved);
  return ok({
    deck: withSlides(deck, slides),
    diff: {
      kind: 'move',
      slide: moved.id,
      params: { id: moved.id, from: found.value + 1, to: place.value + 1 },
    },
  });
}

function removeSlide(deck: Deck, op: Op<'removeSlide'>, path: string): Outcome {
  const found = resolveTarget(deck.slides, op.target, `${path}.target`);
  if (!found.ok) return fail(one(found.error));
  const removed = slideAt(deck.slides, found.value);
  const slides = deck.slides.filter((_, i) => i !== found.value);
  return ok({
    deck: withSlides(deck, slides),
    diff: { kind: 'remove', slide: removed.id, params: { id: removed.id } },
  });
}

function setNotes(deck: Deck, op: Op<'setNotes'>, path: string): Outcome {
  const found = resolveTarget(deck.slides, op.target, `${path}.target`);
  if (!found.ok) return fail(one(found.error));
  const slide = slideAt(deck.slides, found.value);
  const slides = [...deck.slides];
  slides[found.value] = { ...slide, notes: op.notes.trim() };
  return ok({
    deck: withSlides(deck, slides),
    diff: { kind: 'notes', slide: slide.id, params: { id: slide.id } },
  });
}

function setTheme(deck: Deck, op: Op<'setTheme'>): Outcome {
  return ok({
    deck: { ...deck, meta: { ...deck.meta, theme: op.theme } },
    diff: { kind: 'theme', params: { theme: op.theme } },
  });
}

function setMeta(deck: Deck, op: Op<'setMeta'>): Outcome {
  const meta = applyPatch(deck.meta, op.meta);
  return ok({
    deck: { ...deck, meta: meta as Deck['meta'] },
    diff: { kind: 'meta', params: { fields: Object.keys(op.meta).join(', ') } },
  });
}

/** Applies one operation to the deck. `at` is its index, used in error paths. */
export function runOperation(deck: Deck, op: Operation, at: number): Outcome {
  const path = `operations[${at}]`;
  switch (op.op) {
    case 'addSlide':
      return addSlide(deck, op, path);
    case 'updateSlide':
      return updateSlide(deck, op, path);
    case 'moveSlide':
      return moveSlide(deck, op, path);
    case 'removeSlide':
      return removeSlide(deck, op, path);
    case 'setNotes':
      return setNotes(deck, op, path);
    case 'setTheme':
      return setTheme(deck, op);
    case 'setMeta':
      return setMeta(deck, op);
  }
}
