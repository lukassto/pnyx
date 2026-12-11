import { describe, expect, it } from 'vitest';
import { runCli } from '../helpers/host';

const SCENE = `---
title: Scenes
schemaVersion: 1
---

::: scene
id: crowd
nodes:
  - { id: a, label: A, at: [300, 300] }
  - { id: b, label: B, at: [310, 310] }
:::
`;

describe('recipes and scene check', () => {
  it('lists the recipes and prints one ready to paste', async () => {
    const list = await runCli(['recipes']);
    expect(list.code).toBe(0);
    expect(list.out).toMatch(/^cycle\s+A cycle/m);
    const one = await runCli(['recipes', 'branch']);
    expect(one.out.startsWith('::: scene\nid: branch\n')).toBe(true);
    expect(one.out.trimEnd().endsWith(':::')).toBe(true);
    const bad = await runCli(['recipes', 'nope']);
    expect(bad.err).toContain('E_CLI_RECIPE_NOT_FOUND');
  });
  it('checks the scenes of a deck and exits 0 with warnings', async () => {
    const ran = await runCli(['scene', 'check', '--json'], { files: { 'deck.md': SCENE } });
    expect(ran.code).toBe(0);
    const out = JSON.parse(ran.out) as {
      data: { scenes: { id: string }[] };
      warnings: { code: string }[];
    };
    expect(out.data.scenes.map((s) => s.id)).toEqual(['crowd']);
    expect(out.warnings.map((w) => w.code)).toContain('E_LINT_SCENE_NODE_OVERLAP');
  });
});
