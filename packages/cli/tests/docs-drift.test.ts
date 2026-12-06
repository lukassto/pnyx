import { readFileSync } from 'node:fs';
import { FORBIDDEN_DASHES } from './helpers/dashes';
import { describe, expect, it } from 'vitest';
import { generatedDocs } from '../src/docs/index';

describe('generated docs', () => {
  it.each(generatedDocs().map((d) => [d.path, d.content] as const))(
    '%s matches the committed file',
    (path, content) => {
      const file = new URL(`../../../${path}`, import.meta.url);
      expect(readFileSync(file, 'utf8')).toBe(content);
    },
  );
  it('contains no forbidden dashes', () => {
    for (const d of generatedDocs()) expect(d.content).not.toMatch(FORBIDDEN_DASHES);
  });
});
