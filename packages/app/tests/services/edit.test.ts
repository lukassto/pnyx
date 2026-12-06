import { parseDeck } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { createEditHandlers } from '../../src/services/edit';
import { hashOf } from '../../src/services/hash';
import { parsePath, setAt } from '../../src/services/edit-path';
import { memoryFs, textOf } from '../../src/testing/memory-fs';
import { VALID_DECK } from '../../src/testing/deps';

const DECK = `${VALID_DECK}
---

::: cards
id: ideas
title: Three ideas
cards:
  - title: One
    text: First text.
  - title: Two
    text: Second text.
  - title: Three
    text: Third text.
:::

Notes:
Cards notes.
`;

function setup(source = DECK) {
  const fs = memoryFs({ 'deck.md': source });
  const handlers = createEditHandlers({ fs }, { file: 'deck.md' });
  return { fs, handlers };
}
const body = (r: { body: unknown }) => r.body as Record<string, unknown>;
const note = (slideId: string, text: string, baseHash: string | null) => ({
  slideId,
  field: 'notes',
  baseHash,
  patch: { text },
});

describe('read', () => {
  it('returns the notes and their hash', async () => {
    const { handlers } = setup();
    const r = await handlers.read({ slideId: 'ideas', field: 'notes' });
    expect(body(r)).toEqual({ text: 'Cards notes.', baseHash: await hashOf('Cards notes.') });
  });
  it('refuses a bad query and an unknown slide', async () => {
    const { handlers } = setup();
    expect((await handlers.read({ slideId: 'ideas', field: 'title' })).status).toBe(400);
    expect((await handlers.read({ slideId: 'nope', field: 'notes' })).status).toBe(404);
  });
});

describe('write', () => {
  it('changes notes, accepts the matching hash and writes canonical form', async () => {
    const { handlers, fs } = setup();
    const r = await handlers.write(note('opening', 'New notes.', await hashOf('Say hello.')));
    expect(r.status).toBe(200);
    expect(body(r).baseHash).toBe(await hashOf('New notes.'));
    const deck = parseDeck(textOf(fs, 'deck.md') ?? '');
    expect(deck.ok && deck.value.deck.slides[0]?.notes).toBe('New notes.');
  });
  it('lets a save without a known hash through and refuses a stale one', async () => {
    const { handlers, fs } = setup();
    expect((await handlers.write(note('opening', 'First.', null))).status).toBe(200);
    const before = textOf(fs, 'deck.md');
    const stale = await handlers.write(note('opening', 'Second.', await hashOf('Say hello.')));
    expect(stale.status).toBe(409);
    expect(textOf(fs, 'deck.md')).toBe(before);
  });
  it('replaces text inside a nested field and leaves the others', async () => {
    const { handlers, fs } = setup();
    const r = await handlers.write({
      slideId: 'ideas',
      field: 'text',
      baseHash: null,
      patch: { before: 'Second text.', after: 'Changed text.' },
    });
    expect(r.status).toBe(200);
    const text = textOf(fs, 'deck.md') ?? '';
    expect(text).toContain('Changed text.');
    expect(text).toContain('First text.');
  });
  it('refuses text that is missing, ambiguous or in the notes', async () => {
    const { handlers } = setup();
    const edit = (before: string) =>
      handlers.write({
        slideId: 'ideas',
        field: 'text',
        baseHash: null,
        patch: { before, after: 'x' },
      });
    expect((await edit('absent')).status).toBe(422);
    expect((await edit(' text.')).status).toBe(422);
    expect((await edit('Cards notes.')).status).toBe(422);
  });
  it('refuses a result that breaks the schema with its issues', async () => {
    const { handlers, fs } = setup();
    const before = textOf(fs, 'deck.md');
    const r = await handlers.write({
      slideId: 'ideas',
      field: 'text',
      baseHash: null,
      patch: { before: 'Three ideas', after: 'x'.repeat(500) },
    });
    expect(r.status).toBe(422);
    expect(JSON.stringify(r.body)).toContain('E_');
    expect(textOf(fs, 'deck.md')).toBe(before);
  });
  it('lets only one of two simultaneous edits with the same base win', async () => {
    const { handlers } = setup();
    const base = await hashOf('Cards notes.');
    const [a, b] = await Promise.all([
      handlers.write(note('ideas', 'A', base)),
      handlers.write(note('ideas', 'B', base)),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
  });
  it('adds a section after a slide and refuses an unknown slide or a bad body', async () => {
    const { handlers, fs } = setup();
    const add = (slideId: string, title: string) =>
      handlers.write({ slideId, field: 'new-slide', baseHash: null, patch: { title } });
    expect((await add('opening', 'Extra')).status).toBe(200);
    const deck = parseDeck(textOf(fs, 'deck.md') ?? '');
    expect(deck.ok && deck.value.deck.slides[1]?.type).toBe('section');
    expect((await add('nope', 'Extra')).status).toBe(404);
    expect((await handlers.write({ field: 'text' })).status).toBe(400);
  });
  it('reports a deck that no longer parses', async () => {
    const { handlers } = setup('not a deck');
    expect((await handlers.write(note('a', 'x', null))).status).toBe(422);
  });
});

describe('marks', () => {
  const file = (slideId: string) => ({
    v: 1,
    deck: 'abc',
    marks: [{ kind: 'pin', slideId, x: 0.5, y: 0.5 }],
  });
  it('writes the marks file next to the deck', async () => {
    const { handlers, fs } = setup();
    expect((await handlers.marks(file('ideas'))).status).toBe(200);
    expect(textOf(fs, 'deck.marks.pnyx')).toContain('"deck": "abc"');
  });
  it('refuses unknown slides, out-of-range values and a wrong version', async () => {
    const { handlers } = setup();
    expect((await handlers.marks(file('nope'))).status).toBe(404);
    expect((await handlers.marks({ ...file('ideas'), v: 2 })).status).toBe(400);
    expect((await handlers.marks({ v: 1, deck: 'a', marks: [{ kind: 'pin', x: 3 }] })).status).toBe(
      400,
    );
  });
});

describe('edit paths', () => {
  it('parses plain paths only', () => {
    expect(parsePath('cards[1].text')).toEqual(['cards', '1', 'text']);
    expect(parsePath('__proto__')).toBeUndefined();
    expect(parsePath('')).toBeUndefined();
  });
  it('sets only existing places without touching the input', () => {
    const root = { a: [{ b: 'x' }] };
    expect(setAt(root, ['a', '0', 'b'], 'y')).toEqual({ a: [{ b: 'y' }] });
    expect(root.a[0]?.b).toBe('x');
    expect(setAt(root, ['a', '1'], 'y')).toBeUndefined();
    expect(setAt(root, ['c'], 'y')).toBeUndefined();
  });
});
