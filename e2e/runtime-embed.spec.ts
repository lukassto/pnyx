import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';

// Regression: Chromium crashed the tab when the deck ran document.startViewTransition inside a
// frame, as on a website that embeds a live deck. The runtime now skips view transitions there.
test('a deck embedded in an iframe survives slide changes', async ({ page }) => {
  const dir = mkdtempSync(join(tmpdir(), 'pnx-embed-'));
  const urls = writeFixture(dir);
  const host = join(dir, 'host.html');
  writeFileSync(
    host,
    `<!doctype html><body style="margin:0"><iframe src="${urls.deck}" style="width:1280px;height:720px;border:0"></iframe></body>`,
  );
  let crashed = false;
  page.on('crash', () => {
    crashed = true;
  });
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto(`file://${host}`);
  const deck = page.frameLocator('iframe');
  await expect(deck.locator('.pnx-slide.is-active')).toHaveCount(1);
  await page.locator('iframe').click({ position: { x: 640, y: 360 } });
  const seen = new Set<string>();
  for (let i = 0; i < 10; i += 1) {
    await page.keyboard.press(i < 5 ? 'PageDown' : 'PageUp');
    await settle(page);
    seen.add((await deck.locator('.pnx-slide.is-active').getAttribute('id')) ?? '');
  }
  expect(crashed).toBe(false);
  expect(seen.size).toBeGreaterThan(2);
  await expect(deck.locator('.pnx-counter')).toBeVisible();
});
