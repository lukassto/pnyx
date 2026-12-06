import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { describe, expect, it } from 'vitest';
import { createNodeFs } from '../../src/node/fs-node';
import { exportBundleService } from '../../src/services/export-bundle';
import { makeDeps } from '../../src/testing/deps';
import { unzip } from '../helpers/unzip';

const haveChromium = (() => {
  try {
    return existsSync(chromium.executablePath());
  } catch {
    return false;
  }
})();

const DECK = `---
title: Bundle check
lang: en
---

::: title
id: opening
title: Bundle check
:::

Notes:
Open from a folder.

---

::: image
id: pic
title: A picture
images:
  - src: images/a.png
    alt: A picture of one pixel
:::
`;

describe.skipIf(!haveChromium)('export bundle', () => {
  it('opens from file:// after unzipping, with its notes page and images', async () => {
    const project = mkdtempSync(path.join(tmpdir(), 'pnyx-bundle-'));
    mkdirSync(path.join(project, 'images'));
    writeFileSync(path.join(project, 'deck.md'), DECK);
    writeFileSync(
      path.join(project, 'images/a.png'),
      readFileSync(new URL('../fixtures/pixel.png', import.meta.url)),
    );
    const { deps } = makeDeps(undefined, { fs: createNodeFs(project) });
    const made = await exportBundleService(deps, {
      deck: 'deck.md',
      output: 'dist',
      file: 'share.zip',
    });
    expect(made.ok && made.value.files.map((f) => f.path)).toEqual(
      expect.arrayContaining(['index.html', 'notes.html', 'images/a.png']),
    );

    const target = mkdtempSync(path.join(tmpdir(), 'pnyx-unzipped-'));
    for (const entry of unzip(new Uint8Array(readFileSync(path.join(project, 'share.zip'))))) {
      const file = path.join(target, ...entry.path.split('/'));
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, entry.data);
    }

    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const problems: string[] = [];
      page.on('pageerror', (e) => problems.push(`error ${e.message}`));
      page.on('requestfailed', (r) => problems.push(`failed ${r.url()}`));
      page.on('console', (m) => m.type() === 'error' && problems.push(`console ${m.text()}`));
      await page.goto(pathToFileURL(path.join(target, 'index.html')).href, { waitUntil: 'load' });
      expect(await page.title()).toContain('Bundle check');
      expect(await page.locator('.pnx-slide').count()).toBe(2);
      const decoded = await page.evaluate<boolean[]>(
        '[...document.images].map((i) => i.complete && i.naturalWidth > 0)',
      );
      expect(decoded.length).toBeGreaterThan(0);
      expect(decoded.every(Boolean)).toBe(true);
      await page.goto(pathToFileURL(path.join(target, 'notes.html')).href, { waitUntil: 'load' });
      expect(await page.content()).toContain('Open from a folder.');
      expect(problems).toEqual([]);
    } finally {
      await browser.close();
    }
  });
});
