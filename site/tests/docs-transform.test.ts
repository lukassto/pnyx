import { describe, expect, it, vi } from 'vitest';
import { describe as describeBody, frontmatter, omitSections, rewriteLinks, splitTitle } from '../src/lib/docs-transform.ts';

const ctx = {
  base: '/x',
  repoBlobUrl: 'https://example.test/blob/main',
  pages: [{ source: 'docs/reference/format.md', slug: 'docs/reference/format' }],
};

describe('splitTitle', () => {
  it('takes the level 1 heading as title', () => {
    expect(splitTitle('# Hello\n\nBody', 'a.md')).toEqual({ title: 'Hello', body: '\nBody' });
  });
  it('rejects a file without a heading', () => {
    expect(() => splitTitle('Body', 'a.md')).toThrow('a.md');
  });
});

describe('describe', () => {
  it('uses the first prose paragraph without markup', () => {
    expect(describeBody('| a |\n\nSee [the **docs**](x.md) now.\n\nMore')).toBe('See the docs now.');
  });
  it('cuts long text at a word boundary', () => {
    const text = describeBody('word '.repeat(80));
    expect(text.endsWith('...')).toBe(true);
    expect(text.length).toBeLessThanOrEqual(184);
  });
});

describe('omitSections', () => {
  const body = '## Keep\na\n## Drop\nb\n### Child\nc\n## After\nd';
  it('removes a section with its children', () => {
    expect(omitSections(body, ['Drop'], vi.fn())).toBe('## Keep\na\n## After\nd');
  });
  it('warns about a missing section', () => {
    const warn = vi.fn();
    expect(omitSections(body, ['Nope'], warn)).toBe(body);
    expect(warn).toHaveBeenCalledOnce();
  });
});

describe('rewriteLinks', () => {
  const from = 'docs/explanation/why.md';
  it('maps published pages to site routes and keeps the anchor', () => {
    expect(rewriteLinks('[f](../reference/format.md#x)', from, ctx)).toBe('[f](/x/docs/reference/format/#x)');
  });
  it('sends other repository files to GitHub', () => {
    expect(rewriteLinks('[a](../../AGENTS.md)', from, ctx)).toBe('[a](https://example.test/blob/main/AGENTS.md)');
  });
  it('leaves absolute, anchor and root links alone', () => {
    const text = '[a](https://a.test) [b](#c) [d](/e)';
    expect(rewriteLinks(text, from, ctx)).toBe(text);
  });
});

describe('frontmatter', () => {
  it('quotes values as JSON strings', () => {
    expect(frontmatter({ title: 'a: "b"' })).toBe('---\ntitle: "a: \\"b\\""\n---\n');
  });
});
