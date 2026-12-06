import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';

const ASPECTS = [
  { name: '4:3', w: 1440, h: 1080 },
  { name: '16:10', w: 1728, h: 1080 },
];
const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
];

// A thumbnail whose stage keeps the 16:9 fallback size is off by 33 percent (4:3) or 11 percent (16:10).
for (const a of ASPECTS) {
  for (const viewport of VIEWPORTS) {
    test(`overview thumbnails keep the ${a.name} aspect at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-ovw-')), {
        aspect: { w: a.w, h: a.h },
      });
      await page.setViewportSize(viewport);
      await page.goto(urls.deck);
      await page.keyboard.press('g');
      const stages = page.locator('.pnx-overview:not([hidden]) .pnx-thumb-stage');
      await expect(stages.first()).toBeVisible();
      const boxes = await stages.evaluateAll((all) =>
        all.map((e) => {
          const r = e.getBoundingClientRect();
          return r.width / r.height;
        }),
      );
      expect(boxes.length).toBeGreaterThan(1);
      for (const ratio of boxes) expect(Math.abs(ratio / (a.w / a.h) - 1)).toBeLessThan(0.005);
    });
  }
}
