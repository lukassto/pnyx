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

/** Restore all panels from the Panels tab of the Layout window. */
async function restoreAll(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await page.locator('.pnx-layouts').getByRole('tab', { name: 'Panels' }).click();
  await page.locator('.pnx-layouts').getByRole('button', { name: 'Restore all panels' }).click();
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
  await drag(page, '.pnx-tools .pnx-grip', (b) => [b.x + b.width / 2, b.y + 60], current);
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
  await restoreAll(page);
  await expect(page.locator('.pnx-dframe.is-min')).toHaveCount(0);
  expect(await shown(page)).toEqual(ALL);
  expect(before).toBeNull();
});

for (const width of [1280, 1440]) {
  test(`every tab of the settings is reachable and shows its settings at ${width} px`, async ({
    page,
  }) => {
    await open(page);
    await page.setViewportSize({ width, height: width === 1280 ? 720 : 900 });
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    const modal = page.locator('.pnx-settings');
    const box = (await modal.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    const tabs = modal.getByRole('tab');
    const count = await tabs.count();
    expect(count).toBeGreaterThan(6);
    for (let i = 0; i < count; i++) {
      const tab = tabs.nth(i);
      // Every tab is inside the modal, so none is cut off.
      const t = (await tab.boundingBox())!;
      expect(t.y + t.height).toBeLessThanOrEqual(box.y + box.height);
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator(`#${await tab.getAttribute('aria-controls')}`)).toBeVisible();
    }
    // The arrow keys move between tabs, and the search reaches across them.
    await tabs.first().click();
    await page.keyboard.press('ArrowDown');
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await page.locator('.pnx-drawer-search').fill('progress bar');
    await expect(modal.locator('.pnx-srow:visible')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
  });
}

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
  await restoreAll(page);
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
  const drawer = page.locator('.pnx-settings');
  await drawer.locator('details').evaluateAll((all) => all.forEach((d) => d.setAttribute('open', '')));
  let changed = 0;
  const tabs = drawer.getByRole('tab');
  for (let k = 0; k < (await tabs.count()); k++) {
    await tabs.nth(k).click();
    const rows = drawer.locator('.pnx-srow[data-ids]:visible');
    const n = await rows.count();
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

test('the tools dock as a tab next to the current slide when dropped on its tab bar', async ({
  page,
}) => {
  await open(page);
  const bar = '.pnx-dframe[data-pnx-area^="current"] .pnx-dframe-head';
  await drag(page, '.pnx-tools .pnx-grip', (b) => [b.x + b.width - 60, b.y + b.height / 2], bar);
  await expect(page.locator('.pnx-toast')).toContainText('Drawing tools moved');
  const tabs = page.locator('.pnx-dframe[data-pnx-area="current tools"] .pnx-dframe-tab');
  await expect(tabs).toHaveText(['Current slide', 'Drawing tools']);
  await tabs.nth(1).click();
  await expect(page.locator('.pnx-tools')).toBeVisible();
  await tabs.nth(0).click();
  await fills(page);
  expect(await shown(page)).toEqual(ALL);
});

test('the preview shows the laser and the arrow as the audience sees them, and the deck gets them', async ({
  context,
}) => {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-echo-')));
  const deck = await context.newPage();
  const notes = await context.newPage();
  await notes.setViewportSize({ width: 1440, height: 900 });
  await deck.goto(urls.deck);
  await notes.goto(urls.notes);
  await notes.getByRole('button', { name: 'Got it' }).click();
  await expect(notes.locator('.pnx-status')).toHaveAttribute('data-status', 'synced');
  const stage = (await notes.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  await notes.keyboard.press('l');
  await notes.mouse.move(stage.x + stage.width * 0.3, stage.y + stage.height * 0.4);
  await notes.mouse.move(stage.x + stage.width * 0.5, stage.y + stage.height * 0.5, { steps: 6 });
  await expect(notes.locator('.pnx-preview-current .pnx-laser')).toHaveClass(/is-on/);
  await expect(deck.locator('.pnx-stage > .pnx-overlay .pnx-laser')).toHaveClass(/is-on/);
  await notes.keyboard.press('p');
  await notes.mouse.move(stage.x + stage.width * 0.6, stage.y + stage.height * 0.6, { steps: 6 });
  await expect(notes.locator('.pnx-preview-current .pnx-cur')).toHaveClass(/is-on/);
  await expect(deck.locator('.pnx-stage > .pnx-overlay .pnx-cur')).toHaveClass(/is-on/);
});

test('the Layout window applies a preset, saves, renames and deletes my layout', async ({ page }) => {
  await open(page);
  const modal = page.locator('.pnx-layouts');
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await modal.locator('.pnx-lpreset[data-layout="balanced"]').click();
  await expect(modal).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-pnx-layout', 'balanced');
  await page.keyboard.press('Shift+L');
  await expect(modal).toBeVisible();
  await modal.getByRole('tab', { name: 'My layouts' }).click();
  await modal.getByRole('textbox', { name: 'Save current as' }).fill('Lectern');
  await modal.getByRole('button', { name: 'Save current as' }).click();
  await expect(modal.locator('.pnx-lmine .pnx-lname')).toHaveText(['Lectern']);
  await modal.locator('.pnx-lmine').getByRole('button', { name: 'Rename' }).click();
  const edit = modal.locator('.pnx-lname-edit');
  await edit.fill('Big room');
  await edit.press('Enter');
  await expect(modal.locator('.pnx-lmine .pnx-lname')).toHaveText(['Big room']);
  const stored = await page.evaluate(() => localStorage.getItem('pnyx:my-layouts-v1'));
  expect(stored).toContain('"v":1');
  expect(stored).toContain('Big room');
  await modal.locator('.pnx-lmine').getByRole('button', { name: 'Delete' }).click();
  await expect(modal.locator('.pnx-lmine')).toHaveCount(0);
  await page.locator('.pnx-toast-action').click();
  await expect(modal.locator('.pnx-lmine .pnx-lname')).toHaveText(['Big room']);
});
