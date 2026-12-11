import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';

async function open(page: Page): Promise<void> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-layout-')));
  await page.goto(urls.notes);
  // These tests are about the two columns, so the page starts from Balanced instead of a mode.
  await page.evaluate(() => localStorage.setItem('pnyx:layout', 'balanced'));
  await page.reload();
  await page.getByRole('button', { name: 'Got it' }).click();
  await settle(page);
}

const width = async (page: Page, sel: string): Promise<number> =>
  (await page.locator(sel).first().boundingBox())!.width;

test('presets and the swap change the columns, and every change can be undone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page);
  const before = await width(page, '.pnx-col-main');
  await page.keyboard.press('a');
  await expect(page.locator('.pnx-toast')).toContainText('Layout: Stage');
  expect(await width(page, '.pnx-col-main')).toBeLessThan(before * 0.7);
  await page.locator('.pnx-toast-action').click();
  expect(Math.abs((await width(page, '.pnx-col-main')) - before)).toBeLessThan(2);
  const left = (await page.locator('.pnx-col-main').boundingBox())!.x;
  await page.keyboard.press('Shift+A');
  expect((await page.locator('.pnx-col-main').boundingBox())!.x).toBeGreaterThan(left + 100);
  // The notes keep room at the default window size.
  expect((await page.locator('.pnx-notes').boundingBox())!.height).toBeGreaterThan(250);
});

test('a splitter drags in steps and moves with the arrow keys', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const bar = page.locator('.pnx-split-x');
  const box = (await bar.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 300, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('.pnx-toast')).toContainText('Preview width');
  await expect(bar).toHaveAttribute('aria-valuenow', /^(4|5)\d$/);
  const set = await bar.getAttribute('aria-valuenow');
  await bar.focus();
  await page.keyboard.press('ArrowRight');
  await expect(bar).toHaveAttribute('aria-valuenow', String(Number(set) + 5));
  await page.keyboard.press('Enter');
  await expect(bar).toHaveAttribute('aria-valuenow', '65');
});

test('?layout= shows an arrangement for one load without storing it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-layout-')));
  await page.goto(`${urls.notes}${urls.notes.includes('?') ? '&' : '?'}layout=notes-only`);
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-pnx-layout', 'notes-only');
  await expect(page.locator('.pnx-current')).toBeHidden();
  const stored = await page.evaluate(() => localStorage.getItem('pnyx:layout'));
  expect(stored).toBeNull();
});
