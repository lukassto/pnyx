import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';

async function open(page: Page): Promise<void> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-docking-')));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(urls.notes);
  await page.getByRole('button', { name: 'Got it' }).click();
  await settle(page);
}

/** A real drag: press on the grip, move in steps, release over the point. */
interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

async function drag(page: Page, grip: string, to: (b: Rect) => [number, number], over: string) {
  const g = (await page.locator(grip).first().boundingBox())!;
  const area: Rect = (await page.locator(over).first().boundingBox())!;
  const [x, y] = to(area);
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await page.mouse.move(g.x + 40, g.y + 40, { steps: 4 });
  await page.mouse.move(x, y, { steps: 8 });
  await expect(page.locator('.pnx-dropzone')).toBeVisible();
  await page.mouse.up();
  await settle(page);
}

/** Every panel the page shows: on screen, or as a tab of its area. */
const shown = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const vis = (sel: string): boolean => {
      const r = document.querySelector(sel)?.getBoundingClientRect();
      return r !== undefined && r.width > 4 && r.height > 4;
    };
    const tab = (p: string): boolean => vis(`.pnx-dframe-tab[data-drag-panel="${p}"]`);
    const all: [string, string][] = [
      ['current', '.pnx-preview-current'],
      ['next', '.pnx-preview-next'],
      ['notes', '.pnx-notes'],
      ['tools', '.pnx-tools'],
      ['slides', '.pnx-pane-slides'],
    ];
    return all.filter(([p, sel]) => vis(sel) || tab(p)).map(([p]) => p);
  });

/** The slide fills its box: one side of the preview is at least 95 percent of the same side of the box. */
async function fills(page: Page): Promise<void> {
  const p = (await page.locator('.pnx-preview-current').boundingBox())!;
  const b = (await page.locator('.pnx-dock .pnx-current').boundingBox())!;
  expect(Math.max(p.width / b.width, p.height / b.height)).toBeGreaterThan(0.95);
}

const ALL = ['current', 'next', 'notes', 'tools', 'slides'];

test('the tools go above and below the slide without losing a panel, and the slide fills its box', async ({
  page,
}) => {
  await open(page);
  await fills(page);
  const current = '.pnx-dframe[data-pnx-area^="current"]';
  await drag(page, '.pnx-tools .pnx-grip', (b) => [b.x + b.width / 2, b.y + 12], current);
  await expect(page.locator('.pnx-toast')).toContainText('Drawing tools moved');
  expect(await shown(page)).toEqual(ALL);
  const tools = (await page.locator('.pnx-tools').boundingBox())!;
  const slide = (await page.locator('.pnx-preview-current').boundingBox())!;
  expect(tools.y + tools.height).toBeLessThanOrEqual(slide.y + 1);
  await fills(page);
  await drag(page, '.pnx-tools .pnx-grip', (b) => [b.x + b.width / 2, b.y + b.height - 12], current);
  expect(await shown(page)).toEqual(ALL);
  const below = (await page.locator('.pnx-tools').boundingBox())!;
  const slide2 = (await page.locator('.pnx-preview-current').boundingBox())!;
  expect(below.y).toBeGreaterThanOrEqual(slide2.y + slide2.height - 1);
  await fills(page);
});

test('a sequence of drops, a tab, a minimised panel and undo keep every panel', async ({ page }) => {
  await open(page);
  const before = await page.evaluate(() => localStorage.getItem('pnyx:layout-tree-v1'));
  await drag(page, '.pnx-dframe-tab[data-drag-panel="notes"]', () => [6, 450], '.pnx-dock');
  expect(await shown(page)).toEqual(ALL);
  const moved = await page.evaluate(() => localStorage.getItem('pnyx:layout-tree-v1'));
  await drag(
    page,
    '.pnx-dframe-tab[data-drag-panel="next"]',
    (b) => [b.x + b.width / 2, b.y + b.height / 2],
    '.pnx-dframe[data-pnx-area^="current"]',
  );
  // Stacked as a tab after the current slide, which stays the first tab.
  await expect(page.locator('.pnx-dframe-tab[role="tab"]').first()).toContainText('Current slide');
  expect(await shown(page)).toEqual(ALL);
  await page.locator('.pnx-toast-action').click();
  expect(await page.evaluate(() => localStorage.getItem('pnyx:layout-tree-v1'))).toBe(moved);
  await page.getByRole('button', { name: 'Minimise Slide list' }).click();
  await expect(page.locator('.pnx-dframe.is-min')).toHaveCount(1);
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Restore all panels' }).click();
  await expect(page.locator('.pnx-dframe.is-min')).toHaveCount(0);
  expect(await shown(page)).toEqual(ALL);
  expect(before).toBeNull();
});

test('the section chips of the settings jump to their section and follow the scrolling', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const chips = page.locator('.pnx-schip');
  const count = await chips.count();
  for (let i = 0; i < count; i++) {
    await chips.nth(i).click();
    await expect(chips.nth(i)).toHaveClass(/is-on/);
    const offset = await page.evaluate((n) => {
      const body = document.querySelector('.pnx-sbody')!;
      const section = document.querySelectorAll('.pnx-drawer .pnx-ssection')[n]!;
      return section.getBoundingClientRect().top - body.getBoundingClientRect().top;
    }, i);
    // The last sections may not reach the top when the body ends; they are at least in view.
    expect(offset).toBeLessThan(400);
  }
});
