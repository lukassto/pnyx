import { describe, expect, it } from 'vitest';
import { applyBatchService, applyOperationsService } from '../../src/services/apply';
import { renderImagesService } from '../../src/services/render-images';
import { validateService } from '../../src/services/validate';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import { fakeBrowser } from '../../src/testing/fake-browser';
import { textOf } from '../../src/testing/memory-fs';

const setNotes = { op: 'setNotes', target: 'opening', notes: 'Changed.' };
const apply = { deck: 'deck.md', dryRun: false, confirmTrust: false };

describe('applyOperationsService', () => {
  it('writes the deck and returns it with the diff', async () => {
    const { deps, fs } = makeDeps();
    const r = await applyOperationsService(deps, { ...apply, operations: [setNotes] });
    expect(r.ok && r.value.applied).toBe(true);
    expect(r.ok && r.value.deck.slides[0]?.notes).toContain('Changed.');
    expect(textOf(fs, 'deck.md')).toContain('Changed.');
  });

  it('leaves the file alone on a dry run', async () => {
    const { deps, fs } = makeDeps();
    const r = await applyOperationsService(deps, {
      ...apply,
      dryRun: true,
      operations: [setNotes],
    });
    expect(r.ok && r.value.applied).toBe(false);
    expect(textOf(fs, 'deck.md')).toBe(VALID_DECK);
  });

  it('returns the load error of a missing deck and the batch error of a bad operation', async () => {
    const none = await applyOperationsService(makeDeps({}).deps, { ...apply, operations: [] });
    expect(!none.ok && none.error[0]?.code).toBe('E_FS_NOT_FOUND');
    const bad = await applyOperationsService(makeDeps().deps, {
      ...apply,
      operations: [{ op: 'x' }],
    });
    expect(bad.ok).toBe(false);
  });

  it('is the same step the batch file service takes', async () => {
    const a = makeDeps();
    const b = makeDeps();
    await applyOperationsService(a.deps, { ...apply, operations: [setNotes] });
    await applyBatchService(b.deps, {
      batch: 'b.json',
      deck: 'deck.md',
      dryRun: false,
      confirmTrust: false,
      text: JSON.stringify({ operations: [setNotes] }),
    });
    expect(textOf(a.fs, 'deck.md')).toBe(textOf(b.fs, 'deck.md'));
  });
});

const IMAGE_DECK = `---
title: Pictures
lang: en
---

::: image
id: first
title: First
images:
  - src: assets/a.png
    alt: A picture
:::

Notes:
One.
`;

describe('validateService', () => {
  it('numbers a missing image with the slide that uses it', async () => {
    const r = await validateService(makeDeps({ 'deck.md': IMAGE_DECK }).deps, {
      deck: undefined,
      strict: false,
    });
    expect(!r.ok && r.error.map((p) => [p.code, p.slide])).toContainEqual([
      'E_RENDER_IMAGE_MISSING',
      1,
    ]);
  });

  it('still reports missing images when another slide has schema errors', async () => {
    const broken = `${IMAGE_DECK}\n---\n\n::: statement\nid: s\ncolour: red\n:::\n`;
    const r = await validateService(makeDeps({ 'deck.md': broken }).deps, {
      deck: undefined,
      strict: false,
    });
    const codes = !r.ok ? r.error.map((p) => p.code) : [];
    expect(codes).toContain('E_RENDER_IMAGE_MISSING');
    expect(codes.length).toBeGreaterThan(1);
  });

  it('passes a valid deck and names the file', async () => {
    const r = await validateService(makeDeps().deps, { deck: undefined, strict: false });
    expect(r.ok && r.value.file).toBe('deck.md');
  });

  it('returns the read error of a missing file', async () => {
    const r = await validateService(makeDeps({}).deps, { deck: undefined, strict: false });
    expect(!r.ok && r.error[0]?.code).toBe('E_FS_NOT_FOUND');
  });
});

describe('renderImagesService', () => {
  const input = { deck: 'deck.md', slide: undefined, contactSheet: true, tempDir: '.tmp' };

  it('returns the pictures in memory and leaves no scratch folder', async () => {
    const { port } = fakeBrowser();
    const { deps, fs } = makeDeps(undefined, { browser: port });
    const r = await renderImagesService(deps, input);
    expect(r.ok && r.value.images.map((i) => [i.id, i.index])).toEqual([
      ['opening', 1],
      ['point', 2],
    ]);
    expect(r.ok && r.value.contactSheet?.length).toBe(3);
    expect([...fs.files.keys()].filter((k) => k.startsWith('.tmp'))).toEqual([]);
  });

  it('removes the scratch folder when the browser is missing', async () => {
    const { deps, fs } = makeDeps();
    const r = await renderImagesService(deps, input);
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_DEP_PLAYWRIGHT');
    expect([...fs.files.keys()].filter((k) => k.startsWith('.tmp'))).toEqual([]);
  });
});
