import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';

async function open(page: Page): Promise<void> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-speaker-ui-')));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(urls.notes);
  await page.getByRole('button', { name: 'Got it' }).click();
  await settle(page);
}

/** The left edge and the width of every control of the bar, rounded to whole pixels. */
const barBoxes = (page: Page): Promise<string[]> =>
  // The marking tools join the bar in Mark on purpose; every other control holds its place.
  page.$$eval('.pnx-bar button:not(.pnx-bar-tool), .pnx-bar .pnx-total, .pnx-bar .pnx-plan, .pnx-bar .pnx-pace', (els) =>
    els
      .filter((e) => (e as HTMLElement).offsetParent !== null)
      .map((e, i) => {
        const r = e.getBoundingClientRect();
        return `${i}:${Math.round(r.x)}:${Math.round(r.width)}`;
      }),
  );

test('the mode switch keeps the slide and the timer, and the bar never moves', async ({ page }) => {
  await open(page);
  const start = await barBoxes(page);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('t');
  await expect(page.locator('.pnx-timers')).not.toHaveClass(/is-ready/);
  const samples: string[][] = [];
  for (const k of ['ArrowRight', 'ArrowRight', 't', 't', 'ArrowLeft', 'r']) {
    await page.keyboard.press(k);
    await settle(page);
    samples.push(await barBoxes(page));
  }
  // Running, paused, reset and three slides later every control is where it was at the start.
  for (const s of samples) expect(s).toEqual(start);
  const caption = await page.locator('.pnx-caption-text').textContent();
  const notesBox = await page.locator('.pnx-notes').boundingBox();
  await page.keyboard.press('s');
  // The switch fades for a moment; the page marks it while it lasts.
  await expect(page.locator('.pnx-speaker')).not.toHaveAttribute('data-pnx-switching');
  await expect(page.locator('html')).toHaveAttribute('data-pnx-layout', 'mark');
  await expect(page.locator('.pnx-caption-text')).toHaveText(caption!);
  const slide = (await page.locator('.pnx-preview-current').boundingBox())!;
  expect(slide.width).toBeGreaterThan(notesBox!.width);
  expect(await barBoxes(page)).toEqual(start);
  await page.keyboard.press('s');
  await expect(page.locator('html')).toHaveAttribute('data-pnx-layout', 'notes-first');
});

test('the settings drawer searches, resets a section and undoes it', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const drawer = page.locator('.pnx-settings');
  await expect(drawer).toBeVisible();
  await page.locator('.pnx-drawer-search').fill('pin size');
  await expect(drawer.locator('.pnx-srow:visible')).toHaveCount(1);
  await drawer.locator('.pnx-srow:visible .pnx-seg', { hasText: 'Large' }).click();
  await expect(drawer.locator('.pnx-srow[data-changed]')).toHaveCount(1);
  await drawer.locator('.pnx-ssection:visible .pnx-greset').click();
  await expect(drawer.locator('.pnx-srow[data-changed]')).toHaveCount(0);
  // The drawer lies over the page, inside the window.
  const box = await drawer.boundingBox();
  expect(box!.x + box!.width).toBeLessThanOrEqual(1440);
  await page.locator('.pnx-toast-action').click();
  expect(await page.evaluate(() => localStorage.getItem('pnyx:pin-size'))).toBe('large');
});

test('a panel docks by drag and drop and the palette runs an action', async ({ page }) => {
  await open(page);
  const grip = page.locator('.pnx-dframe-tab[data-drag-panel="notes"]');
  const from = (await grip.boundingBox())!;
  await page.mouse.move(from.x + 8, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(400, 500, { steps: 5 });
  await page.mouse.move(24, 500, { steps: 5 });
  await expect(page.locator('.pnx-dropzone')).toBeVisible();
  await page.mouse.up();
  await expect(page.locator('.pnx-toast')).toContainText('Notes moved');
  const notes = (await page.locator('.pnx-notes').boundingBox())!;
  expect(notes.x).toBeLessThan(40);
  await page.keyboard.press('Control+k');
  await page.locator('.pnx-palette-input').fill('mark');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-pnx-layout', 'mark');
});
