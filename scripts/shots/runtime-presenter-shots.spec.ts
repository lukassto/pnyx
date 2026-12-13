// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Page, test } from '@playwright/test';
import { type Scheme, writeFixture } from '../../e2e/helpers/runtime-fixture';

const OUT = process.env.PNYX_SHOTS ?? join(tmpdir(), 'pnyx-shots');

// Screenshots of the speaker page for visual review. Set PNYX_SHOTS to an output folder to run it.
const stagePoint = async (
  page: Page,
  fx: number,
  fy: number,
): Promise<{ x: number; y: number }> => {
  const box = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
};

for (const scheme of ['light', 'dark'] as Scheme[]) {
  test(`speaker page ${scheme}`, async ({ browser }) => {
    test.skip(!process.env.PNYX_SHOTS, 'set PNYX_SHOTS to take screenshots');
    const urls = writeFixture(mkdtempSync(join(tmpdir(), `pnx-p4-${scheme}-`)), { scheme });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 } });
    const deck = await ctx.newPage();
    const notes = await ctx.newPage();
    await deck.goto(urls.deck);
    await notes.goto(urls.notes);
    await notes.screenshot({ path: join(OUT, `speaker-${scheme}-ready.png`) });
    await notes.getByRole('button', { name: 'Got it' }).click();
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await notes.waitForTimeout(1200);
    await notes.screenshot({ path: join(OUT, `speaker-${scheme}-running.png`) });
    if (scheme === 'dark') {
      // Blackout trust: chip, pressed toggle, dimmed preview.
      await notes.keyboard.press('b');
      await notes.waitForTimeout(300);
      await notes.screenshot({ path: join(OUT, 'speaker-blackout.png') });
      await deck.screenshot({ path: join(OUT, 'deck-blackout-clean.png') });
      await notes.keyboard.press('b');
      // Overview.
      await notes.keyboard.press('g');
      await notes.waitForTimeout(300);
      await notes.screenshot({ path: join(OUT, 'speaker-overview.png') });
      await notes.keyboard.press('Escape');
      // Digit badge.
      await notes.keyboard.press('5');
      await notes.screenshot({ path: join(OUT, 'speaker-digit-badge.png') });
      await deck.keyboard.press('4');
      await deck.screenshot({ path: join(OUT, 'deck-digit-badge.png') });
      await deck.keyboard.press('Escape');
      await notes.keyboard.press('Escape');
      // Marks.
      await notes.keyboard.press('m');
      const p = await stagePoint(notes, 0.3, 0.4);
      await notes.mouse.move(p.x, p.y, { steps: 3 });
      await notes.screenshot({ path: join(OUT, 'speaker-marks-badge.png') });
      await notes.keyboard.press('Escape');
      await notes.getByRole('tab', { name: 'Slides' }).click();
      await notes.screenshot({ path: join(OUT, 'speaker-slides-tab.png') });
      // Split.
      // The views sit in the layout menu of the bar.
      await notes.getByRole('button', { name: 'Layout', exact: true }).click();
      await notes.getByRole('button', { name: 'Split' }).click();
      await notes.waitForTimeout(300);
      await notes.screenshot({ path: join(OUT, 'speaker-split.png') });
    }
    await ctx.close();
  });
}

test('speaker page mobile', async ({ browser }) => {
  test.skip(!process.env.PNYX_SHOTS, 'set PNYX_SHOTS to take screenshots');
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-p4-m-')));
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const notes = await ctx.newPage();
  await notes.goto(urls.notes);
  await notes.getByRole('button', { name: 'Got it' }).click();
  await notes.keyboard.press('ArrowRight');
  await notes.waitForTimeout(500);
  await notes.screenshot({ path: join(OUT, 'speaker-mobile.png') });
  await ctx.close();
});
