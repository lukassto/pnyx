import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';

// A big deck in a small window: the grid keeps several columns, scrolls, and its first row stays reachable.
test('overview of 40 slides at 800x600 starts at the top and answers Home and End', async ({
  page,
}) => {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-ovs-')), { count: 40 });
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto(urls.deck);
  await page.keyboard.press('g');
  const thumbs = page.locator('.pnx-overview:not([hidden]) .pnx-thumb');
  await expect(thumbs).toHaveCount(40);

  const box = async (i: number) => {
    const r = await thumbs.nth(i).boundingBox();
    return r!;
  };
  const first = await box(0);
  expect(first.y).toBeGreaterThanOrEqual(0);
  expect(first.x).toBeGreaterThanOrEqual(0);
  expect(first.y + first.height).toBeLessThanOrEqual(600);
  const second = await box(1);
  expect(second.y).toBeCloseTo(first.y, 0);

  await page.keyboard.press('End');
  await expect(thumbs.last()).toHaveClass(/is-selected/);
  const last = await box(39);
  expect(last.y).toBeGreaterThanOrEqual(0);
  expect(last.y + last.height).toBeLessThanOrEqual(600);

  await page.keyboard.press('Home');
  await expect(thumbs.first()).toHaveClass(/is-selected/);
  const again = await box(0);
  expect(again.y).toBeGreaterThanOrEqual(0);
  expect(again.y + again.height).toBeLessThanOrEqual(600);
});
