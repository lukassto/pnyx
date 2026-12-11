import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// examples/atelier uses the default fill stage. It is built twice, as it is and with `--aspect 16:9`, and
// each case runs once.
const BIN = join(process.cwd(), 'packages/cli/dist/bin.js');
const EXAMPLE = join(process.cwd(), 'examples/atelier');
const urls = { fill: '', notes: '', fixed: '' };

function build(project: string, out: string, extra: string[]): string {
  const built = spawnSync(process.execPath, [
    BIN,
    'build',
    '--cwd',
    project,
    '-o',
    out,
    '--single-file',
    '--no-lint',
    '--quiet',
    ...extra,
  ]);
  expect(built.status, built.stderr.toString()).toBe(0);
  return join(project, out);
}

test.beforeAll(() => {
  const project = mkdtempSync(join(tmpdir(), 'pnx-fill-'));
  cpSync(EXAMPLE, project, {
    recursive: true,
    filter: (src) => !/[\\/](dist|shots)([\\/]|$)/.test(src),
  });
  const fill = build(project, 'fill', []);
  const fixed = build(project, 'fixed', ['--aspect', '16:9']);
  urls.fill = pathToFileURL(join(fill, 'index.html')).href;
  urls.notes = pathToFileURL(join(fill, 'notes.html')).href;
  urls.fixed = pathToFileURL(join(fixed, 'index.html')).href;
});

/** The stage box on screen and the canvas the runtime chose. */
const stageOf = (page: Page) =>
  page.locator('.pnx-stage').evaluate((el) => {
    const r = el.getBoundingClientRect();
    const css = getComputedStyle(el);
    return {
      x: r.x,
      y: r.y,
      w: r.width,
      h: r.height,
      canvas: `${css.getPropertyValue('--pnx-w').trim()}x${css.getPropertyValue('--pnx-h').trim()}`,
    };
  });

test('the fill stage is the window, and only a fixed frame shows bands', async ({ page }) => {
  // `cover` windows lie inside the 4:3 to 12:5 range. Phones and tablets in portrait are
  // narrower: the whole slide shows at the full width, centred, with bands above and below.
  const cases = [
    { w: 1440, h: 900, canvas: '2560x1600', cover: true },
    { w: 1728, h: 1117, canvas: '2560x1655', cover: true },
    { w: 2560, h: 1440, canvas: '2560x1440', cover: true },
    { w: 2200, h: 1100, canvas: '2880x1440', cover: true },
    { w: 844, h: 390, canvas: '3116x1440', cover: true },
    { w: 1024, h: 768, canvas: '2560x1920', cover: true },
    { w: 768, h: 1024, canvas: '2560x1920', cover: false },
    { w: 390, h: 844, canvas: '2560x1920', cover: false },
  ];
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${urls.fill}#four-rules`);
  for (const c of cases) {
    await page.setViewportSize({ width: c.w, height: c.h });
    // Two windows can share a canvas, so wait for the stage width of this window as well.
    await expect
      .poll(async () => {
        const now = await stageOf(page);
        return `${now.canvas} ${Math.round(now.w)}`;
      })
      .toBe(`${c.canvas} ${c.w}`);
    const s = await stageOf(page);
    expect(Math.abs(s.x)).toBeLessThan(1);
    expect(Math.abs(s.w - c.w)).toBeLessThan(1);
    if (c.cover) expect(Math.abs(s.y) + Math.abs(s.h - c.h)).toBeLessThan(1);
    else expect(s.y).toBeCloseTo((c.h - s.h) / 2, 0);
    // Nothing of the slide is cut: the card grid and the footer sit inside the stage.
    for (const part of ['.pnx-card-grid', '.pnx-foot']) {
      const box = (await page.locator(`.pnx-slide.is-active ${part}`).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(s.x - 1);
      expect(box.y).toBeGreaterThanOrEqual(s.y - 1);
      expect(box.x + box.width).toBeLessThanOrEqual(s.x + s.w + 1);
      expect(box.y + box.height).toBeLessThanOrEqual(s.y + s.h + 1);
    }
    // The card grid uses the width of the slide.
    const grid = (await page.locator('.pnx-slide.is-active .pnx-card-grid').boundingBox())!;
    expect(grid.width).toBeGreaterThan(s.w * 0.75);
  }
  // An ultra-wide 3440 x 1440 screen is covered; beyond 12:5 the theme background runs to the edges.
  await page.setViewportSize({ width: 3440, height: 1440 });
  await expect.poll(async () => (await stageOf(page)).canvas).toBe('3440x1440');
  expect((await stageOf(page)).x).toBeCloseTo(0, 0);
  await page.setViewportSize({ width: 3840, height: 1440 });
  await expect.poll(async () => (await stageOf(page)).canvas).toBe('3456x1440');
  const wide = await stageOf(page);
  expect(wide.x).toBeCloseTo(192, 0);
  const colours = await page.evaluate(() => [
    getComputedStyle(document.querySelector('.pnx-viewport')!).backgroundColor,
    getComputedStyle(document.documentElement).getPropertyValue('--pnx-bg').trim(),
  ]);
  const probe = await page.evaluate((bg) => {
    const el = document.createElement('div');
    el.style.color = bg;
    document.body.append(el);
    const value = getComputedStyle(el).color;
    el.remove();
    return value;
  }, colours[1]!);
  expect(colours[0]).toBe(probe);
  // A fixed frame, chosen with --aspect 16:9, keeps its size and its bands.
  await page.setViewportSize({ width: 2200, height: 1100 });
  await page.goto(`${urls.fixed}#four-rules`);
  await expect.poll(async () => (await stageOf(page)).canvas).toBe('1920x1080');
  const frame = await stageOf(page);
  expect(frame.h).toBeCloseTo(1100, 0);
  expect(frame.w).toBeCloseTo(1955.6, 0);
  expect(frame.x).toBeCloseTo(122.2, 0);
});

test('the content of three layouts sits at most the inset from the edges', async ({ page }) => {
  await page.setViewportSize({ width: 1728, height: 1117 });
  const layouts = [
    { id: 'four-rules', parts: '.pnx-card' },
    { id: 'willpower-or-design', parts: '.pnx-side' },
    { id: 'right-size', parts: 'table' },
  ];
  for (const layout of layouts) {
    await page.goto(`${urls.fill}#${layout.id}`);
    const slide = page.locator('.pnx-slide.is-active');
    await expect(slide.locator(layout.parts).first()).toBeVisible();
    const free = await slide.evaluate((el, parts) => {
      const stage = el.getBoundingClientRect();
      const boxes = [...el.querySelectorAll(parts)].map((p) => p.getBoundingClientRect());
      const left = Math.min(...boxes.map((b) => b.left)) - stage.left;
      const right = stage.right - Math.max(...boxes.map((b) => b.right));
      const unit = stage.width / Number(getComputedStyle(el).getPropertyValue('--pnx-w'));
      const frame = el.querySelector('.pnx-frame');
      const inset = parseFloat(frame === null ? 'NaN' : getComputedStyle(frame).paddingLeft) * unit;
      return { left, right, inset };
    }, layout.parts);
    // The inset is 1.8 percent of the width, about 27 px in this window.
    expect(free.inset).toBeLessThan(1728 * 0.02);
    expect(free.left).toBeLessThanOrEqual(free.inset + 2);
    expect(free.right).toBeLessThanOrEqual(free.inset + 2);
  }
});

test('the speaker page previews a fill deck at its export size', async ({ page }) => {
  await page.setViewportSize({ width: 2200, height: 1100 });
  await page.goto(`${urls.notes}#four-rules`);
  const stage = page.locator('.pnx-preview-current .pnx-stage');
  await expect(stage).toBeVisible();
  const box = (await stage.boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(16 / 9, 2);
  await expect(page.locator('.pnx-preview-current .pnx-slide.is-active .pnx-card')).toHaveCount(4);
});
