import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../src/config/defaults';
import { parseDeck } from '../../src/parse/parse-deck';
import { serializeDeck } from '../../src/parse/serialize';
import { SMALL_DECK } from '../fixtures/decks';

const withBrief = (brief: string): string => SMALL_DECK.replace('---\n', `---\nbrief:\n${brief}`);

const codes = (source: string): string[] => {
  const r = parseDeck(source);
  return r.ok ? [] : r.error.map((i) => i.code);
};

describe('brief.request and brief.look', () => {
  it('round-trips several lines of free text and a look wish', () => {
    const request =
      'Twenty minutes for the product team.\n\nMust include: roadmap.\n  Indented line';
    const first = parseDeck(withBrief('  request: x\n'));
    if (!first.ok) throw new Error('fixture');
    first.value.deck.meta.brief = { request, look: 'warm, calm, serif titles' };
    const text = serializeDeck(first.value.deck);
    const again = parseDeck(text);
    expect(again.ok && again.value.deck.meta.brief).toEqual({
      request,
      look: 'warm, calm, serif titles',
    });
    expect(
      serializeDeck(
        (again as unknown as { value: { deck: Parameters<typeof serializeDeck>[0] } }).value.deck,
      ),
    ).toBe(text);
  });

  it('keeps the older fields next to the new ones', () => {
    const r = parseDeck(withBrief('  request: Short ask\n  audience: Everyone\n'));
    expect(r.ok && r.value.deck.meta.brief).toEqual({
      request: 'Short ask',
      audience: 'Everyone',
    });
  });

  it('limits the length from the defaults', () => {
    const long = 'a'.repeat(DEFAULTS.extend.maxBriefRequest + 1);
    expect(codes(withBrief(`  request: ${long}\n`))).toEqual(['E_SCHEMA_TEXT_TOO_LONG']);
    const longLook = 'a'.repeat(DEFAULTS.extend.maxBriefLook + 1);
    expect(codes(withBrief(`  look: ${longLook}\n`))).toEqual(['E_SCHEMA_TEXT_TOO_LONG']);
  });

  it('rejects hidden and bidirectional characters', () => {
    expect(codes(withBrief('  request: "a\\u202Eb"\n'))).toEqual(['E_SCHEMA_FORBIDDEN_CHARS']);
  });
});

describe('theme names', () => {
  const theme = (value: string): string => SMALL_DECK.replace('---\n', `---\ntheme: ${value}\n`);

  it('reports an unknown plain name as a missing theme and lists the built-in ones', () => {
    const r = parseDeck(theme('nonexistent'));
    expect(r.ok).toBe(false);
    const issue = r.ok ? undefined : r.error[0];
    expect(issue?.code).toBe('E_THEME_UNKNOWN');
    expect(issue?.message).toContain('Theme not found');
    expect(issue?.message).toContain('cyan-mint');
  });

  it('still calls a real unsafe path unsafe', () => {
    expect(codes(theme('../evil.pnyx'))).toEqual(['E_SCHEMA_UNSAFE_PATH']);
    expect(codes(theme('https://x.example/t'))).toEqual(['E_SCHEMA_UNSAFE_PATH']);
  });

  it('accepts built-in names and local files', () => {
    expect(codes(theme('cyan-mint'))).toEqual([]);
    expect(codes(theme('themes/mine/theme.pnyx'))).toEqual([]);
  });
});
