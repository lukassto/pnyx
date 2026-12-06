import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Page, expect, test } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';

// The presenter expects the current slide to be the dominant preview, whatever the screen and deck.
const viewports = [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
];
const aspects = [
  { name: '16:9', w: 16, h: 9 },
  { name: '16:10', w: 16, h: 10 },
  { name: '4:3', w: 4, h: 3 },
];
const views = ['presenter', 'split'] as const;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const box = async (page: Page, selector: string): Promise<Box> => {
  const b = await page.locator(selector).boundingBox();
  if (!b) throw new Error(`${selector} has no box`);
  return b;
};

const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;

for (const aspect of aspects) {
  for (const view of views) {
    test(`the current preview is not smaller than the next one: ${view}, ${aspect.name}`, async ({ browser }) => {
      const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-sizes-')), { aspect });
      for (const size of viewports) {
        // A fresh context shows the first-run banner, which takes height from the previews.
        const context = await browser.newContext({ viewport: size });
        const notes = await context.newPage();
        await notes.goto(`${urls.notes}?mode=${view}`);
        for (const banner of ['with banner', 'without banner']) {
          if (banner === 'without banner') await notes.getByRole('button', { name: 'Got it' }).click();
          await settle(notes);
          const at = `${view} ${aspect.name} at ${size.width}x${size.height} ${banner}`;
          const current = await box(notes, '.pnx-preview-current');
          const next = await box(notes, '.pnx-preview-next');
          expect.soft(current.width, `${at}: width ${current.width} vs ${next.width}`).toBeGreaterThanOrEqual(next.width - 0.5);
          expect.soft(current.height, `${at}: height ${current.height} vs ${next.height}`).toBeGreaterThanOrEqual(next.height - 0.5);
          expect.soft(overlaps(current, next), `${at}: previews overlap`).toBe(false);
          const noOverflow = await notes.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight,
          );
          expect.soft(noOverflow, `${at}: the page scrolls`).toBe(true);
          const inside = (b: Box): boolean => b.x >= 0 && b.y >= 0 && b.x + b.width <= size.width + 0.5 && b.y + b.height <= size.height + 0.5;
          expect.soft(inside(current) && inside(next), `${at}: a preview leaves the window`).toBe(true);
        }
        await context.close();
      }
    });
  }
}
