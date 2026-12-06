import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

// The deck runtime prepares `draw-svg` charts (dash offset 1) and the overview clones the prepared
// stage, so thumbnails must force the drawn state or the bars stay invisible.
const BIN = join(process.cwd(), 'packages/cli/dist/bin.js');

test('overview thumbnails of a chart slide paint the bars', async ({ page }) => {
  const project = mkdtempSync(join(tmpdir(), 'pnx-chart-'));
  cpSync(join(process.cwd(), 'examples/visuals'), project, { recursive: true });
  const built = spawnSync(process.execPath, [BIN, 'build', '--cwd', project, '--no-lint', '--quiet']);
  expect(built.status, built.stderr.toString()).toBe(0);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`file://${join(project, 'dist', 'index.html')}`);
  await page.keyboard.press('g');
  const thumb = page.locator('.pnx-overview:not([hidden]) .pnx-thumb-box:has(.pnx-chart-svg)').first();
  await expect(thumb).toBeVisible();
  const bars = thumb.locator('.pnx-c-bar');
  expect(await bars.count()).toBeGreaterThan(1);
  // Dash state: a drawn bar has no dash gap, a prepared one has dasharray 1 and offset 1.
  const offsets = await bars.evaluateAll((all) => all.map((e) => getComputedStyle(e).strokeDashoffset));
  for (const o of offsets) expect(parseFloat(o)).toBe(0);
  // Pixels: hiding the bars must change the painted thumbnail.
  const withBars = await thumb.screenshot();
  await bars.evaluateAll((all) => all.forEach((e) => ((e as SVGElement).style.display = 'none')));
  const without = await thumb.screenshot();
  expect(withBars.equals(without)).toBe(false);
});
