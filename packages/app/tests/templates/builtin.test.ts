import { findPlaceholder, parseDeck } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { BUILTIN_TEMPLATES, DEFAULT_TEMPLATE } from '../../src/templates/builtin';

const fill = (deck: string): string => deck.replaceAll('{{title}}', 'A real title');

describe('the built-in templates', () => {
  it('offer a tiny valid starter with one title slide and nothing to replace', () => {
    const empty = BUILTIN_TEMPLATES.empty;
    expect(empty?.template.description).toContain('One title slide');
    const parsed = parseDeck(fill(empty?.deck ?? ''));
    expect(parsed.ok && parsed.value.deck.slides.map((s) => s.type)).toEqual(['title']);
  });
  it.each(Object.keys(BUILTIN_TEMPLATES))(
    '%s holds no placeholder text that lint rejects',
    (name) => {
      const deck = fill(BUILTIN_TEMPLATES[name]?.deck ?? '');
      for (const line of deck.split('\n'))
        expect(findPlaceholder(line), `${name}: ${line}`).toBeUndefined();
    },
  );
  it.each(Object.keys(BUILTIN_TEMPLATES))('%s parses without errors', (name) => {
    const parsed = parseDeck(fill(BUILTIN_TEMPLATES[name]?.deck ?? ''));
    expect(parsed.ok, name).toBe(true);
  });
  it('keep blank as the default', () => {
    expect(DEFAULT_TEMPLATE).toBe('blank');
  });
});
