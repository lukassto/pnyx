import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Page, chromium, expect, firefox, test, webkit } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';

// The deck page shows the slide only. The controls wait in the corner opposite the pnyx mark,
// which is the lower left corner with the default mark position.
const SIZE = { width: 1280, height: 720 };
const CORNER = { x: 24, y: SIZE.height - 24 };

async function open(ctx: BrowserContext, init?: () => void): Promise<Page> {
  const page = await ctx.newPage();
  await page.setViewportSize(SIZE);
  if (init) await page.addInitScript(init);
  await page.goto(writeFixture(mkdtempSync(join(tmpdir(), 'pnx-corner-'))).deck);
  await expect(page.locator('.pnx-slide.is-active')).toHaveCount(1);
  return page;
}

/** Text a person can see: in the window and with no transparent ancestor. */
const seen = (page: Page, text: string): Promise<boolean> =>
  page.evaluate((word) => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    for (let el = walker.nextNode() as HTMLElement | null; el; el = walker.nextNode() as HTMLElement | null) {
      if (el.children.length > 0) continue;
      if (!el.textContent.includes(word) && !(el.getAttribute('aria-label') ?? '').includes(word)) continue;
      let opacity = 1;
      for (let p: HTMLElement | null = el; p; p = p.parentElement) opacity *= Number(getComputedStyle(p).opacity);
      const r = el.getBoundingClientRect();
      if (opacity > 0.05 && r.width > 0 && r.bottom > 0 && r.top < innerHeight) return true;
    }
    return false;
  }, text);

const opacity = (page: Page, sel: string): Promise<number> =>
  page.locator(sel).evaluate((el) => Number(getComputedStyle(el).opacity));

const reveal = (page: Page) => expect(page.locator('html'));

test.describe('quiet deck controls', () => {
  test('at rest the page shows the slide only', async ({ context }) => {
    const page = await open(context);
    await reveal(page).toHaveAttribute('data-pnx-controls', 'corner');
    expect(await opacity(page, '.pnx-controls')).toBe(0);
    expect(await opacity(page, '.pnx-handle')).toBe(0);
    expect(await seen(page, 'Presenter')).toBe(false);
    expect(await seen(page, '1 / 7')).toBe(false);
    // The first slide fades in, so its title is checked once the fade has ended.
    await expect.poll(() => seen(page, 'Introduction to pnyx')).toBe(true);
    await page.mouse.move(640, 360);
    await page.waitForTimeout(100);
    expect(await seen(page, 'Presenter')).toBe(false);
  });

  test('a visit to the corner shows the handle, hovering it opens the controls, leaving hides them', async ({ context }) => {
    const page = await open(context);
    await page.mouse.move(CORNER.x, CORNER.y, { steps: 4 });
    await reveal(page).toHaveAttribute('data-pnx-reveal', 'handle');
    await expect.poll(() => opacity(page, '.pnx-handle')).toBeGreaterThan(0.2);
    expect(await opacity(page, '.pnx-handle')).toBeLessThan(0.8);
    expect(await seen(page, 'Presenter')).toBe(false);
    const box = (await page.locator('.pnx-handle').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await reveal(page).toHaveAttribute('data-pnx-reveal', 'open');
    await expect.poll(() => seen(page, 'Presenter')).toBe(true);
    await expect(page.locator('.pnx-counter')).toHaveText('1 / 7');
    await page.mouse.move(640, 300, { steps: 4 });
    await reveal(page).toHaveAttribute('data-pnx-reveal', 'hidden', { timeout: 6000 });
    await expect.poll(() => seen(page, 'Presenter')).toBe(false);
  });

  test('the controls stay while the pointer rests on them and work by click', async ({ context }) => {
    const page = await open(context);
    await page.mouse.move(CORNER.x, CORNER.y, { steps: 3 });
    const box = (await page.locator('.pnx-handle').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.getByRole('button', { name: 'Overview' }).hover();
    await page.waitForTimeout(3200);
    await reveal(page).toHaveAttribute('data-pnx-reveal', 'open');
    await page.getByRole('button', { name: 'Overview' }).click();
    await expect(page.locator('.pnx-overview')).toBeVisible();
  });

  test('Tab focus reveals the controls and leaving them hides them', async ({ context }) => {
    const page = await open(context);
    await page.keyboard.press('Tab');
    await reveal(page).toHaveAttribute('data-pnx-reveal', 'open');
    await expect.poll(() => seen(page, 'Presenter')).toBe(true);
    await page.keyboard.press('Shift+Tab');
    await reveal(page).toHaveAttribute('data-pnx-reveal', 'hidden', { timeout: 6000 });
  });

  test('keyboard shortcuts work while the controls are hidden', async ({ context }) => {
    const page = await open(context);
    await page.keyboard.press('PageDown');
    await page.keyboard.press('PageDown');
    await page.keyboard.press('PageDown');
    await page.keyboard.press('PageDown');
    await expect(page.locator('.pnx-counter')).toHaveText('2 / 7');
    await page.keyboard.press('g');
    await expect(page.locator('.pnx-overview')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.pnx-overview')).toBeHidden();
    await page.keyboard.press('?');
    await expect(page.locator('.pnx-help')).toBeVisible();
    await expect(page.locator('.pnx-help')).toContainText('lower corner');
    await page.keyboard.press('Escape');
    expect(await seen(page, 'Presenter')).toBe(false);
    await page.keyboard.press('v');
    await page.waitForURL(/notes\.html\?.*mode=/);
  });

  test('a plain screenshot at rest has no control pixels', async ({ context }) => {
    const page = await open(context);
    await page.mouse.move(640, 360);
    await settle(page);
    const rest = await page.screenshot({ animations: 'disabled' });
    await page.addStyleTag({ content: '.pnx-controls, .pnx-handle { display: none !important; }' });
    await settle(page);
    const hidden = await page.screenshot({ animations: 'disabled' });
    expect(rest.equals(hidden)).toBe(true);
    await page.addStyleTag({ content: '.pnx-controls, .pnx-handle { display: flex !important; }' });
    await page.evaluate(() => document.documentElement.setAttribute('data-pnx-reveal', 'open'));
    await page.waitForTimeout(600);
    expect((await page.screenshot({ animations: 'disabled' })).equals(hidden)).toBe(false);
  });

  test('"always shown" keeps the controls visible and printing never shows them', async ({ context }) => {
    const page = await open(context, () => localStorage.setItem('pnyx:chrome-hide', 'never'));
    await reveal(page).toHaveAttribute('data-pnx-controls', 'always');
    expect(await seen(page, 'Presenter')).toBe(true);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.pnx-chrome')).toBeHidden();
    const quiet = await open(context);
    await quiet.mouse.move(CORNER.x, CORNER.y, { steps: 3 });
    await quiet.emulateMedia({ media: 'print' });
    await expect(quiet.locator('.pnx-chrome')).toBeHidden();
  });

  test('"after 2 s" keeps the movement behaviour: shown on movement, hidden after the rest', async ({ context }) => {
    const page = await open(context, () => localStorage.setItem('pnyx:chrome-hide', '2'));
    await reveal(page).toHaveAttribute('data-pnx-controls', 'idle');
    await page.mouse.move(600, 300, { steps: 3 });
    expect(await seen(page, 'Presenter')).toBe(true);
    await expect.poll(() => seen(page, 'Presenter'), { timeout: 6000 }).toBe(false);
  });

  test('a touch tap on the corner toggles the controls and does not turn the slide', async ({ browser }) => {
    const ctx = await browser.newContext({ hasTouch: true, viewport: SIZE });
    const page = await open(ctx);
    await page.touchscreen.tap(CORNER.x, CORNER.y);
    await reveal(page).toHaveAttribute('data-pnx-reveal', 'open');
    await expect.poll(() => seen(page, 'Presenter')).toBe(true);
    await page.touchscreen.tap(CORNER.x, CORNER.y - 40);
    await reveal(page).toHaveAttribute('data-pnx-reveal', 'hidden');
    await expect(page.locator('.pnx-counter')).toHaveText('1 / 7');
    await ctx.close();
  });
});

// The same reveal in every installed engine. Needs `playwright install firefox webkit`.
for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  test(`the corner reveal works in ${name}`, async () => {
    test.skip(!process.env.PNYX_MATRIX, 'set PNYX_MATRIX=1 to run the engine matrix');
    const browser = await engine.launch();
    const page = await open(await browser.newContext());
    expect(await seen(page, 'Presenter')).toBe(false);
    await page.mouse.move(CORNER.x, CORNER.y, { steps: 4 });
    await reveal(page).toHaveAttribute('data-pnx-reveal', 'handle');
    const box = (await page.locator('.pnx-handle').boundingBox())!;
    // A person keeps moving, which also gives every engine a fresh hit test on the handle.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 3 });
    await expect.poll(() => seen(page, 'Presenter')).toBe(true);
    await page.mouse.move(640, 300, { steps: 4 });
    await expect.poll(() => seen(page, 'Presenter'), { timeout: 6000 }).toBe(false);
    // Safari skips buttons with Tab unless the system setting for full keyboard access is on.
    if (name !== 'webkit') {
      await page.keyboard.press('Tab');
      await expect.poll(() => seen(page, 'Presenter')).toBe(true);
    }
    await browser.close();
  });
}
