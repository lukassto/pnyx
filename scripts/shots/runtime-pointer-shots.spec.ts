// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Page, test } from '@playwright/test';
import { type Scheme, writeFixture } from '../../e2e/helpers/runtime-fixture';

const OUT = process.env.PNYX_SHOTS ?? join(tmpdir(), 'pnyx-shots');

// Screenshots of the mirrored pointer, marks in progress and the settings popover. Set PNYX_SHOTS to run it.
const at = async (page: Page, fx: number, fy: number): Promise<{ x: number; y: number }> => {
  const box = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
};

for (const scheme of ['light', 'dark'] as Scheme[]) {
  test(`pointer, drag and settings ${scheme}`, async ({ browser }) => {
    test.skip(!process.env.PNYX_SHOTS, 'set PNYX_SHOTS to take screenshots');
    const urls = writeFixture(mkdtempSync(join(tmpdir(), `pnx-ptr-${scheme}-`)), { scheme });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 } });
    const deck = await ctx.newPage();
    const notes = await ctx.newPage();
    await deck.goto(urls.deck);
    await notes.goto(urls.notes);
    await notes.getByRole('button', { name: 'Got it' }).click();
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    const p = await at(notes, 0.45, 0.4);
    await notes.mouse.move(p.x - 50, p.y - 30);
    await notes.mouse.move(p.x, p.y, { steps: 8 });
    await notes.waitForTimeout(300);
    await notes.screenshot({ path: join(OUT, `presenter-pointer-${scheme}.png`) });
    await deck.screenshot({ path: join(OUT, `deck-pointer-${scheme}.png`) });
    await notes.keyboard.press('m');
    const a = await at(notes, 0.2, 0.35);
    const b = await at(notes, 0.6, 0.75);
    await notes.mouse.move(a.x, a.y);
    await notes.mouse.down();
    await notes.mouse.move(b.x, b.y, { steps: 8 });
    await notes.waitForTimeout(200);
    await notes.screenshot({ path: join(OUT, `presenter-drag-${scheme}.png`) });
    await deck.screenshot({ path: join(OUT, `deck-drag-${scheme}.png`) });
    await notes.mouse.up();
    await notes.keyboard.press('Escape');
    await notes.getByRole('button', { name: 'Settings' }).click();
    await notes.locator('.pnx-settings').waitFor();
    await notes.waitForTimeout(300);
    await notes.screenshot({ path: join(OUT, `settings-${scheme}.png`) });
    await notes.getByRole('button', { name: 'Projector' }).click();
    await notes.locator('.pnx-swatch[data-v="blue"]').click();
    await notes
      .locator('.pnx-srow', { hasText: 'Style' })
      .getByRole('button', { name: 'Ring' })
      .click();
    const q = await at(notes, 0.7, 0.5);
    await notes.keyboard.press('Escape');
    await notes.mouse.move(q.x - 40, q.y);
    await notes.mouse.move(q.x, q.y, { steps: 6 });
    await notes.waitForTimeout(300);
    await deck.screenshot({ path: join(OUT, `deck-projector-blue-ring-${scheme}.png`) });
    const phone = await ctx.newPage();
    await phone.setViewportSize({ width: 390, height: 800 });
    await phone.goto(urls.notes);
    await phone.getByRole('button', { name: 'Settings' }).click();
    await phone.locator('.pnx-settings').waitFor();
    await phone.waitForTimeout(300);
    await phone.screenshot({ path: join(OUT, `settings-mobile-${scheme}.png`) });
  });
}
