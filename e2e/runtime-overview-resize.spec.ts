import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';

const DECKS = [
  { name: '16:9', w: 1920, h: 1080 },
  { name: '4:3', w: 1440, h: 1080 },
];

// The grid is sized from the viewport, so a resize while it is open must lay it out again.
for (const d of DECKS) {
  test(`overview grid fits after a resize, ${d.name} deck`, async ({ page }) => {
    const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-ovr-')), {
      aspect: { w: d.w, h: d.h },
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(urls.deck);
    await page.keyboard.press('g');
    const stages = page.locator('.pnx-overview:not([hidden]) .pnx-thumb-stage');
    await expect(stages.first()).toBeVisible();

    await page.setViewportSize({ width: 800, height: 600 });
    // The layout follows the resize asynchronously, so poll the measurement instead of reading it once.
    const measure = () =>
      page.evaluate(() => {
      const grid = document.querySelector<HTMLElement>('.pnx-overview')!;
      const g = grid.getBoundingClientRect();
      return {
        scrollW: grid.scrollWidth - grid.clientWidth,
        right: g.right,
        bottom: g.bottom,
        ratios: Array.from(grid.querySelectorAll('.pnx-thumb-stage')).map((e) => {
          const r = e.getBoundingClientRect();
          return r.width / r.height;
        }),
      };
    });
    await expect.poll(async () => (await measure()).scrollW).toBeLessThanOrEqual(0);
    const state = await measure();
    expect(state.scrollW).toBeLessThanOrEqual(0);
    expect(state.right).toBeLessThanOrEqual(800);
    expect(state.bottom).toBeLessThanOrEqual(600);
    expect(state.ratios.length).toBeGreaterThan(1);
    for (const r of state.ratios) expect(Math.abs(r / (d.w / d.h) - 1)).toBeLessThan(0.005);
  });
}
