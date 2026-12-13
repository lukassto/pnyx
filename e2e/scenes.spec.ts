import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

// examples/scenes is built once as a single file and opened from disk. Each case runs once.
const BIN = join(process.cwd(), 'packages/cli/dist/bin.js');
const EXAMPLE = join(process.cwd(), 'examples/scenes');
let deckUrl = '';

test.beforeAll(() => {
  const project = mkdtempSync(join(tmpdir(), 'pnx-scenes-'));
  cpSync(EXAMPLE, project, { recursive: true, filter: (src) => !/[\\/](dist|shots)([\\/]|$)/.test(src) });
  const built = spawnSync(process.execPath, [BIN, 'build', '--cwd', project, '--single-file', '--no-lint', '--quiet']);
  expect(built.status, built.stderr.toString()).toBe(0);
  deckUrl = pathToFileURL(join(project, 'dist/index.html')).href;
});

test('a packet travels, lights the nodes it passes, and the keys walk the captions', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${deckUrl}#one-round`);
  const slide = page.locator('#s-one-round');
  await expect(slide).toHaveClass(/is-active/);
  const run = slide.locator('.pnx-sc-run').first();
  await expect(run).toBeVisible();
  expect(await run.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
  const glows = slide.locator('.pnx-sc-glow');
  expect(await glows.evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== 'none').length)).toBe(4);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(slide).toHaveAttribute('data-pnx-step', '2');
  await expect(slide.locator('.pnx-sc-cap:visible')).toHaveText('The third step does the work.');
  await page.keyboard.press('Shift+P');
  await expect(page.locator('html')).toHaveAttribute('data-pnx-paused', '');
  expect(await run.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('paused');
});

test('a slide arrives with its named transition, reversed when going back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${deckUrl}#in-numbers`);
  await expect(page.locator('#s-in-numbers')).toHaveClass(/is-active/);
  // Going back plays the transition of the slide that comes on, reversed.
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('html')).toHaveAttribute('data-pnx-vt', 'glitch');
  await expect(page.locator('html')).toHaveAttribute('data-pnx-dir', 'back');
  await page.goto(`${deckUrl}#before-and-after`);
  await expect(page.locator('#s-before-and-after')).toHaveClass(/is-active/);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight');
  await expect(page.locator('#s-five-stations')).toHaveClass(/is-active/);
  await expect(page.locator('html')).toHaveAttribute('data-pnx-vt', 'glitch');
  await expect(page.locator('html')).toHaveAttribute('data-pnx-dir', 'forward');
});

test('the presenter drags the divider of a slider without moving the deck', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${deckUrl}#before-and-after`);
  const node = page.locator('#s-before-and-after .pnx-sc-node[data-shape="slider"]');
  await expect(node).toBeVisible();
  const box = await node.boundingBox();
  if (box === null) throw new Error('no slider box');
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
  await page.mouse.up();
  const value = await node.evaluate((el) => Number(el.style.getPropertyValue('--pnx-sc-v')));
  expect(value).toBeGreaterThan(15);
  expect(value).toBeLessThan(25);
  await expect(page.locator('#s-before-and-after')).toHaveAttribute('data-pnx-step', '0');
});

test('reduced motion shows the whole scene still, with its summary', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  await page.goto(`${deckUrl}#one-round`);
  const slide = page.locator('#s-one-round');
  await expect(slide).toHaveClass(/is-active/);
  await expect(slide.locator('.pnx-sc-sum')).toBeVisible();
  await expect(slide.locator('.pnx-sc-cap').first()).toBeHidden();
  expect(await slide.locator('.pnx-sc-run').evaluateAll((els) => els.every((e) => getComputedStyle(e).display === 'none'))).toBe(true);
  await context.close();
});
