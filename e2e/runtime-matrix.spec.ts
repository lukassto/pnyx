import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect, firefox, test, webkit } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';

// Verifies the sync transports on file:// in every installed engine. Not part of the default run
// because the other engines need `playwright install firefox webkit`. Set PNYX_MATRIX=1.
const engines = { chromium, firefox, webkit };

for (const [name, engine] of Object.entries(engines)) {
  test(`file:// sync works in ${name}`, async () => {
    test.skip(!process.env.PNYX_MATRIX, 'set PNYX_MATRIX=1 to run the engine matrix');
    const browser = await engine.launch();
    const ctx = await browser.newContext();
    const urls = writeFixture(mkdtempSync(join(tmpdir(), `pnx-${name}-`)));
    const deck = await ctx.newPage();
    const notes = await ctx.newPage();
    await deck.goto(urls.deck);
    await notes.goto(urls.notes);
    await deck.keyboard.press('ArrowRight');
    await expect(notes.locator('.pnx-caption-text')).toContainText('Now 2 /');
    await expect(notes.locator('.pnx-status')).toHaveAttribute('data-status', 'synced');
    await browser.close();
  });
}
