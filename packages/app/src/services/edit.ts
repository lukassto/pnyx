// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { applyOperations, parseDeck, serializeDeck, serializePnyxFile } from '@pnyx/core';
import type { Deck } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { asProblems, problem } from '../errors';
import type { Problem } from '../errors';
import type { EditHandlers, EditReply, ServiceDeps } from '../ports';
import { replaceOnce } from './edit-text';
import { EditBody, MarksBody, ReadQuery } from './edit-schemas';
import { hashOf } from './hash';
import { slideTemplate } from './slide-templates';

const errors = (status: number, list: readonly Problem[]): EditReply => ({
  status,
  body: { errors: list },
});
const bad = (detail: string): EditReply => errors(400, [problem('E_CLI_EDIT_BODY', { detail })]);

export interface EditOptions {
  /** Deck file, relative to the project root. */
  readonly file: string;
}

type Slide = Deck['slides'][number];
type EditData = Extract<ReturnType<typeof EditBody.safeParse>, { success: true }>['data'];

/** The core operation for one edit, or the reply that refuses it. `stored` is the text whose hash the page gets back. */
async function buildOperation(
  data: EditData,
  slide: Slide,
): Promise<{ operation: Record<string, unknown>; stored: string } | EditReply> {
  if (data.field === 'notes') {
    const current = await hashOf(slide.notes);
    // The page sends the hash it last saw: another hash means the file changed under it.
    if (data.baseHash !== null && data.baseHash !== current)
      return { status: 409, body: { error: 'stale', baseHash: current } };
    const operation = { op: 'setNotes', target: data.slideId, notes: data.patch.text };
    return { operation, stored: data.patch.text };
  }
  if (data.field === 'text') {
    const patch = replaceOnce(slide, data.patch.before, data.patch.after);
    if (patch === undefined)
      return errors(422, [problem('E_CLI_EDIT_NOT_FOUND', { slide: data.slideId })]);
    return { operation: { op: 'updateSlide', target: data.slideId, patch }, stored: '' };
  }
  const added = slideTemplate(APP_DEFAULTS.edit.newSlideType);
  if (added === undefined) return bad(APP_DEFAULTS.edit.newSlideType);
  const operation = {
    op: 'addSlide',
    slide: { ...added, title: data.patch.title },
    at: { after: data.slideId },
  };
  return { operation, stored: '' };
}

/**
 * Handlers for the presenter page's editing, in the shapes of docs/reference/runtime-contract.md.
 * Every change is a core operation, so the schema checks the result and the file is written in
 * canonical form. Calls run one after another, so two quick edits cannot overwrite each other.
 * `baseHash` is the hash of the field the page last saw. A different hash means the file changed.
 */
export function createEditHandlers(
  deps: Pick<ServiceDeps, 'fs'>,
  options: EditOptions,
): EditHandlers {
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T>(run: () => Promise<T>): Promise<T> => {
    const next = queue.then(run, run);
    queue = next.catch(() => undefined);
    return next;
  };

  async function load(): Promise<{ deck: Deck } | EditReply> {
    const source = await deps.fs.readText(options.file);
    if (!source.ok) return errors(404, source.error);
    const parsed = parseDeck(source.value);
    return parsed.ok ? { deck: parsed.value.deck } : errors(422, asProblems(parsed.error));
  }
  const isReply = (value: object): value is EditReply => 'status' in value;
  const missing = (slideId: string): EditReply =>
    errors(404, [problem('E_CLI_SLIDE_NOT_FOUND', { id: slideId })]);

  async function save(deck: Deck, baseHash: string): Promise<EditReply> {
    const written = await deps.fs.writeText(options.file, serializeDeck(deck));
    return written.ok ? { status: 200, body: { baseHash } } : errors(500, written.error);
  }

  return {
    read: (raw) =>
      serial(async () => {
        const query = ReadQuery.safeParse(raw);
        if (!query.success) return bad(query.error.issues[0]?.message ?? '');
        const loaded = await load();
        if (isReply(loaded)) return loaded;
        const slide = loaded.deck.slides.find((s) => s.id === query.data.slideId);
        if (slide === undefined) return missing(query.data.slideId);
        const text = slide.notes;
        return { status: 200, body: { text, baseHash: await hashOf(text) } };
      }),
    write: (raw) =>
      serial(async () => {
        const body = EditBody.safeParse(raw);
        if (!body.success) return bad(body.error.issues[0]?.message ?? '');
        const { data } = body;
        const loaded = await load();
        if (isReply(loaded)) return loaded;
        const { deck } = loaded;
        const at = deck.slides.findIndex((s) => s.id === data.slideId);
        const slide = deck.slides[at];
        if (slide === undefined) return missing(data.slideId);
        const built = await buildOperation(data, slide);
        if ('status' in built) return built;
        const { operation, stored } = built;
        const outcome = applyOperations(deck, { operations: [operation] });
        if (!outcome.ok) return errors(422, asProblems(outcome.error));
        return save(outcome.value.deck, await hashOf(stored));
      }),
    marks: (raw) =>
      serial(async () => {
        const body = MarksBody.safeParse(raw);
        if (!body.success) return bad(body.error.issues[0]?.message ?? '');
        const loaded = await load();
        if (isReply(loaded)) return loaded;
        const known = new Set<string>(loaded.deck.slides.map((s) => s.id));
        const payload: Record<string, unknown> = { ...body.data };
        delete payload.v;
        delete payload.pnyx;
        const unknown = body.data.marks.find(
          (m) => typeof m.slideId === 'string' && !known.has(m.slideId),
        );
        if (unknown?.slideId) return missing(unknown.slideId);
        const text = serializePnyxFile('marks', payload);
        if (!text.ok) return errors(400, asProblems(text.error));
        const file = `${options.file.replace(/\.md$/, '')}${APP_DEFAULTS.files.marksSuffix}`;
        const written = await deps.fs.writeText(file, text.value);
        return written.ok ? { status: 200, body: { file } } : errors(500, written.error);
      }),
  };
}
