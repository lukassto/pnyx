import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { below, relativeToRoot } from '../src/paths';

describe('relativeToRoot', () => {
  it.each([
    [path.posix, '/p', '/p', 'deck.md', 'deck.md'],
    [path.posix, '/p', '/p/sub', 'deck.md', 'sub/deck.md'],
    [path.posix, '/p', '/p/sub', '../deck.md', 'deck.md'],
    [path.posix, '/p', '/p', '.', '.'],
    [path.posix, '/p', '/p/sub', '../../x', undefined],
    [path.posix, '/p', '/p', '/etc/passwd', undefined],
    [path.win32, 'C:\\p', 'C:\\p\\sub', 'deck.md', 'sub/deck.md'],
    [path.win32, 'C:\\p', 'C:\\p', 'a\\b.md', 'a/b.md'],
    [path.win32, 'C:\\p', 'C:\\p', 'a/b.md', 'a/b.md'],
    [path.win32, 'C:\\p', 'C:\\p', 'D:\\x.md', undefined],
    [path.win32, 'C:\\p', 'C:\\p', '..\\x.md', undefined],
  ])('%#', (api, root, cwd, input, expected) => {
    expect(relativeToRoot(api, root, cwd, input)).toBe(expected);
  });
});

describe('below', () => {
  it('keeps paths inside a base', () => {
    expect(below('templates', 'a/b')).toBe('templates/a/b');
    expect(below('templates', '../x')).toBeUndefined();
    expect(below('.', '../x')).toBeUndefined();
    expect(below('.', 'a\\b')).toBe('a/b');
  });
});
