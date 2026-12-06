import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES } from '@pnyx/lint';
import { DASHES } from './helpers/dashes';
import { describe, expect, it } from 'vitest';
import { generatedDocs } from '../src/docs/index';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const rules = RULES.map((r) => ({
  id: r.id,
  code: r.code,
  severity: r.severity,
  tags: r.tags,
  summary: r.summary,
  fix: r.fix,
}));

describe('generated pages', () => {
  it('match the files in the repository, run pnpm --filter @pnyx/mcp docs:generate to update', () => {
    const docs = generatedDocs({ rules });
    expect(docs.length).toBeGreaterThan(8);
    for (const doc of docs)
      expect(readFileSync(resolve(root, doc.path), 'utf8'), doc.path).toBe(doc.content);
  });

  it('contain no em dashes, spaced en dashes or unreplaced placeholders', () => {
    for (const doc of generatedDocs({ rules })) {
      expect(doc.content, doc.path).not.toMatch(DASHES);
    }
  });
});
