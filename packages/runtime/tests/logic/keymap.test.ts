import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mapKey } from '../../src/logic/keys';
import { KEY_GROUPS } from '../../src/logic/keymap';
import { en } from '../../src/messages/en';
import { KEY_SPEC } from '../helpers/keymap-spec';

const docs = readFileSync(
  join(import.meta.dirname, '../../../../docs/reference/keyboard.md'),
  'utf8',
);

describe('key map', () => {
  const rows = KEY_GROUPS.flatMap((g) => g.rows);
  it('has a spec, a message and a working sample key for every help row', () => {
    for (const row of rows) {
      const spec = KEY_SPEC[row.label];
      expect(spec, row.label).toBeDefined();
      expect(Object.keys(en), row.label).toContain(row.label);
      const page = row.page === 'deck' ? 'deck' : 'notes';
      expect(mapKey(spec!.sample, page)?.t, row.label).toBe(spec!.action);
    }
    expect(Object.keys(KEY_SPEC).sort()).toEqual(rows.map((r) => r.label).sort());
  });
  it('keeps the keyboard reference in step: every row is documented as written', () => {
    for (const row of rows) expect(docs, row.label).toContain(`| ${KEY_SPEC[row.label]!.docs} |`);
  });
  it('lists notes-only keys on the notes page only', () => {
    expect(mapKey({ key: 'm' }, 'deck')).toBeNull();
    expect(mapKey({ key: 'v' }, 'deck')?.t).toBe('view');
    expect(mapKey({ key: 'S' }, 'notes')?.t).not.toBe('speaker');
  });
  it('maps Shift+E to edit before the eraser, and Alt+digit to tabs without taking other Alt keys', () => {
    expect(mapKey({ key: 'E', shiftKey: true }, 'notes')).toEqual({ t: 'edit' });
    expect(mapKey({ key: 'e' }, 'notes')).toEqual({ t: 'tool', tool: 'eraser' });
    expect(mapKey({ key: '2', altKey: true, code: 'Digit2' }, 'notes')).toEqual({
      t: 'tab',
      index: 1,
    });
    expect(mapKey({ key: '¡', altKey: true, code: 'Digit1' }, 'notes')).toEqual({
      t: 'tab',
      index: 0,
    });
    expect(mapKey({ key: 'f', altKey: true }, 'notes')).toBeNull();
    expect(mapKey({ key: '1', altKey: true, code: 'Digit1' }, 'deck')).toBeNull();
    expect(mapKey({ key: 'm', metaKey: true }, 'notes')).toBeNull();
  });
  it('takes Ctrl or Cmd+K for the palette and S for the mode, on the speaker page only', () => {
    expect(mapKey({ key: 'k', ctrlKey: true }, 'notes')).toEqual({ t: 'palette' });
    expect(mapKey({ key: 'K', metaKey: true }, 'notes')).toEqual({ t: 'palette' });
    expect(mapKey({ key: 'k', ctrlKey: true, altKey: true }, 'notes')).toBeNull();
    expect(mapKey({ key: 'f', ctrlKey: true }, 'notes')).toBeNull();
    expect(mapKey({ key: 'k', ctrlKey: true }, 'deck')).toBeNull();
    expect(mapKey({ key: 's' }, 'notes')).toEqual({ t: 'mode' });
    expect(mapKey({ key: 's' }, 'deck')).toEqual({ t: 'speaker' });
  });
});
