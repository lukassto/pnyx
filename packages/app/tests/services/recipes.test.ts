import { describe, expect, it } from 'vitest';
import { parseDeck } from '@pnyx/core';
import { checkSceneSlide } from '@pnyx/render';
import { listRecipes, recipeOf, sceneCheckService } from '../../src/services/recipes';
import { makeDeps } from '../../src/testing/deps';

const deckOf = (blocks: readonly string[]): string =>
  `---\ntitle: Recipes\nschemaVersion: 1\n---\n\n${blocks.join('\n---\n\n')}`;

describe('recipes', () => {
  it('has the nine named recipes, each a valid strict slide', () => {
    expect(listRecipes().map((r) => r.name)).toEqual([
      'cycle',
      'branch',
      'layers',
      'pipeline',
      'compare',
      'checklist',
      'terminal',
      'counters',
      'glow',
    ]);
    for (const recipe of listRecipes()) {
      const parsed = parseDeck(deckOf([recipe.source]));
      expect(parsed.ok, recipe.name).toBe(true);
      if (!parsed.ok) continue;
      expect(parsed.value.deck.meta.trust, recipe.name).toBeUndefined();
      expect(parsed.value.deck.slides[0]?.type).toBe(recipe.type);
    }
  });
  it('lays every scene out without a geometry warning', () => {
    for (const recipe of listRecipes().filter((r) => r.type === 'scene')) {
      const parsed = parseDeck(deckOf([recipe.source]));
      const slide = parsed.ok ? parsed.value.deck.slides[0] : undefined;
      expect(slide?.type === 'scene' && checkSceneSlide(slide), recipe.name).toEqual([]);
    }
  });
  it('lets all recipes live in one deck, ids apart', () => {
    expect(parseDeck(deckOf(listRecipes().map((r) => r.source))).ok).toBe(true);
  });
  it('names the known recipes for an unknown one', () => {
    const r = recipeOf('../etc');
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_RECIPE_NOT_FOUND');
    expect(!r.ok && r.error[0]?.fix).toContain('cycle');
  });
});

describe('scene check', () => {
  const overlap = deckOf([
    '::: scene\nid: crowd\nnodes:\n  - { id: a, label: A, at: [300, 300] }\n  - { id: b, label: B, at: [310, 310] }\n:::\n',
    '::: statement\nid: plain\ntext: Not a scene.\n:::\n',
  ]);
  it('reports geometry warnings per scene slide with its number', async () => {
    const { deps } = makeDeps({ 'deck.md': overlap });
    const r = await sceneCheckService(deps, { deck: 'deck.md' });
    expect(r.ok && r.value.map((s) => [s.id, s.slide, s.findings.map((f) => f.code)])).toEqual([
      ['crowd', 1, ['E_LINT_SCENE_NODE_OVERLAP']],
    ]);
  });
  it('checks one slide by id and refuses an unknown id', async () => {
    const { deps } = makeDeps({ 'deck.md': overlap });
    const one = await sceneCheckService(deps, { deck: 'deck.md', slide: 'plain' });
    expect(one.ok && one.value).toEqual([]);
    const missing = await sceneCheckService(deps, { deck: 'deck.md', slide: 'nope' });
    expect(!missing.ok && missing.error[0]?.code).toBe('E_CLI_SLIDE_NOT_FOUND');
  });
});
