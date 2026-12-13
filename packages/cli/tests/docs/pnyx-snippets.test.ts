import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import { parsePnyxFile } from '@pnyx/core';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../../../..');
const PAGES = [
  'docs/reference/pnyx-files.md',
  'docs/reference/theme-schema.md',
  'docs/how-to/write-a-layout.md',
] as const;
const HEADER = /^pnyx: (theme|template|layout)$/m;

/** The yaml fences of a page that start a design file: they carry the header line. */
function designSnippets(page: string): { line: number; text: string; kind: string }[] {
  const lines = readFileSync(path.join(root, page), 'utf8').split('\n');
  const out: { line: number; text: string; kind: string }[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i] !== '```yaml') continue;
    const end = lines.indexOf('```', i + 1);
    const text = `${lines.slice(i + 1, end).join('\n')}\n`;
    const kind = HEADER.exec(text)?.[1];
    if (kind !== undefined) out.push({ line: i + 1, text, kind });
  }
  return out;
}

describe.each(PAGES)('design file snippets in %s', (page) => {
  const snippets = designSnippets(page);
  it('has at least one snippet', () => {
    expect(snippets.length).toBeGreaterThan(0);
  });
  it.each(snippets.map((s) => [s.line, s] as const))('snippet at line %i validates', (_line, s) => {
    const parsed = parsePnyxFile(s.text, s.kind as 'theme' | 'template' | 'layout');
    expect(parsed.ok, JSON.stringify(parsed.ok ? [] : parsed.error)).toBe(true);
  });
});

describe('the presenter layout example', () => {
  it('validates as a presenter-layout file', () => {
    const page = readFileSync(path.join(root, 'docs/how-to/save-presenter-layouts.md'), 'utf8');
    const text = /```json\n(\{\n {2}"pnyx": "presenter-layout"[\s\S]*?)```/.exec(page)?.[1] ?? '';
    const parsed = parsePnyxFile(text, 'presenter-layout');
    expect(parsed.ok, JSON.stringify(parsed.ok ? [] : parsed.error)).toBe(true);
  });
});

describe('the hand-written theme example', () => {
  it('is complete and 25 lines long', () => {
    const [theme] = designSnippets('docs/reference/pnyx-files.md');
    expect(theme?.kind).toBe('theme');
    expect(theme?.text.trimEnd().split('\n')).toHaveLength(25);
  });
});
