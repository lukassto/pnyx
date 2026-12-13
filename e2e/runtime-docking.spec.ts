import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';
import { dismissHint, lastToast, runCommand, toastButton } from './helpers/speaker';

async function open(page: Page, width = 1440, height = 900): Promise<void> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-docking-')));
  await page.setViewportSize({ width, height });
  await page.goto(urls.notes);
  await dismissHint(page);
  await settle(page);
}

/** The panels in the work area that the page shows. */
const shown = (page: Page): Promise<string[]> =>
  page.$$eval('.pnx-ui-work .pnx-ui-panel', (all) =>
    all
      .filter((p) => {
        const r = p.getBoundingClientRect();
        return r.width > 4 && r.height > 4;
      })
      .map((p) => (p as HTMLElement).dataset.p ?? ''),
  );

/** The slide fills its panel: one side of the stage is at least 90 percent of the same side of the panel body. */
async function fills(page: Page): Promise<void> {
  const s = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  const b = (await page.locator('.pnx-ui-panel.cur .pnx-ui-stagebox').boundingBox())!;
  expect(Math.max(s.width / b.width, s.height / b.height)).toBeGreaterThan(0.9);
}

for (const [width, height] of [
  [1280, 720],
  [1440, 900],
] as const) {
  test(`every tab of the settings is reachable and shows its settings at ${width} px`, async ({
    page,
  }) => {
    await open(page, width, height);
    await page.keyboard.press(',');
    const modal = page.locator('.pnx-ui-ovl.open .pnx-ui-modal.settings');
    const box = (await modal.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    const tabs = modal.locator('.pnx-ui-snav .pnx-ui-navb');
    const count = await tabs.count();
    expect(count).toBeGreaterThan(5);
    for (let i = 0; i < count; i++) {
      const tab = tabs.nth(i);
      const t = (await tab.boundingBox())!;
      expect(t.y + t.height).toBeLessThanOrEqual(box.y + box.height);
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      // The tab shows its name and the number of changed settings.
      const name = await tab.evaluate((b) =>
        [...b.childNodes]
          .filter((n) => n.nodeType === Node.TEXT_NODE)
          .map((n) => n.textContent)
          .join('')
          .trim(),
      );
      await expect(modal.locator('.pnx-ui-shead h2')).toHaveText(name);
    }
    await modal.locator('.pnx-ui-search input').fill('progress bar');
    await expect(modal.locator('.pnx-ui-srowset')).toHaveCount(1);
    // Escape clears the search first, and closes the dialog when the search is empty.
    await page.keyboard.press('Escape');
    await expect(modal.locator('.pnx-ui-search input')).toHaveValue('');
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
  });
}

test('the slide keeps filling its panel when other panels are minimised and restored', async ({
  page,
}) => {
  await open(page);
  await fills(page);
  for (const p of ['next', 'slides']) {
    // A narrow panel keeps Minimise in the menu of its head.
    const head = page.locator(`.pnx-ui-panel.${p} > .ph`);
    const min = head.locator('[data-act="min"]');
    if (await min.isVisible()) await min.click();
    else {
      await head.locator('[data-act="ovf"]').click();
      await page.locator('.pnx-ui-pop.in button', { hasText: 'Minimise' }).click();
    }
    await settle(page);
    await fills(page);
  }
  await runCommand(page, 'Restore all panels');
  await settle(page);
  await fills(page);
  expect(await shown(page)).toEqual(expect.arrayContaining(['current', 'notes', 'next', 'slides']));
});

test('the icons of the bar have a contrast of at least 3:1 in every theme', async ({ page }) => {
  await open(page);
  for (const theme of ['Graphite', 'Paper (light)', 'Midnight']) {
    await runCommand(page, `Theme: ${theme}`);
    // Colours ease into the new theme; measure once every transition has ended.
    await page.waitForFunction(
      () => document.getAnimations().filter((a) => a instanceof CSSTransition).length === 0,
    );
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
      // The bar is glass over the page: its colour is the page colour under it.
      const bg = getComputedStyle(document.querySelector('.pnx-ui-app')!).backgroundColor;
      return [...document.querySelectorAll<HTMLElement>('.pnx-ui-bar .pnx-ui-ibtn')]
        .filter((b) => b.offsetParent !== null && getComputedStyle(b).visibility !== 'hidden')
        .map((b) => ({
          r: contrast(getComputedStyle(b).color, bg),
          what: `${b.dataset.tip ?? b.dataset.bid ?? ''} ${getComputedStyle(b).color} on ${bg}`,
        }));
    });
    expect(ratios.length, theme).toBeGreaterThan(2);
    for (const { r, what } of ratios) expect(r, `${theme}: ${what}`).toBeGreaterThanOrEqual(3);
  }
});

test('the palette runs commands of several groups and each one answers', async ({ page }) => {
  await open(page);
  const cases: [string, () => Promise<void>][] = [
    ['Layout: Mark', () => expect(page.locator('.pnx-ui-laychip')).toHaveAttribute('data-tip', /Mark/)],
    ['Next slide', () => expect(page.locator('.pnx-ui-counter')).toHaveText(/^2\s*\/\s*7$/)],
    ['Pen', () => expect(page.locator('.pnx-preview-current')).toHaveAttribute('data-tool', 'pen')],
    ['Start or pause timer', () => expect(page.locator('.pnx-ui-timer')).toHaveAttribute('data-run', 'run')],
    ['Theme: Midnight', () => expect(page.locator('html')).toHaveAttribute('data-pnx-ui-theme', 'midnight')],
    ['Keyboard shortcuts', () => expect(page.locator('.pnx-ui-ovl.open .pnx-ui-modal.help')).toBeVisible()],
  ];
  for (const [query, check] of cases) {
    await test.step(query, () => runCommand(page, query));
    await check();
    await page.keyboard.press('Escape');
  }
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
  await dismissHint(notes);
  await expect(notes.locator('.pnx-ui-app')).toHaveAttribute('data-link', 'on');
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

test('the Layout window applies a built-in layout, and the change can be undone', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Shift+Alt+L');
  const modal = page.locator('.pnx-ui-ovl.open .pnx-ui-modal.layouts');
  await expect(modal).toBeVisible();
  await modal.locator('.pnx-ui-lc2[data-key="p:balanced"]').click();
  await expect(page.locator('.pnx-ui-laychip')).toHaveAttribute('data-tip', /Balanced/);
  await expect(lastToast(page)).toContainText('Balanced');
  await toastButton(page).click();
  await expect(page.locator('.pnx-ui-laychip')).toHaveAttribute('data-tip', /Notes first/);
});
