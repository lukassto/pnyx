import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { expectedMeta, metaProblems } from '../../../scripts/package-meta.mjs';

const packages = resolve(import.meta.dirname, '../..');
const dirs = readdirSync(packages).filter((dir) => {
  try {
    readFileSync(resolve(packages, dir, 'package.json'));
    return true;
  } catch {
    return false;
  }
});
const read = (dir: string) =>
  JSON.parse(readFileSync(resolve(packages, dir, 'package.json'), 'utf8')) as Record<
    string,
    unknown
  >;

describe('package metadata', () => {
  it('covers the seven packages', () => {
    expect(dirs.sort()).toEqual(['app', 'cli', 'core', 'lint', 'mcp', 'render', 'runtime']);
  });

  it.each(dirs)('%s names its repository, homepage, bugs, author and keywords', (dir) => {
    expect(metaProblems(read(dir), dir)).toEqual([]);
    expect(read(dir).homepage).toBe('https://lukassto.github.io/pnyx/');
    expect(read(dir).funding).toBe('https://github.com/sponsors/lukassto');
    expect(read(dir).repository).toEqual({
      type: 'git',
      url: 'git+https://github.com/lukassto/pnyx.git',
      directory: `packages/${dir}`,
    });
  });

  it('finds what is wrong', () => {
    const wrong = { ...read('core'), repository: { type: 'git', url: 'x' }, author: 'A <a@b.c>' };
    expect(metaProblems(wrong, 'core')).toHaveLength(2);
    expect(expectedMeta('core').bugs.url).toBe('https://github.com/lukassto/pnyx/issues');
  });
});
