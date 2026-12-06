import { describe, expect, it } from 'vitest';
import { editMulti, multiText, newMulti } from '../../src/wizard/edit-multi';
import type { MultiState } from '../../src/wizard/edit-multi';
import type { Key } from '../../src/wizard/types';

const at = (lines: string[], row: number, col: number): MultiState => ({ lines, row, col });
const named = (name: string, extra: Partial<Key> = {}): Key => ({ name, ch: '', ...extra });
const hit = (m: MultiState, name: string, extra: Partial<Key> = {}) =>
  editMulti(m, named(name, extra), name);
const typed = (m: MultiState, ch: string) => editMulti(m, { name: undefined, ch }, undefined);

describe('newMulti and multiText', () => {
  it('starts on one empty line for no text', () => {
    expect(newMulti('')).toEqual({ lines: [''], row: 0, col: 0 });
  });

  it('puts the cursor at the end of the last line', () => {
    expect(newMulti('ab\ncde')).toEqual({ lines: ['ab', 'cde'], row: 1, col: 3 });
  });

  it('trims trailing whitespace of the whole text only', () => {
    expect(multiText(at(['  a ', 'b  ', '', ''], 0, 0))).toBe('  a \nb');
  });
});

describe('Enter handling', () => {
  it('submits on a plain Enter', () => {
    expect(hit(at(['abc'], 0, 3), 'return')).toBe('submit');
  });

  it('turns a trailing backslash at the end of the line into a new line', () => {
    const m = at(['abc\\'], 0, 4);
    expect(hit(m, 'return')).toBeUndefined();
    expect(m).toEqual({ lines: ['abc', ''], row: 1, col: 0 });
  });

  it('submits when the backslash is not at the cursor', () => {
    const m = at(['abc\\'], 0, 2);
    expect(hit(m, 'return')).toBe('submit');
    expect(m.lines).toEqual(['abc\\']);
  });

  it('adds a line for Shift+Enter, Alt+Enter and a pasted break', () => {
    const a = at(['abcd'], 0, 2);
    expect(hit(a, 'return', { shift: true })).toBeUndefined();
    expect(a).toEqual({ lines: ['ab', 'cd'], row: 1, col: 0 });
    const b = at(['x'], 0, 1);
    hit(b, 'return', { meta: true });
    expect(b.lines).toEqual(['x', '']);
    const c = at(['x'], 0, 0);
    hit(c, 'enter');
    expect(c).toEqual({ lines: ['', 'x'], row: 1, col: 0 });
  });
});

describe('cursor movement', () => {
  it('moves left inside a line and over a line start', () => {
    const m = at(['ab', 'cd'], 1, 1);
    hit(m, 'left');
    expect(m).toMatchObject({ row: 1, col: 0 });
    hit(m, 'left');
    expect(m).toMatchObject({ row: 0, col: 2 });
  });

  it('stays at the very start on left', () => {
    const m = at(['ab'], 0, 0);
    hit(m, 'left');
    expect(m).toMatchObject({ row: 0, col: 0 });
  });

  it('moves right inside a line and over a line end', () => {
    const m = at(['ab', 'cd'], 0, 1);
    hit(m, 'right');
    expect(m).toMatchObject({ row: 0, col: 2 });
    hit(m, 'right');
    expect(m).toMatchObject({ row: 1, col: 0 });
  });

  it('stays at the very end on right', () => {
    const m = at(['ab'], 0, 2);
    hit(m, 'right');
    expect(m).toMatchObject({ row: 0, col: 2 });
  });

  it('moves up and down and clamps the column to the shorter line', () => {
    const m = at(['a', 'long line'], 1, 6);
    hit(m, 'up');
    expect(m).toMatchObject({ row: 0, col: 1 });
    hit(m, 'up');
    expect(m).toMatchObject({ row: 0, col: 1 });
    hit(m, 'down');
    expect(m).toMatchObject({ row: 1, col: 1 });
    hit(m, 'down');
    expect(m).toMatchObject({ row: 1, col: 1 });
  });

  it('jumps with Home, Ctrl+A and End', () => {
    const m = at(['hello'], 0, 3);
    hit(m, 'home');
    expect(m.col).toBe(0);
    m.col = 4;
    editMulti(m, { name: 'a', ctrl: true, ch: '' }, 'a');
    expect(m.col).toBe(0);
    hit(m, 'end');
    expect(m.col).toBe(5);
  });
});

describe('erasing', () => {
  it('backspace removes the character before the cursor', () => {
    const m = at(['abc'], 0, 2);
    hit(m, 'backspace');
    expect(m).toEqual({ lines: ['ac'], row: 0, col: 1 });
  });

  it('backspace at a line start joins it with the line above', () => {
    const m = at(['ab', 'cd'], 1, 0);
    hit(m, 'backspace');
    expect(m).toEqual({ lines: ['abcd'], row: 0, col: 2 });
  });

  it('backspace at the very start does nothing', () => {
    const m = at(['ab'], 0, 0);
    hit(m, 'backspace');
    expect(m).toEqual({ lines: ['ab'], row: 0, col: 0 });
  });

  it('delete removes the character under the cursor and keeps the column', () => {
    const m = at(['abc'], 0, 1);
    hit(m, 'delete');
    expect(m).toEqual({ lines: ['ac'], row: 0, col: 1 });
  });

  it('Ctrl+U deletes everything before the cursor', () => {
    const m = at(['abcdef'], 0, 3);
    editMulti(m, { name: 'u', ctrl: true, ch: '' }, 'u');
    expect(m).toEqual({ lines: ['def'], row: 0, col: 0 });
  });
});

describe('typing', () => {
  it('inserts typed and pasted text at the cursor', () => {
    const m = at(['ad'], 0, 1);
    typed(m, 'bc');
    expect(m).toEqual({ lines: ['abcd'], row: 0, col: 3 });
  });

  it('ignores control characters, Ctrl and Alt combinations and unknown keys', () => {
    const m = at(['a'], 0, 1);
    typed(m, '\u0007');
    editMulti(m, { name: 'x', ctrl: true, ch: 'x' }, 'x');
    editMulti(m, { name: 'x', meta: true, ch: 'x' }, 'x');
    editMulti(m, { name: 'f5', ch: '' }, 'f5');
    editMulti(m, {}, undefined);
    expect(m).toEqual({ lines: ['a'], row: 0, col: 1 });
  });
});
