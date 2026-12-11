import { describe, expect, it } from 'vitest';
import { parseDeck } from '../../src/index';
import { DeckMetaSchema } from '../../src/schema/meta';

const meta = (aspect: unknown) => DeckMetaSchema.safeParse({ title: 'T', aspect });

describe('deck aspect', () => {
  it.each(['16:9', '16:10', '4:3', 'fill'])('accepts %s', (aspect) => {
    expect(meta(aspect).success).toBe(true);
  });

  it('is optional, so the theme decides when the deck says nothing', () => {
    const parsed = DeckMetaSchema.parse({ title: 'T' });
    expect(parsed.aspect).toBeUndefined();
  });

  it.each(['21:9', 'FILL', 'fill;}body{display:none', '"><script>alert(1)</script>', 1.6, null])(
    'refuses %s, so nothing but a known keyword reaches the page attribute',
    (aspect) => {
      expect(meta(aspect).success).toBe(false);
    },
  );

  it('reads the field from the frontmatter of deck.md', () => {
    const parsed = parseDeck(
      '---\nschemaVersion: 1\ntitle: Wide\naspect: fill\n---\n\n::: statement\nid: one\ntext: A short statement\n:::\n',
    );
    expect(parsed.ok && parsed.value.deck.meta.aspect).toBe('fill');
  });
});
