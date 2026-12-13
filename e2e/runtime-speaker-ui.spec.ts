import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';
import { dismissHint, lastToast, resetRow, runCommand, settingRow, toastButton } from './helpers/speaker';

async function open(page: Page): Promise<void> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-speaker-ui-')));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(urls.notes);
  await dismissHint(page);
  await settle(page);
}

/**
 * The left edge and the width of the fixed controls of the bar, rounded to whole pixels, and the
 * centre of the timer, whose width follows its words.
 */
const barBoxes = (page: Page): Promise<string[]> =>
  page.$$eval(
    '.pnx-ui-bar .pnx-ui-timer, .pnx-ui-bar .pnx-ui-counter-wrap, .pnx-ui-bar [data-bid="settings"], .pnx-ui-bar .layicon',
    (els) =>
      els.map((e, i) => {
        const r = e.getBoundingClientRect();
        if (i === 0) return `centre:${Math.round(r.x + r.width / 2)}`;
        return `${i}:${Math.round(r.x)}:${Math.round(r.width)}`;
      }),
  );

test('the timer runs, pauses and resets without moving the bar, and S flips the layout', async ({
  page,
}) => {
  await open(page);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('t');
  await expect(page.locator('.pnx-ui-timer')).toHaveAttribute('data-run', 'run');
  await settle(page);
  // The timer is centred: a word such as Ready changes its width but moves nothing else.
  const start = await barBoxes(page);
  for (const k of ['ArrowRight', 'ArrowRight', 't', 't', 'ArrowLeft']) {
    await page.keyboard.press(k);
    await settle(page);
    expect(await barBoxes(page)).toEqual(start);
  }
  await page.keyboard.press('Shift+T');
  await expect(page.locator('.pnx-ui-timer')).toHaveAttribute('data-run', 'ready');
  const counter = await page.locator('.pnx-ui-counter').textContent();
  await page.keyboard.press('s');
  await expect(page.locator('.pnx-ui-laychip')).toHaveAttribute('data-tip', /Mark/);
  await expect(page.locator('.pnx-ui-counter')).toHaveText(counter!);
  const slide = (await page.locator('.pnx-ui-panel.cur').boundingBox())!;
  const notes = (await page.locator('.pnx-ui-panel.notes').boundingBox())!;
  expect(slide.width).toBeGreaterThan(notes.width);
  await page.keyboard.press('s');
  await expect(page.locator('.pnx-ui-laychip')).toHaveAttribute('data-tip', /Notes first/);
});

test('the settings search finds a setting, a row resets and the reset undoes', async ({ page }) => {
  await open(page);
  await page.keyboard.press(',');
  const modal = page.locator('.pnx-ui-ovl.open .pnx-ui-modal.settings');
  await expect(modal).toBeVisible();
  await modal.locator('.pnx-ui-search input').fill('pin size');
  const row = settingRow(page, 'pinSize');
  await expect(row).toBeVisible();
  await row.getByRole('radio', { name: 'Large' }).click();
  await expect(row).toHaveAttribute('data-mod', '');
  await resetRow(row);
  await expect(row).not.toHaveAttribute('data-mod', '');
  await toastButton(page).click();
  await expect(row).toHaveAttribute('data-mod', '');
  expect(await page.evaluate(() => localStorage.getItem('pnyx:pin-size'))).toBe('large');
  const box = (await modal.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(1440);
});

test('a panel docks by drag and drop and the palette applies a layout', async ({ page }) => {
  await open(page);
  const grip = page.locator('.pnx-ui-atabs .t[data-grip="notes"]');
  const from = (await grip.boundingBox())!;
  await page.mouse.move(from.x + 8, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(400, 500, { steps: 5 });
  await page.mouse.move(6, 500, { steps: 5 });
  await expect(page.locator('.pnx-ui-dz')).toBeVisible();
  await page.mouse.up();
  await expect(lastToast(page)).toContainText(/notes/i);
  await settle(page);
  const notes = (await page.locator('.pnx-ui-panel.notes').boundingBox())!;
  expect(notes.x).toBeLessThan(40);
  await expect(page.locator('.pnx-ui-laychip .ldot')).toBeVisible();
  await runCommand(page, 'Layout: Mark');
  await expect(page.locator('.pnx-ui-laychip')).toHaveAttribute('data-tip', /Mark/);
});
