import { DeckMetaSchema } from '@pnyx/core/schema';
import { describe, expect, it } from 'vitest';
import { PRESENT_LAYOUTS, withLayout } from '../../src/present/layouts';

describe('present layouts', () => {
  it('are the arrangements a deck may name in its presenter block', () => {
    const options = DeckMetaSchema.shape.presenter.unwrap().shape.layout.unwrap().options;
    expect([...PRESENT_LAYOUTS]).toEqual(options);
  });
  it('go into the speaker address before the fragment that carries the token', () => {
    expect(withLayout('http://x/notes.html#tok', 'notes')).toBe(
      'http://x/notes.html?layout=notes#tok',
    );
    expect(withLayout('http://x/notes.html?a=1', 'next')).toBe(
      'http://x/notes.html?a=1&layout=next',
    );
    expect(withLayout('http://x/notes.html#tok', undefined)).toBe('http://x/notes.html#tok');
  });
});
