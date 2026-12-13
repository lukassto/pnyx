import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';
import { dismissHint, lastToast, toastButton } from './helpers/speaker';

async function open(page: Page, query = ''): Promise<void> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-layout-')));
  await page.goto(`${urls.notes}${query}`);
  await dismissHint(page);
  await settle(page);
}

const box = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!;

test('A steps to the next layout with Undo, and Shift+A swaps the sides', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const before = await box(page, '.pnx-ui-panel.cur');
  await page.keyboard.press('a');
  await expect(lastToast(page)).toContainText('Notes left');
  await expect(page.locator('.pnx-ui-laychip')).toHaveAttribute('data-tip', /Notes left/);
  await toastButton(page).click();
  await expect(page.locator('.pnx-ui-laychip')).toHaveAttribute('data-tip', /Notes first/);
  await settle(page);
  expect(Math.abs((await box(page, '.pnx-ui-panel.cur')).x - before.x)).toBeLessThan(2);
  await page.keyboard.press('Shift+A');
  await settle(page);
  expect((await box(page, '.pnx-ui-panel.cur')).x).toBeGreaterThan(before.x + 100);
});

test('a gutter drags the panels apart and a double click evens them out', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const notes = await box(page, '.pnx-ui-panel.notes');
  const g = await box(page, '.pnx-ui-gutter');
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await page.mouse.move(g.x + 120, g.y + g.height / 2, { steps: 6 });
  await page.mouse.up();
  await settle(page);
  expect((await box(page, '.pnx-ui-panel.notes')).width).toBeLessThan(notes.width - 60);
  await expect(page.locator('.pnx-ui-laychip .ldot')).toBeVisible();
  await page.locator('.pnx-ui-gutter').first().dblclick();
  await expect(lastToast(page)).toContainText('evened out');
});

test('?layout= shows an arrangement for one load', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, '?layout=notes-only');
  await expect(page.locator('.pnx-ui-panel.notes')).toBeVisible();
  await expect(page.locator('.pnx-ui-panel.cur')).toBeHidden();
});
