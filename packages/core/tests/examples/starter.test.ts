import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SLIDE_TYPES } from '../../src/schema/slide';
import { parseDeck } from '../../src/parse/parse-deck';
import { serializeDeck } from '../../src/parse/serialize';
import { isLocalRef } from '../../src/text/url';
import { existsSync } from 'node:fs';

const dir = new URL('../../../../examples/starter/', import.meta.url);
const source = readFileSync(new URL('deck.md', dir), 'utf8');

describe('examples/starter/deck.md', () => {
  const result = parseDeck(source);

  it('is valid without errors or warnings', () => {
    expect(result.ok ? [] : result.error).toEqual([]);
    expect(result.ok && result.value.warnings).toEqual([]);
  });

  it('uses every slide type', () => {
    const types = result.ok ? new Set(result.value.deck.slides.map((s) => s.type)) : new Set();
    // A diagram needs Playwright and Mermaid to build, so the starter leaves it to examples/visuals.
    expect([...types].sort()).toEqual(SLIDE_TYPES.filter((t) => t !== 'diagram').sort());
  });

  it('is already in canonical form', () => {
    expect(result.ok && serializeDeck(result.value.deck)).toBe(source);
  });

  it('references images that exist inside the folder', () => {
    const images = result.ok
      ? result.value.deck.slides.flatMap((s) => (s.type === 'image' ? s.images : []))
      : [];
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) {
      expect(isLocalRef(image.src)).toBe(true);
      expect(existsSync(new URL(image.src, dir))).toBe(true);
    }
  });

  it('stays within the time plan', () => {
    expect(result.ok && result.value.deck.meta.duration).toBe(10);
  });
});
