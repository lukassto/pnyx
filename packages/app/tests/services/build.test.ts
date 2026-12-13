import { readFileSync } from 'node:fs';
import { ok } from '@pnyx/core';
import { finding, report } from '../../src/testing/lint-report';
import { describe, expect, it } from 'vitest';
import { buildService } from '../../src/services/build';
import type { BuildInput } from '../../src/services/build';
import { makeDeps, noLint, VALID_DECK } from '../../src/testing/deps';
import { textOf } from '../../src/testing/memory-fs';

const input: BuildInput = {
  deck: 'deck.md',
  output: 'dist',
  singleFile: false,
  lint: true,
};
const PNG = new Uint8Array(readFileSync(new URL('../fixtures/pixel.png', import.meta.url)));

describe('buildService', () => {
  it('writes the pages and assets and skips the gate with a warning when lint is missing', async () => {
    const { deps, fs } = makeDeps();
    const r = await buildService(deps, input);
    expect(r.ok && r.value.lint).toBe('unavailable');
    expect(
      r.ok && r.value.warnings.some((w) => w.code === 'E_CLI_DEP_LINT' && w.severity === 'warning'),
    ).toBe(true);
    expect(textOf(fs, 'dist/index.html')).toContain('pnx-data');
    expect(fs.files.has('dist/notes.html')).toBe(true);
    expect(fs.files.has('dist/assets/deck.js')).toBe(true);
  });

  it('single-file mode writes two pages and no script file', async () => {
    const { deps, fs } = makeDeps();
    const r = await buildService(deps, { ...input, singleFile: true });
    expect(r.ok).toBe(true);
    expect(fs.files.has('dist/assets/deck.js')).toBe(false);
  });

  it('stops when the lint gate finds errors and lint: false passes', async () => {
    const lint = {
      run: () => Promise.resolve(ok(report(finding('error')))),
    };
    const { deps } = makeDeps(undefined, { lint });
    const stopped = await buildService(deps, input);
    expect(!stopped.ok && stopped.error.map((p) => p.code)).toEqual([
      'E_LINT_OVERFLOW',
      'E_CLI_LINT_FAILED',
    ]);
    expect((await buildService(deps, { ...input, lint: false })).ok).toBe(true);
  });

  it('removes the output folder when the lint gate fails, so no half-built dist stays', async () => {
    const lint = { run: () => Promise.resolve(ok(report(finding('error')))) };
    const { deps, fs } = makeDeps(undefined, { lint });
    const stopped = await buildService(deps, input);
    expect(stopped.ok).toBe(false);
    expect([...fs.files.keys()].filter((f) => f.startsWith('dist/'))).toEqual([]);
  });

  it('treats placeholder text as an error unless the gate is skipped', async () => {
    const deck = VALID_DECK.replace('One point only.', 'Lorem ipsum dolor sit amet');
    const { deps, fs } = makeDeps({ 'deck.md': deck }, { lint: noLint });
    const stopped = await buildService(deps, input);
    expect(!stopped.ok && stopped.error.map((p) => [p.code, p.severity])).toEqual([
      ['E_LINT_PLACEHOLDER_TEXT', 'error'],
      ['E_CLI_LINT_FAILED', 'error'],
    ]);
    expect(fs.files.has('dist/index.html')).toBe(false);
    expect((await buildService(deps, { ...input, lint: false })).ok).toBe(true);
  });

  it('refuses a missing asset and copies a present one next to the page', async () => {
    const deck = `${VALID_DECK}\n---\n\n::: image\nid: pic\ntitle: Pic\nimages:\n  - src: images/a.png\n    alt: A picture of nothing\n:::\n`;
    const missing = makeDeps({ 'deck.md': deck }, { lint: noLint });
    const r = await buildService(missing.deps, input);
    expect(!r.ok && r.error[0]?.code).toBe('E_RENDER_IMAGE_MISSING');
    expect(missing.fs.files.has('dist/index.html')).toBe(false);
    const present = makeDeps({ 'deck.md': deck, 'images/a.png': PNG });
    expect((await buildService(present.deps, input)).ok).toBe(true);
    expect(present.fs.files.has('dist/images/a.png')).toBe(true);
  });

  it('confines the output folder', async () => {
    const { deps } = makeDeps();
    const r = await buildService(deps, { ...input, output: '../elsewhere' });
    expect(!r.ok && r.error[0]?.code).toBe('E_FS_OUTSIDE_ROOT');
  });

  it('loads a theme file from the deck folder', async () => {
    const { deps } = makeDeps({
      'deck.md': VALID_DECK.replace('lang: en', 'lang: en\ntheme: brand.pnyx'),
    });
    const r = await buildService(deps, input);
    expect(!r.ok && r.error[0]?.code).toBe('E_FS_NOT_FOUND');
  });
});

describe('buildService with diagrams', () => {
  const DECK = `---
schemaVersion: 1
title: D
lang: en
---

::: diagram
id: flow
title: Flow
source: |
  sequenceDiagram
    A->>B: hi
:::

Notes:
Left to right.
`;
  const svg = '<svg viewBox="0 0 100 50"><text x="1" y="9" fill="rgb(1, 2, 3)">Drawn</text></svg>';

  it('draws the diagrams first and embeds the picture', async () => {
    const asked: string[] = [];
    const diagrams = {
      draw: (requests: readonly { slide: string }[]) => {
        asked.push(...requests.map((r) => r.slide));
        return Promise.resolve(ok(new Map([['flow', svg]])));
      },
    };
    const { deps, fs } = makeDeps({ 'deck.md': DECK }, { diagrams });
    const r = await buildService(deps, { ...input, lint: false });
    expect(r.ok).toBe(true);
    expect(asked).toEqual(['flow']);
    expect(textOf(fs, 'dist/index.html')).toContain('Drawn');
  });

  it('keeps a placeholder and a warning when no renderer is configured', async () => {
    const { deps, fs } = makeDeps({ 'deck.md': DECK });
    const r = await buildService(deps, { ...input, lint: false });
    expect(r.ok && r.value.warnings.map((w) => w.code)).toContain('E_RENDER_DIAGRAM_NO_RENDERER');
    expect(textOf(fs, 'dist/index.html')).toContain('pnx-diagram-missing');
  });
});
