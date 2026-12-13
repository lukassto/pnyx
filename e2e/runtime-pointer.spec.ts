import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Locator, type Page, expect, test } from '@playwright/test';
import { dismissHint, resetRow, setSwitch, settingRow, toastButton } from './helpers/speaker';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';

interface Pair {
  deck: Page;
  notes: Page;
  errors: string[];
}

async function open(ctx: BrowserContext, scheme: 'dark' | 'light' = 'dark'): Promise<Pair> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-ptr-')), { scheme });
  const errors: string[] = [];
  const deck = await ctx.newPage();
  const notes = await ctx.newPage();
  for (const p of [deck, notes]) p.on('pageerror', (e) => errors.push(e.message));
  await deck.goto(urls.deck);
  await notes.goto(urls.notes);
  await dismissHint(notes);
  return { deck, notes, errors };
}

const at = async (page: Page, fx: number, fy: number): Promise<{ x: number; y: number }> => {
  const box = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
};
const cur = (deck: Page) => deck.locator('.pnx-stage > .pnx-overlay .pnx-cur');
/** Find a setting by a search for its name and return its row. */
const row = async (notes: Page, id: string, query: string): Promise<Locator> => {
  if (!(await notes.locator('.pnx-ui-ovl.open .pnx-ui-modal.settings').isVisible()))
    await notes.keyboard.press(',');
  await notes.locator('.pnx-ui-modal.settings .pnx-ui-search input').fill(query);
  const r = settingRow(notes, id);
  await expect(r).toBeVisible();
  return r;
};

test.describe('the mirrored mouse pointer', () => {
  test('the pointer tool is on at start, the arrow follows the mouse, fades, hides on leave and takes no clicks', async ({ context }) => {
    const { deck, notes, errors } = await open(context);
    await expect(notes.locator('.pnx-ui-tool[data-tool="pointer"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(cur(deck)).not.toHaveClass(/is-on/);
    const p = await at(notes, 0.5, 0.5);
    await notes.mouse.move(p.x - 40, p.y - 40);
    await notes.mouse.move(p.x, p.y, { steps: 6 });
    await expect(cur(deck)).toHaveClass(/is-on/);
    const stage = (await deck.locator('.pnx-stage').boundingBox())!;
    await expect
      .poll(async () => {
        const b = (await cur(deck).boundingBox())!;
        return Math.abs(b.x - (stage.x + stage.width * 0.5)) < stage.width * 0.03;
      })
      .toBe(true);
    await expect(cur(deck)).toHaveCSS('pointer-events', 'none');
    // About 36 px (the large default) on a 1920 stage, so the arrow scales with the stage.
    const h = await cur(deck).evaluate((el) => parseFloat(getComputedStyle(el, '::before').height));
    const scale = await deck.locator('.pnx-viewport').evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--pnx-scale')));
    expect(Math.abs(h * scale - 36 * scale)).toBeLessThan(1.5);
    await expect(cur(deck)).not.toHaveClass(/is-on/, { timeout: 3500 });
    await notes.mouse.move(p.x + 5, p.y + 5);
    await expect(cur(deck)).toHaveClass(/is-on/);
    await notes.mouse.move(2, 2);
    await expect(cur(deck)).not.toHaveClass(/is-on/);
    // A click on the deck goes to the page under the arrow.
    await notes.mouse.move(p.x, p.y);
    const before = deck.url();
    await deck.keyboard.press('ArrowRight');
    await expect.poll(() => deck.url()).not.toBe(before);
    expect(errors).toEqual([]);
  });

  test('P switches the pointer off and on, and the arrow disappears with it', async ({ context }) => {
    const { deck, notes } = await open(context);
    const p = await at(notes, 0.4, 0.4);
    await notes.mouse.move(p.x, p.y, { steps: 3 });
    await expect(cur(deck)).toHaveClass(/is-on/);
    await notes.keyboard.press('p');
    await expect(cur(deck)).not.toHaveClass(/is-on/);
    await notes.mouse.move(p.x + 20, p.y + 20, { steps: 3 });
    await expect(cur(deck)).not.toHaveClass(/is-on/);
    await notes.keyboard.press('p');
    await notes.mouse.move(p.x, p.y, { steps: 3 });
    await expect(cur(deck)).toHaveClass(/is-on/);
  });

  test('style, colour and size from the settings reach the deck', async ({ context }) => {
    const { deck, notes } = await open(context);
    const html = deck.locator('html');
    await (await row(notes, 'pStyle', 'pointer')).getByRole('radio', { name: 'Ring', exact: true }).click();
    await (await row(notes, 'pSize', 'pointer')).getByRole('radio', { name: 'XL', exact: true }).click();
    await expect(html).toHaveAttribute('data-pointerstyle', 'ring');
    await expect(html).toHaveAttribute('data-pointersize', 'xl');
    await resetRow(await row(notes, 'pStyle', 'pointer'));
    await expect(html).toHaveAttribute('data-pointerstyle', 'arrow');
  });

  test('the marker colour shows on the deck, resets with undo and survives a reload', async ({ context }) => {
    const { deck, notes } = await open(context);
    await notes.keyboard.press('m');
    const p = await at(notes, 0.3, 0.4);
    await notes.mouse.click(p.x, p.y);
    const marker = await row(notes, 'markColor', 'marker');
    await marker.locator('.pnx-ui-colorbtn').click();
    await notes.locator('.pnx-ui-cpick .pnx-ui-hex').fill('#16a34a');
    await notes.locator('.pnx-ui-cpick .pnx-ui-hex').press('Enter');
    const pin = deck.locator('.pnx-stage > .pnx-overlay .pnx-mark-pin:not(.pnx-ghost)');
    await expect(pin).toHaveCSS('background-color', 'rgb(22, 163, 74)');
    await notes.reload();
    await dismissHint(notes);
    await expect(deck.locator('html')).toHaveAttribute('data-markcolor', '#16a34a');
    await resetRow(await row(notes, 'markColor', 'marker'));
    await expect(deck.locator('html')).toHaveAttribute('data-markcolor', 'magenta');
    await toastButton(notes).click();
    await expect(deck.locator('html')).toHaveAttribute('data-markcolor', '#16a34a');
  });
});

test.describe('marks in progress on the deck', () => {
  test('the growing box shows on the deck during a drag, Escape removes it and the setting hides it until commit', async ({ context }) => {
    const { deck, notes } = await open(context);
    await notes.keyboard.press('m');
    const box = deck.locator('.pnx-stage > .pnx-overlay .pnx-region');
    const ghost = deck.locator('.pnx-stage > .pnx-overlay .pnx-ghost');
    const a = await at(notes, 0.2, 0.3);
    const b = await at(notes, 0.6, 0.7);
    await notes.mouse.move(a.x, a.y);
    await notes.mouse.down();
    await expect(ghost).toBeVisible();
    await notes.mouse.move(b.x, b.y, { steps: 8 });
    await expect(box).toBeVisible();
    const dw = (await deck.locator('.pnx-stage').boundingBox())!.width;
    await expect.poll(async () => Math.abs(((await box.boundingBox())?.width ?? 0) - dw * 0.4)).toBeLessThan(dw * 0.03);
    await notes.keyboard.press('Escape');
    await expect(box).toBeHidden();
    await notes.mouse.up();
    await expect(deck.locator('.pnx-stage > .pnx-overlay .pnx-mark')).toHaveCount(0);

    await setSwitch(await row(notes, 'mirrorLive', 'while you draw'), 'Off');
    await notes.keyboard.press('Escape');
    await expect(notes.locator('.pnx-ui-ovl.open')).toHaveCount(0);
    const markTool = notes.locator('.pnx-ui-tool[data-tool="mark"]');
    if ((await markTool.getAttribute('aria-pressed')) !== 'true') await notes.keyboard.press('m');
    await expect(markTool).toHaveAttribute('aria-pressed', 'true');
    await notes.mouse.move(a.x, a.y);
    await notes.mouse.down();
    await notes.mouse.move(b.x, b.y, { steps: 8 });
    await settle(notes);
    await expect(box).toBeHidden();
    await notes.mouse.up();
    await expect(deck.locator('.pnx-stage > .pnx-overlay .pnx-mark-box')).toHaveCount(1);
  });
});
