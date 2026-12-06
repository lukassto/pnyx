import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Browser, expect, test } from '@playwright/test';
import { pngColumn } from './helpers/png';
import { writeFixture } from './helpers/runtime-fixture';
import { idle } from './helpers/settle';

// A 1 px rule in stage px renders thinner than a device pixel at fractional scales and smears over
// two rows. The runtime sets --pnx-hair, which the render package uses (var(--pnx-hair,1px)).
// Four rules sit one stage px apart so at least one straddles two device rows at any scale.
const RULES = [0, 1, 2, 3];
const CSS = `.pnx-test-rule{position:absolute;z-index:9;width:150px;border-bottom:var(--pnx-hair,1px) solid var(--pnx-ink)}`;

const VIEWPORTS = [
  { width: 1280, height: 720, dpr: 1 },
  { width: 1366, height: 768, dpr: 1 },
  { width: 1536, height: 864, dpr: 1.25 },
  { width: 1440, height: 900, dpr: 2 },
];

/** Lowest peak contrast (0..255) over the rules: the worst device-pixel alignment. */
async function worstPeak(browser: Browser, url: string, v: { width: number; height: number; dpr: number }): Promise<number> {
  const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.dpr });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.addStyleTag({ content: CSS });
  await page.evaluate((rules) => {
    for (const i of rules) {
      const rule = document.createElement('div');
      rule.className = 'pnx-test-rule';
      rule.style.left = `${900 + i * 200}px`;
      rule.style.top = `${1000 + i}px`;
      document.querySelector('.pnx-stage')!.append(rule);
    }
  }, RULES);
  await idle(page);
  const boxes = await page.locator('.pnx-test-rule').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y, h: r.height };
    }),
  );
  const png = await page.screenshot();
  await ctx.close();
  const peaks = boxes.map((b) => {
    const col = pngColumn(png, Math.round(b.x * v.dpr)).slice(Math.floor((b.y - 4) * v.dpr), Math.ceil((b.y + b.h + 4) * v.dpr));
    return Math.max(...col) - Math.min(...col);
  });
  return Math.min(...peaks);
}

test('a 1px rule keeps its contrast at fractional stage scales', async ({ browser }) => {
  const url = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-hair-'))).deck;
  const integer = await worstPeak(browser, url, { width: 1920, height: 1080, dpr: 1 });
  expect(integer).toBeGreaterThan(100);
  for (const v of VIEWPORTS) {
    const got = await worstPeak(browser, url, v);
    expect(got, `${v.width}x${v.height}@${v.dpr}`).toBeGreaterThanOrEqual(integer * 0.6);
  }
});
