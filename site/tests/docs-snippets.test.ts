import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseDeck, validateDeck } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { asDeck, extractSnippets, toDecks } from '../src/lib/doc-snippets.ts';

const root = resolve(import.meta.dirname, '..', '..');
const PAGES = ['docs/how-to/edit-a-deck.md', 'docs/how-to/prompts-for-agents.md'] as const;

describe('extractSnippets', () => {
  const doc = ['text', '```sh', 'pnyx dev', '```', '```markdown', '::: title', 'title: A', ':::', '```', '```diff', ' a', '-b', '+c', '```'].join('\n');
  it('keeps only markdown and diff fences', () => {
    expect(extractSnippets(doc).map((s) => s.lang)).toEqual(['markdown', 'diff']);
  });
  it('reports the line of the opening fence', () => {
    expect(extractSnippets(doc)[0]?.line).toBe(5);
  });
  it('wraps slides into a deck and leaves whole decks alone', () => {
    expect(asDeck('::: title\n:::')).toContain('schemaVersion: 1');
    expect(asDeck('---\ntitle: X\n---\n')).toBe('---\ntitle: X\n---\n\n');
  });
  it('splits a diff into before and after', () => {
    const [before, after] = toDecks({ lang: 'diff', code: ' keep\n-old\n+new', line: 1 });
    expect(before).toContain('old');
    expect(before).not.toContain('new');
    expect(after).toContain('new');
    expect(after).not.toContain('old');
  });
});

describe.each([PAGES[0]])('deck.md snippets in %s', (page) => {
  const snippets = extractSnippets(readFileSync(resolve(root, page), 'utf8'));
  it.each(snippets.map((s) => [s.line, s] as const))('snippet at line %i validates', (_line, snippet) => {
    for (const source of toDecks(snippet)) {
      const parsed = parseDeck(source);
      expect(parsed.ok, JSON.stringify(parsed.ok ? [] : parsed.error)).toBe(true);
      if (!parsed.ok) return;
      const report = validateDeck(parsed.value.deck);
      expect(report.errors, JSON.stringify(report.errors)).toEqual([]);
    }
  });
});

describe('the how-to pages', () => {
  it('has deck snippets, a diff and a layout deck in the edit page', () => {
    const snippets = extractSnippets(readFileSync(resolve(root, PAGES[0]), 'utf8'));
    expect(snippets.some((s) => s.lang === 'diff')).toBe(true);
    expect(snippets.length).toBeGreaterThanOrEqual(5);
  });
  it('lists ten prompts, each with a Leads to line', () => {
    const text = readFileSync(resolve(root, PAGES[1]), 'utf8');
    expect(text.match(/^## /gm)).toHaveLength(10);
    expect(text.match(/^Leads to: /gm)).toHaveLength(10);
  });
});
