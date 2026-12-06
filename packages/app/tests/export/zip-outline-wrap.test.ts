import { describe, expect, it } from 'vitest';
import { descendants, nestOutline, slideLevels } from '../../src/export/outline';
import { fitText, wrapText } from '../../src/export/text-wrap';
import { createZip } from '../../src/export/zip';
import { textOf, unzip } from '../helpers/unzip';

describe('createZip', () => {
  it('stores and deflates entries that read back with a valid CRC', () => {
    const big = 'pnyx '.repeat(500);
    const zip = createZip(
      [
        { path: 'index.html', data: big },
        { path: 'dir/ü-ж.txt', data: 'small' },
        { path: 'img/a.png', data: new Uint8Array([137, 80, 78, 71, 1, 2, 3]) },
        { path: 'win\\path.txt', data: 'x' },
      ],
      Date.UTC(2026, 11, 2, 10, 30, 8),
    );
    const entries = unzip(zip);
    expect(entries.map((e) => e.path)).toEqual([
      'index.html',
      'dir/ü-ж.txt',
      'img/a.png',
      'win/path.txt',
    ]);
    expect(textOf(entries, 'index.html')).toBe(big);
    expect(entries[0]?.method).toBe(8);
    expect(entries[1]?.method).toBe(0);
    expect(entries[2]?.method).toBe(0);
    expect(zip.length).toBeLessThan(big.length);
  });
  it('is deterministic for the same time and handles an empty archive', () => {
    const a = createZip([{ path: 'a', data: 'one' }], 1_000_000_000_000);
    const b = createZip([{ path: 'a', data: 'one' }], 1_000_000_000_000);
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    expect(unzip(createZip([], 0))).toEqual([]);
  });
});

describe('outline', () => {
  it('nests entries below the nearest lower level', () => {
    const tree = nestOutline([
      { title: 'Intro', page: 1, level: 0 },
      { title: 'Part 1', page: 2, level: 0 },
      { title: 'a', page: 3, level: 1 },
      { title: 'b', page: 4, level: 1 },
      { title: 'Part 2', page: 5, level: 0 },
      { title: 'c', page: 6, level: 1 },
    ]);
    expect(tree.map((n) => n.title)).toEqual(['Intro', 'Part 1', 'Part 2']);
    expect(tree[1]?.children.map((n) => n.title)).toEqual(['a', 'b']);
    expect(descendants(tree[1]!)).toBe(2);
  });
  it('lets a child without a chapter stand at the top', () => {
    expect(nestOutline([{ title: 'x', page: 1, level: 1 }]).length).toBe(1);
  });
  it('derives levels from section slides', () => {
    expect(slideLevels(['title', 'section', 'bullets', 'section', 'quote'])).toEqual([
      0, 0, 1, 0, 1,
    ]);
    expect(slideLevels(['title', 'bullets'])).toEqual([0, 0]);
  });
});

const width = (t: string, size: number): number => Array.from(t).length * size * 0.5;

describe('wrapText and fitText', () => {
  it('wraps at the width and keeps paragraph breaks', () => {
    expect(wrapText('one two three four', 40, 10, width)).toEqual(['one two', 'three', 'four']);
    expect(wrapText('a\n\nb', 100, 10, width)).toEqual(['a', '', 'b']);
  });
  it('wraps Cyrillic like Latin text', () => {
    const lines = wrapText('Привет мир как дела сегодня', 60, 10, width);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(' ')).toBe('Привет мир как дела сегодня');
    expect(lines.every((l) => width(l, 10) <= 60)).toBe(true);
  });
  it('breaks a word that is wider than a line', () => {
    const lines = wrapText('abcdefghijklmnopqrstuvwxyz', 50, 10, width);
    expect(lines.every((l) => width(l, 10) <= 50)).toBe(true);
    expect(lines.join('')).toBe('abcdefghijklmnopqrstuvwxyz');
  });
  it('cuts to a width with an ellipsis', () => {
    expect(fitText('short', 100, 10, width)).toBe('short');
    const cut = fitText('a very long heading indeed', 60, 10, width);
    expect(cut.endsWith('…')).toBe(true);
    expect(width(cut, 10)).toBeLessThanOrEqual(60);
  });
});
