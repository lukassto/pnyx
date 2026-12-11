import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect, firefox, test, webkit } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';
import { showView } from './helpers/speaker';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';

// Below 1000 CSS px the speaker page has one column. Its blocks must stack instead of drawing over
// each other, and the page scrolls inside the grid, never sideways.
const SIZES = [
  { width: 800, height: 600 },
  { width: 768, height: 1024 },
  { width: 910, height: 700 },
];
const BLOCKS = ['.pnx-preview-current', '.pnx-preview-next', '.pnx-nav', '.pnx-tools'];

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
  // The grid scrolls, and a click may have scrolled it: compare the blocks in their resting layout.
  await notes.locator('.pnx-grid').evaluate((g) => g.scrollTo(0, 0));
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
    await notes.getByRole('button', { name: 'Got it' }).click();
    for (const view of ['presenter', 'split']) {
      await showView(notes, view === 'split' ? 'Split' : 'Presenter');
      await notes.keyboard.press('Escape');
      for (const tab of ['notes', 'marks']) {
        if (view === 'presenter') await notes.locator(`.pnx-tab[data-tab="${tab}"]`).click();
        await settle(notes);
        await expectStacked(notes);
      }
    }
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
