import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect, firefox, test, webkit } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';
import { dismissHint } from './helpers/speaker';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';

// Below 1000 CSS px the speaker page uses a fixed arrangement: the current slide across the top and
// the notes, the next slide and the slide list below. Its panels must not draw over each other, and
// the page never scrolls sideways.
const SIZES = [
  { width: 800, height: 600 },
  { width: 768, height: 1024 },
  { width: 910, height: 700 },
];
const BLOCKS = ['.pnx-ui-panel.cur', '.pnx-ui-panel.notes', '.pnx-ui-panel.next', '.pnx-ui-panel.slides'];

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const overlap = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

async function expectStacked(notes: Page): Promise<void> {
  await expect(notes.locator('.pnx-ui-app')).toHaveAttribute('data-fit', 'narrow');
  const boxes: Record<string, Box> = {};
  for (const sel of BLOCKS) boxes[sel] = (await notes.locator(sel).first().boundingBox())!;
  for (let i = 0; i < BLOCKS.length; i += 1)
    for (let j = i + 1; j < BLOCKS.length; j += 1)
      expect(overlap(boxes[BLOCKS[i]!]!, boxes[BLOCKS[j]!]!), `${BLOCKS[i]} vs ${BLOCKS[j]}`).toBe(0);
  const sideways = await notes.evaluate(() => {
    const d = document.documentElement;
    return d.scrollWidth - d.clientWidth;
  });
  expect(sideways).toBeLessThanOrEqual(0);
}

async function run(browser: Browser): Promise<void> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-narrow-')));
  for (const size of SIZES) {
    const ctx = await browser.newContext({ viewport: size });
    const notes = await ctx.newPage();
    await notes.goto(urls.notes);
    await dismissHint(notes);
    await settle(notes);
    await expectStacked(notes);
    await ctx.close();
  }
}

test('narrow speaker page stacks its blocks without overlap', async ({ browser }) => {
  await run(browser);
});

for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  test(`narrow speaker page stacks in ${name}`, async () => {
    test.skip(!process.env.PNYX_MATRIX, 'set PNYX_MATRIX=1 to run the engine matrix');
    const browser = await engine.launch();
    try {
      await run(browser);
    } finally {
      await browser.close();
    }
  });
}

test('a phone shows one panel at a time with the bottom bar, and its buttons move the slide', async ({
  browser,
}) => {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-phone-')));
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const notes = await ctx.newPage();
  await notes.goto(urls.notes);
  await settle(notes);
  await expect(notes.locator('.pnx-ui-app')).toHaveAttribute('data-fit', 'phone');
  const nav = notes.locator('.pnx-ui-pnav');
  await expect(nav).toBeVisible();
  await expect(notes.locator('.pnx-ui-panel.cur')).toBeVisible();
  await expect(notes.locator('.pnx-ui-panel.notes')).toBeHidden();
  await nav.locator('button[data-t="notes"]').click();
  await expect(notes.locator('.pnx-ui-panel.notes')).toBeVisible();
  await expect(notes.locator('.pnx-ui-panel.cur')).toBeHidden();
  await nav.locator('.go:not(.ghost)').click();
  await expect(notes.locator('.pnx-ui-counter')).toHaveText(/^2\s*\/\s*7$/);
  const bar = (await nav.boundingBox())!;
  expect(bar.y + bar.height).toBeLessThanOrEqual(844);
  const work = (await notes.locator('.pnx-ui-panel.notes').boundingBox())!;
  expect(work.y + work.height).toBeLessThanOrEqual(bar.y + 1);
  await ctx.close();
});
