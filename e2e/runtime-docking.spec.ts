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
    const tab = (p: string): boolean =>
      vis(`.pnx-dframe-tab[data-drag-panel="${p}"]`) || vis(`.pnx-tab[data-drag-panel="${p}"]`);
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
  const chips = page.locator('.pnx-section-chip');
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

test('the slide keeps filling its panel when other panels are minimised and restored', async ({
  page,
}) => {
  await open(page);
  for (const name of ['Minimise Next slide', 'Minimise Notes', 'Minimise Slide list']) {
    await page.getByRole('button', { name }).click();
    await settle(page);
    await fills(page);
  }
  await page.keyboard.press('s');
  await settle(page);
  await fills(page);
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Restore all panels' }).click();
  await settle(page);
  await fills(page);
  expect(await shown(page)).toEqual(ALL);
});

test('the icons of the bar have a contrast of at least 3:1 in every skin, light and dark', async ({
  page,
}) => {
  await open(page);
  for (const [skin, scheme] of [
    ['calm', 'dark'],
    ['calm', 'light'],
    ['studio', 'auto'],
    ['contrast', 'auto'],
  ] as const) {
    await page.evaluate(
      ({ k, s }) => {
        localStorage.setItem('pnyx:skin', k);
        localStorage.setItem('pnyx:chrome-scheme', s);
        window.dispatchEvent(new StorageEvent('storage', { key: null }));
      },
      { k: skin, s: scheme },
    );
    // Colours ease into the new skin; measure once every transition has ended.
    await page.waitForFunction(
      () => document.getAnimations().filter((a) => a instanceof CSSTransition).length === 0,
    );
    // Colours read back as pixels, so any colour syntax of a skin works.
    const ratios = await page.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d')!;
      const rgb = (col: string): number[] => {
        c.clearRect(0, 0, 1, 1);
        c.fillStyle = col;
        c.fillRect(0, 0, 1, 1);
        return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
      };
      const lum = (v: number[]): number => {
        const [r, g, b] = v.map((x) => {
          const y = x / 255;
          return y <= 0.03928 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const contrast = (a: string, b: string): number => {
        const [l1, l2] = [lum(rgb(a)), lum(rgb(b))].sort((x, y) => y - x);
        return (l1! + 0.05) / (l2! + 0.05);
      };
      const bar = getComputedStyle(document.querySelector('.pnx-bar')!).backgroundColor;
      return [...document.querySelectorAll<HTMLElement>('.pnx-bar .pnx-ib')]
        .filter((b) => b.offsetParent !== null && getComputedStyle(b).visibility !== 'hidden')
        .map((b) => ({
          r: contrast(getComputedStyle(b).color, bar),
          what: `${b.getAttribute('aria-label')} ${getComputedStyle(b).color} on ${bar}`,
        }));
    });
    expect(ratios.length, skin).toBeGreaterThan(2);
    for (const { r, what } of ratios) expect(r, `${skin} ${scheme}: ${what}`).toBeGreaterThanOrEqual(3);
  }
});

test('every control of the settings drawer does what it says and answers', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const drawer = page.locator('.pnx-drawer');
  await drawer.locator('details').evaluateAll((all) => all.forEach((d) => d.setAttribute('open', '')));
  const rows = drawer.locator('.pnx-srow[data-ids]');
  const n = await rows.count();
  let changed = 0;
  for (let i = 0; i < n; i++) {
    const row = rows.nth(i);
    const ids = (await row.getAttribute('data-ids')) ?? '';
    // The arrangement, the view and the appearance rows rearrange the page; their own tests cover them.
    if (/layout|startView|scheme|skin|font|duration|theme|splitX|splitY/.test(ids)) continue;
    const toggle = row.getByRole('switch');
    const other = row.locator('.pnx-seg:not(.is-on), .pnx-swatch:not(.is-on)').first();
    if ((await toggle.count()) > 0) await toggle.click();
    else if ((await other.count()) > 0) await other.click();
    else continue;
    await expect(row, ids).toHaveAttribute('data-changed', '');
    await row.locator('.pnx-reset').click();
    await expect(row, ids).not.toHaveAttribute('data-changed');
    await expect(page.locator('.pnx-toast').last()).toContainText('reset', { ignoreCase: true });
    changed++;
  }
  expect(changed).toBeGreaterThan(20);
  await drawer.getByRole('button', { name: 'Replay hints' }).click();
  await expect(page.locator('.pnx-toast').last()).toBeVisible();
  await drawer.getByRole('button', { name: 'Reset all' }).click();
  await expect(page.locator('.pnx-toast').last()).toBeVisible();
  await drawer.getByRole('button', { name: 'Keyboard shortcuts' }).click();
  await expect(page.locator('.pnx-sheet')).toBeVisible();
});

test('the palette runs the commands of every group and each one answers', async ({ page }) => {
  await open(page);
  const run = async (query: string): Promise<void> => {
    await expect(page.locator('.pnx-palette')).toBeHidden();
    await page.getByRole('button', { name: 'Commands', exact: true }).click();
    await page.locator('.pnx-palette-input').fill(query);
    await expect(page.locator('.pnx-palette-item').first()).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('.pnx-palette')).toBeHidden();
  };
  const cases: [string, () => Promise<void>][] = [
    ['Mark', () => expect(page.locator('html')).toHaveAttribute('data-pnx-layout', 'mark')],
    ['Swap the sides', () => expect(page.locator('.pnx-toast').last()).toContainText('Preview on')],
    ['Minimise Notes', () => expect(page.locator('.pnx-dframe.is-min')).toHaveCount(1)],
    ['Restore all panels', () => expect(page.locator('.pnx-dframe.is-min')).toHaveCount(0)],
    ['Show or hide Next slide', () => expect(page.locator('.pnx-toast').last()).toContainText('hidden')],
    ['Pen', () => expect(page.locator('.pnx-tools')).toHaveAttribute('data-tool', 'pen')],
    ['Larger notes', () => expect(page.locator('.pnx-toast').last()).toBeVisible()],
    ['Start, pause or resume', () => expect(page.locator('.pnx-timers')).not.toHaveClass(/is-ready/)],
    ['Box outline: Bold', () => expect(page.locator('.pnx-toast').last()).toContainText('Bold')],
    ['Keyboard help', () => expect(page.locator('.pnx-sheet')).toBeVisible()],
  ];
  for (const [query, check] of cases) {
    await test.step(query, () => run(query));
    await check();
    // Closes what the command opened (the cheat sheet) and puts down a tool.
    await page.keyboard.press('Escape');
  }
});
