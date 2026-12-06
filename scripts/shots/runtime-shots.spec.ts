// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { type Scheme, writeFixture } from '../../e2e/helpers/runtime-fixture';

const OUT = process.env.PNYX_SHOTS ?? join(tmpdir(), 'pnyx-shots');

// Writes screenshots for visual review. Set PNYX_SHOTS to an output folder to run it.
for (const scheme of ['dark', 'light'] as Scheme[]) {
  test(`screenshots ${scheme}`, async ({ browser }) => {
    test.skip(!process.env.PNYX_SHOTS, 'set PNYX_SHOTS to take screenshots');
    const dir = mkdtempSync(join(tmpdir(), `pnx-${scheme}-`));
    const urls = writeFixture(dir, { scheme });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 } });
    const deck = await ctx.newPage();
    const notes = await ctx.newPage();
    await deck.goto(urls.deck);
    await notes.goto(urls.notes);
    await deck.keyboard.press('ArrowRight');
    await deck.keyboard.press('ArrowRight');
    await expect(notes.locator('.pnx-caption-text')).toContainText('Now 2 /');
    await notes.keyboard.press('d');
    const box = (await notes.locator('.pnx-preview-current').boundingBox())!;
    await notes.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.6);
    await notes.mouse.down();
    await notes.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.7, { steps: 8 });
    await notes.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.55, { steps: 8 });
    await notes.mouse.up();
    await notes.keyboard.press('d');
    await notes.keyboard.press('l');
    await notes.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.3);
    await expect(deck.locator('.pnx-stroke')).toHaveCount(1);
    await deck.waitForTimeout(500);
    await deck.screenshot({ path: join(OUT, `deck-${scheme}.png`) });
    await notes.screenshot({ path: join(OUT, `notes-${scheme}.png`) });
    await deck.keyboard.press('g');
    await deck.waitForTimeout(300);
    await deck.screenshot({ path: join(OUT, `overview-${scheme}.png`) });
    await deck.keyboard.press('Escape');
    await deck.keyboard.press('?');
    await deck.screenshot({ path: join(OUT, `help-${scheme}.png`) });
    await ctx.close();
  });
}
