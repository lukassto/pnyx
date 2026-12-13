import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

// examples/starter is built once. One case measures, in Chromium, that the glyphs of the layouts and
// the chrome sit at the geometric centre of their shapes and that the pnyx mark keeps a visible share
// of the window, at a laptop screen and an ultra-wide one.
const BIN = join(process.cwd(), 'packages/cli/dist/bin.js');
const EXAMPLE = join(process.cwd(), 'examples/starter');
const WINDOWS = [
  { width: 1440, height: 900 },
  { width: 3440, height: 1440 },
];
/** Largest distance in screen px between the centre of a glyph and the centre of its shape. */
const CENTRE_TOLERANCE = 1.5;
/** The mark is at least this share of the window height and stays small enough to be unobtrusive. */
const MARK_SHARE = { min: 0.018, max: 0.06 };
let deckUrl = '';

test.beforeAll(() => {
  const project = mkdtempSync(join(tmpdir(), 'pnx-geometry-'));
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

test('glyphs are centred in their shapes and the mark is legible', async ({ page }) => {
  for (const size of WINDOWS) {
    await page.setViewportSize(size);
    await page.goto(deckUrl);
    const report = await page.evaluate(() => {
      const centre = (r: DOMRect) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
      const offset = (outer: Element, inner: Element) => {
        const a = centre(outer.getBoundingClientRect());
        const b = centre(inner.getBoundingClientRect());
        return Math.hypot(a.x - b.x, a.y - b.y);
      };
      const textOffset = (el: Element) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const a = centre(el.getBoundingClientRect());
        const b = centre(range.getBoundingClientRect());
        return Math.hypot(a.x - b.x, a.y - b.y);
      };
      const all = (selector: string) => Array.from(document.querySelectorAll(selector));
      const mark = document.querySelector('.pnx-watermark')?.getBoundingClientRect();
      return {
        badges: all('.pnx-step-num').map(textOffset),
        versus: all('.pnx-vs').map(textOffset),
        icons: all('.pnx-icon').map((el) => offset(el, el.querySelector('svg') ?? el)),
        markHeight: mark ? mark.height / window.innerHeight : 0,
        markInside: mark
          ? mark.right <= window.innerWidth && mark.bottom <= window.innerHeight
          : false,
      };
    });
    const label = `${size.width}x${size.height}`;
    expect(report.badges.length, label).toBeGreaterThan(0);
    expect(report.icons.length, label).toBeGreaterThan(0);
    for (const d of [...report.badges, ...report.versus, ...report.icons])
      expect(d, label).toBeLessThanOrEqual(CENTRE_TOLERANCE);
    expect(report.markInside, label).toBe(true);
    expect(report.markHeight, label).toBeGreaterThanOrEqual(MARK_SHARE.min);
    expect(report.markHeight, label).toBeLessThanOrEqual(MARK_SHARE.max);
  }
});
