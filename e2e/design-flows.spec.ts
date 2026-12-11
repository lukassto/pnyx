import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

// examples/atelier is built once as a single file and opened from disk. Each case runs once.
const BIN = join(process.cwd(), 'packages/cli/dist/bin.js');
const EXAMPLE = join(process.cwd(), 'examples/atelier');
let deckUrl = '';

test.beforeAll(() => {
  const project = mkdtempSync(join(tmpdir(), 'pnx-atelier-'));
  cpSync(EXAMPLE, project, {
    recursive: true,
    filter: (src) => !/[\\/](dist|shots)([\\/]|$)/.test(src),
  });
  const built = spawnSync(process.execPath, [
    BIN,
    'build',
    '--cwd',
    project,
    '--single-file',
    '--no-lint',
    '--quiet',
  ]);
  expect(built.status, built.stderr.toString()).toBe(0);
  deckUrl = pathToFileURL(join(project, 'dist/index.html')).href;
});

test('every slide carries its layer, a number and the progress of the deck', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(deckUrl);
  const slides = page.locator('.pnx-stage > .pnx-slide');
  await expect(slides).toHaveCount(15);
  const perSlide = await slides.evaluateAll((nodes) =>
    nodes.map((n) => ({
      layers: n.querySelectorAll('.pnx-layers > img.pnx-layer').length,
      num: n.querySelector('.pnx-slide-num')?.textContent ?? null,
      bar: n.querySelector('.pnx-slide-progress') !== null,
    })),
  );
  for (const s of perSlide) {
    expect(s.layers).toBe(1);
    expect(s.bar).toBe(true);
  }
  expect(perSlide[0]?.num).toBeNull();
  expect(perSlide[1]?.num).toBe('02 / 15');
  expect(perSlide[14]?.num).toBeNull();
  // The deck draws its own bar, so the page hides the runtime one.
  await expect(page.locator('.pnx-chrome .pnx-progress')).toBeHidden();
  const layer = page.locator('.pnx-slide.is-active .pnx-layer');
  await expect(layer).toBeVisible();
  expect(await layer.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});

test('a ring lights its steps per key and a row moves its light by itself', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${deckUrl}#the-habit-loop`);
  const slide = page.locator('#s-the-habit-loop');
  await expect(slide).toHaveClass(/is-active/);
  const cards = slide.locator('.pnx-step');
  const opacity = (i: number) => cards.nth(i).evaluate((el) => getComputedStyle(el).opacity);

  await page.keyboard.press('ArrowRight');
  await expect(slide).toHaveAttribute('data-pnx-step', '1');
  await expect.poll(() => opacity(0)).toBe('1');
  await expect.poll(() => opacity(1)).toBe('0.5');
  const dot = slide.locator('.pnx-dot[data-k="1"]');
  expect(await dot.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);

  for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowRight');
  await expect(slide).toHaveAttribute('data-pnx-step', '5');
  await expect.poll(() => opacity(0)).toBe('1');
  await expect.poll(() => opacity(3)).toBe('0.5');

  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#s-keep-it-going')).toHaveClass(
    /is-active/,
  );

  await page.goto(`${deckUrl}#weekly-practice`);
  const wrap = page.locator('#s-weekly-practice .pnx-wrap');
  await expect(wrap).toHaveAttribute('data-tick', '1');
  await expect(wrap).toHaveAttribute('data-tick', '2', { timeout: 4000 });
});
