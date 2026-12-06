import { describe, expect, it } from 'vitest';
import { validateService } from '../../src/services/validate';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';

describe('validateService', () => {
  it('summarises a valid deck', async () => {
    const { deps } = makeDeps();
    const r = await validateService(deps, { deck: 'deck.md', strict: false });
    expect(r.ok && r.value.slides.map((s) => s.id)).toEqual(['opening', 'point']);
  });

  it('reports an unknown field with its slide and a code', async () => {
    const bad = VALID_DECK.replace('text: One point only.', 'text: One point only.\nbogus: 1');
    const { deps } = makeDeps({ 'deck.md': bad });
    const r = await validateService(deps, { deck: 'deck.md', strict: false });
    expect(!r.ok && r.error[0]?.code).toBe('E_SCHEMA_UNKNOWN_FIELD');
    expect(!r.ok && r.error[0]?.slide).toBe(2);
  });

  it('refuses a missing image', async () => {
    const withImage = `${VALID_DECK}\n---\n\n::: image\nid: pic\ntitle: Pic\nimages:\n  - src: images/a.png\n    alt: A picture of nothing\n:::\n`;
    const { deps } = makeDeps({ 'deck.md': withImage });
    const r = await validateService(deps, { deck: 'deck.md', strict: false });
    expect(!r.ok && r.error.map((p) => p.code)).toContain('E_RENDER_IMAGE_MISSING');
  });

  it('treats warnings as errors with strict', async () => {
    const noNotes = VALID_DECK.replace('Notes:\nPause here.\n', '');
    const { deps } = makeDeps({ 'deck.md': noNotes });
    expect((await validateService(deps, { deck: 'deck.md', strict: false })).ok).toBe(true);
    expect((await validateService(deps, { deck: 'deck.md', strict: true })).ok).toBe(false);
  });

  it('fails for a path outside the project', async () => {
    const { deps } = makeDeps();
    const r = await validateService(deps, { deck: '../deck.md', strict: false });
    expect(!r.ok && r.error[0]?.code).toBe('E_FS_OUTSIDE_ROOT');
  });
});
