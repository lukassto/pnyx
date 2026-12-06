import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BANNER_ART } from '../../src/banner/data';

const pkg = path.resolve(import.meta.dirname, '../..');

describe('banner data', () => {
  it('is what the generator writes from banner-art.json', () => {
    const r = spawnSync(process.execPath, ['scripts/generate-banner-data.mjs', '--check'], {
      cwd: pkg,
      encoding: 'utf8',
    });
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
  });

  it('stays small', () => {
    expect(readFileSync(path.join(pkg, 'src/banner/data.ts')).length).toBeLessThan(3 * 1024);
  });

  it('has a 18 by 11 mark, a 40 by 7 wordmark with four letters and an 8 by 5 compact mark', () => {
    expect(BANNER_ART.mark).toHaveLength(11);
    expect(BANNER_ART.mark.every((r) => Array.from(r).length === 18)).toBe(true);
    expect(BANNER_ART.name).toHaveLength(7);
    expect(BANNER_ART.name.every((r) => Array.from(r).length === 40)).toBe(true);
    expect(BANNER_ART.letterBounds).toHaveLength(5);
    expect(BANNER_ART.letterBounds.at(-1)).toBe(40);
    expect(BANNER_ART.compact).toHaveLength(5);
    expect(BANNER_ART.compact.every((r) => Array.from(r).length === 8)).toBe(true);
  });
});
