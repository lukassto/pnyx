import { parseDeck } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { diffDecks, fieldChanges, isEmptyDiff } from '../../src/export/deck-diff';
import { diffLines } from '../../src/export/diff-lines';
import { slideLabel } from '../../src/services/text';

const deck = (meta: string, slides: string[]) => {
  const parsed = parseDeck(`---\ntitle: T\nlang: en\n${meta}---\n\n${slides.join('\n---\n\n')}`);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
  return parsed.value.deck;
};
const title = (id: string, text: string, notes = '') =>
  `::: title\nid: ${id}\ntitle: ${text}\n:::\n\n${notes === '' ? '' : `Notes:\n${notes}\n`}`;
const stmt = (id: string, text: string) => `::: statement\nid: ${id}\ntext: ${text}\n:::\n`;

const base = deck('', [title('a', 'One'), stmt('b', 'Two'), stmt('c', 'Three'), stmt('d', 'Four')]);

describe('diffDecks', () => {
  it('finds nothing in equal decks', () => {
    expect(isEmptyDiff(diffDecks(base, base, slideLabel))).toBe(true);
  });
  it('reports added, removed, moved and changed slides with their fields', () => {
    const next = deck('', [
      title('a', 'One', 'New notes'),
      stmt('c', 'Three'),
      stmt('b', 'Two changed'),
      stmt('e', 'Five'),
    ]);
    const d = diffDecks(base, next, slideLabel);
    expect(d.added.map((s) => [s.id, s.position])).toEqual([['e', 4]]);
    expect(d.removed.map((s) => [s.id, s.position])).toEqual([['d', 4]]);
    expect(d.moved.map((s) => s.id)).toEqual(['b']);
    expect(d.moved[0]).toMatchObject({ from: 2, to: 3 });
    const a = d.changed.find((s) => s.id === 'a');
    expect(a?.notesChanged).toBe(true);
    expect(a?.fields).toEqual([{ path: 'notes', before: '', after: 'New notes' }]);
    const b = d.changed.find((s) => s.id === 'b');
    expect(b?.notesChanged).toBe(false);
    expect(b?.fields).toEqual([{ path: 'text', before: 'Two', after: 'Two changed' }]);
  });
  it('reports theme and meta changes', () => {
    const a = deck('theme: cyan-mint\n', [stmt('x', 'One')]);
    const b = deck('theme: clean-light\nduration: 20\n', [stmt('x', 'One')]);
    const paths = diffDecks(a, b, slideLabel)
      .meta.map((m) => m.path)
      .sort();
    expect(paths).toEqual(['duration', 'theme']);
  });
  it('counts a single swap as one move, not two', () => {
    const swapped = deck('', [
      title('a', 'One'),
      stmt('c', 'Three'),
      stmt('b', 'Two'),
      stmt('d', 'Four'),
    ]);
    expect(diffDecks(base, swapped, slideLabel).moved).toHaveLength(1);
  });
  it('compares nested values by path', () => {
    expect(fieldChanges({ a: { b: [1, 2] } }, { a: { b: [1, 3] } })).toEqual([
      { path: 'a.b[1]', before: '2', after: '3' },
    ]);
  });
});

describe('diffLines', () => {
  const d = diffDecks(base, deck('', [title('a', 'One'), stmt('b', 'Two!')]), slideLabel);
  it('prints plain lines without colour', () => {
    const out = diffLines(d, false).join('\n');
    expect(out).not.toContain('\u001b');
    expect(out).toContain('- slide c "Three" was at position 3');
    expect(out).toContain('* slide b "Two!" changed: text');
    expect(out).toContain('text: Two -> Two!');
    expect(out).toContain('0 added, 2 removed, 0 moved, 1 changed, 0 meta changes.');
  });
  it('colours lines when asked', () => {
    expect(diffLines(d, true).join('\n')).toContain('\u001b[31m');
  });
});
