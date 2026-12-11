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

  it('has an 8 by 3 mark of half blocks, so the banner stays three rows tall', () => {
    expect(BANNER_ART.mark).toHaveLength(3);
    expect(BANNER_ART.mark.every((r) => Array.from(r).length === 8)).toBe(true);
    expect(BANNER_ART.mark.join('')).toMatch(/^[ ▀▄█]+$/u);
  });
});
