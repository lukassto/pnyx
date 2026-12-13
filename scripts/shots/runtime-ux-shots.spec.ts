// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Page, test } from '@playwright/test';
import { type Scheme, writeFixture } from '../../e2e/helpers/runtime-fixture';

const OUT = process.env.PNYX_SHOTS ?? join(tmpdir(), 'pnyx-shots');

// Screenshots of the presenter UI for visual review. Set PNYX_SHOTS to an output folder to run it.
const stagePoint = async (
  page: Page,
  fx: number,
  fy: number,
): Promise<{ x: number; y: number }> => {
  const box = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
};

for (const scheme of ['light', 'dark'] as Scheme[]) {
  test(`presenter ${scheme}`, async ({ browser }) => {
    test.skip(!process.env.PNYX_SHOTS, 'set PNYX_SHOTS to take screenshots');
    const urls = writeFixture(mkdtempSync(join(tmpdir(), `pnx-ux-${scheme}-`)), { scheme });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 } });
    const deck = await ctx.newPage();
    const notes = await ctx.newPage();
    await deck.goto(urls.deck);
    await notes.goto(urls.notes);
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await notes.screenshot({ path: join(OUT, `presenter-${scheme}-intro.png`) });
    await notes.getByRole('button', { name: 'Got it' }).click();
    await notes.keyboard.press('m');
    const a = await stagePoint(notes, 0.3, 0.35);
    await notes.mouse.move(a.x, a.y, { steps: 4 });
    await notes.screenshot({ path: join(OUT, `marks-${scheme}-hover.png`) });
    await notes.mouse.down();
    await notes.mouse.up();
    const b = await stagePoint(notes, 0.5, 0.55);
    const c = await stagePoint(notes, 0.8, 0.8);
    await notes.mouse.move(b.x, b.y);
    await notes.mouse.down();
    await notes.mouse.move(c.x, c.y, { steps: 6 });
    await notes.screenshot({ path: join(OUT, `marks-${scheme}-drag.png`) });
    await notes.mouse.up();
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('Escape');
    await notes.getByRole('tab', { name: /Marks/ }).click();
    await deck.screenshot({ path: join(OUT, `deck-${scheme}-marks.png`) });
    await notes.screenshot({ path: join(OUT, `marks-${scheme}-tab.png`) });
    await notes.getByRole('button', { name: 'Settings' }).click();
    await notes.waitForTimeout(300);
    await notes.screenshot({ path: join(OUT, `settings-${scheme}.png`) });
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('?');
    await notes.waitForTimeout(200);
    await notes.screenshot({ path: join(OUT, `help-${scheme}.png`) });
    await notes.keyboard.press('Escape');
    await notes.getByRole('button', { name: 'Layout', exact: true }).click();
    await notes.waitForTimeout(300);
    await notes.screenshot({ path: join(OUT, `menu-${scheme}.png`) });
    await notes.keyboard.press('Escape');
    // The views sit in the layout menu of the bar.
    await notes.getByRole('button', { name: 'Layout', exact: true }).click();
    await notes.getByRole('button', { name: 'Split' }).click();
    await notes.screenshot({ path: join(OUT, `split-${scheme}.png`) });
    await ctx.close();
  });
}

test('presenter mobile', async ({ browser }) => {
  test.skip(!process.env.PNYX_SHOTS, 'set PNYX_SHOTS to take screenshots');
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-ux-mobile-')), { scheme: 'light' });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const notes = await ctx.newPage();
  await notes.goto(urls.notes);
  await notes.screenshot({ path: join(OUT, 'presenter-mobile.png') });
  await ctx.close();
});
