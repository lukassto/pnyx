import { describe, expect, it } from 'vitest';
import { parseDeck } from '../../src/parse/parse-deck';
import { effectiveTrust, isFreeMode } from '../../src/validate/trust';

const owner = (level: 'strict' | 'extended' | 'custom') => ({ level, source: 'the flag --trust' });

const deck = (front: string, body: string): string =>
  `---\ntitle: Owner trust\nschemaVersion: 1\n${front}---\n\n${body}\n`;

const HTML = '::: html\nhtml: "<p>Hello</p>"\n:::';
const LONG_TITLE = `::: statement\ntext: ${Array.from({ length: 30 }, () => 'word').join(' ')}\n:::`;

describe('effectiveTrust', () => {
  it('keeps what the deck declares without an owner setting', () => {
    expect(effectiveTrust(undefined, undefined).level).toBe('strict');
    expect(effectiveTrust('custom', undefined).level).toBe('custom');
  });
  it('uses the owner level as the default and the ceiling', () => {
    expect(effectiveTrust(undefined, owner('extended')).level).toBe('extended');
    expect(effectiveTrust('strict', owner('custom')).level).toBe('strict');
    const capped = effectiveTrust('custom', owner('extended'));
    expect(capped.level).toBe('extended');
    expect(capped.issues.map((i) => [i.code, i.severity])).toEqual([['E_TRUST_CAPPED', 'warning']]);
    expect(capped.issues[0]?.message).toContain('the flag --trust');
  });
  it('lets an owner lock decks down to strict', () => {
    expect(effectiveTrust('extended', owner('strict')).level).toBe('strict');
  });
  it('is free mode only above strict', () => {
    expect(isFreeMode(undefined)).toBe(false);
    expect(isFreeMode(owner('strict'))).toBe(false);
    expect(isFreeMode(owner('extended'))).toBe(true);
  });
});

describe('parseDeck with the owner setting', () => {
  it('refuses an html slide in a strict deck without a setting', () => {
    const r = parseDeck(deck('', HTML));
    expect(!r.ok && r.error.map((i) => i.code)).toEqual(['E_TRUST_REQUIRED']);
  });
  it('builds the same deck in free mode, without a grant in the deck', () => {
    const r = parseDeck(deck('', HTML), { owner: owner('extended') });
    expect(r.ok && r.value.deck.meta.trust).toBe('extended');
  });
  it('never lets the deck raise itself above the owner', () => {
    const r = parseDeck(deck('trust: custom\n', HTML), { owner: owner('extended') });
    expect(r.ok && r.value.deck.meta.trust).toBe('extended');
    expect(r.ok && r.value.warnings.map((w) => w.code)).toContain('E_TRUST_CAPPED');
    const locked = parseDeck(deck('trust: extended\n', HTML), { owner: owner('strict') });
    expect(!locked.ok && locked.error.map((i) => i.code)).toEqual(['E_TRUST_REQUIRED']);
  });
  it('turns word limits into warnings in free mode and keeps the text', () => {
    expect(parseDeck(deck('', LONG_TITLE)).ok).toBe(false);
    const r = parseDeck(deck('', LONG_TITLE), { owner: owner('extended') });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const slide = r.value.deck.slides[0] as { text: string };
    expect(slide.text.split(' ')).toHaveLength(30);
    expect(r.value.warnings.map((w) => [w.code, w.severity, w.path])).toContainEqual([
      'E_SCHEMA_TOO_MANY_WORDS',
      'warning',
      'text',
    ]);
  });
  it('keeps every other rule an error in free mode, also next to a word limit', () => {
    const tooLong = `::: statement\ntext: ${'x'.repeat(400)}\n:::`;
    const r = parseDeck(deck('', tooLong), { owner: owner('custom') });
    expect(!r.ok && r.error.map((i) => i.code)).toEqual(['E_SCHEMA_TEXT_TOO_LONG']);
    const both = `::: statement\ntext: ${Array.from({ length: 30 }, () => 'word').join(' ')} <b>x</b>\n:::`;
    const mixed = parseDeck(deck('', both), { owner: owner('custom') });
    expect(!mixed.ok && mixed.error.map((i) => i.code).sort()).toEqual([
      'E_SCHEMA_HTML_NOT_ALLOWED',
      'E_SCHEMA_TOO_MANY_WORDS',
    ]);
  });
  it('keeps a strict owner setting strict about words', () => {
    expect(parseDeck(deck('', LONG_TITLE), { owner: owner('strict') }).ok).toBe(false);
  });
});
