// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../../', import.meta.url);
const read = (path: string): Buffer => readFileSync(new URL(path, root));
const pin = JSON.parse(read('LICENSE.pin.json').toString('utf8')) as {
  sha256: string;
  bytes: number;
  spdx: string;
};
const sha = (b: Buffer): string => createHash('sha256').update(b).digest('hex');

describe('the licence text', () => {
  it('is exactly the pinned MIT text', () => {
    const text = read('LICENSE');
    expect(pin.spdx).toBe('MIT');
    expect(text.length).toBe(pin.bytes);
    expect(sha(text)).toBe(pin.sha256);
    expect(read('LICENSES/MIT.txt').toString('utf8')).toContain('Permission is hereby granted');
  });

  it('names the copyright holder and the year in LICENSE', () => {
    expect(read('LICENSE').toString('utf8')).toMatch(/^Copyright \(c\) 2026 Lukas Stoll$/m);
  });

  it('is copied unchanged into every package', () => {
    for (const name of readdirSync(new URL('packages/', root)).filter(
      (n) => n !== 'node_modules',
    )) {
      expect(sha(read(`packages/${name}/LICENSE`)), name).toBe(sha(read('LICENSE')));
      const pkg = JSON.parse(read(`packages/${name}/package.json`).toString('utf8')) as {
        license: string;
        files: string[];
      };
      expect(pkg.license, name).toBe('MIT');
      expect(pkg.files, name).toEqual(expect.arrayContaining(['LICENSE']));
    }
  });

  it('keeps contributor-license and dual-license texts out of the root', () => {
    for (const file of ['COMMERCIAL.md', 'TERMS-ADDITIONAL.md', 'CLA.md', 'CLA-SIGNATURES.md']) {
      expect(() => read(file), file).toThrow();
    }
  });
});
