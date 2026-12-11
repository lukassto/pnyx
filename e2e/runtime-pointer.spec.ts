import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Page, expect, test } from '@playwright/test';
import { setSwitch, showTab } from './helpers/speaker';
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
  await notes.getByRole('button', { name: 'Got it' }).click();
  return { deck, notes, errors };
}

const at = async (page: Page, fx: number, fy: number): Promise<{ x: number; y: number }> => {
  const box = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
};
const cur = (deck: Page) => deck.locator('.pnx-stage > .pnx-overlay .pnx-cur');
const settings = async (notes: Page): Promise<void> => {
  await notes.getByRole('button', { name: 'Settings' }).click();
};

test.describe('the mirrored mouse pointer', () => {
  test('the pointer tool is on at start, the arrow follows the mouse, fades, hides on leave and takes no clicks', async ({ context }) => {
    const { deck, notes, errors } = await open(context);
    await expect(notes.locator('.pnx-tool[data-tool="pointer"]')).toHaveClass(/is-on/);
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

  test('style, colour and size from the settings reach the deck, and the Projector profile changes several at once', async ({ context }) => {
    const { deck, notes } = await open(context);
    await settings(notes);
    await showTab(notes, 'Pointer');
    await notes.locator('.pnx-srow', { hasText: 'Style' }).getByRole('button', { name: 'Ring' }).click();
    await notes.locator('.pnx-ssection:has(h3:text-is("Pointer")) .pnx-srow', { hasText: 'Size' }).getByRole('button', { name: 'Extra large' }).click();
    const html = deck.locator('html');
    await expect(html).toHaveAttribute('data-pointerstyle', 'ring');
    await expect(html).toHaveAttribute('data-pointersize', 'xl');
    await notes.getByRole('button', { name: 'Laptop' }).click();
    await expect(html).toHaveAttribute('data-pointerstyle', 'arrow');
    await notes.getByRole('button', { name: 'Projector' }).click();
    await expect(html).toHaveAttribute('data-pointersize', 'xl');
    await expect(html).toHaveAttribute('data-boxwidth', 'bold');
    await expect(notes.getByRole('button', { name: 'Projector' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('the marker colour shows on the deck, resets with undo and survives a reload', async ({ context }) => {
    const { deck, notes } = await open(context);
    await notes.keyboard.press('m');
    const p = await at(notes, 0.3, 0.4);
    await notes.mouse.click(p.x, p.y);
    await settings(notes);
    await notes.locator('.pnx-swatch[data-v="blue"]').click();
    const pin = deck.locator('.pnx-stage > .pnx-overlay .pnx-mark-pin:not(.pnx-ghost)');
    await expect(pin).toHaveCSS('background-color', 'rgb(37, 99, 235)');
    await notes.locator('.pnx-hex').fill('#16a34a');
    await notes.locator('.pnx-hex').press('Enter');
    await notes.locator('.pnx-hex').blur();
    await expect(pin).toHaveCSS('background-color', 'rgb(22, 163, 74)');
    await notes.reload();
    await expect(notes.locator('html')).toHaveAttribute('data-markcolor', '#16a34a');
    await settings(notes);
    await notes.getByRole('button', { name: 'Reset all' }).click();
    await expect(deck.locator('html')).toHaveAttribute('data-markcolor', 'magenta');
    await notes.locator('.pnx-toast-action').click();
    await expect(deck.locator('html')).toHaveAttribute('data-markcolor', '#16a34a');
  });

  test('export saves a .pnyx file and importing it brings the settings back, bad files are refused', async ({ context }, info) => {
    const { deck, notes } = await open(context);
    await settings(notes);
    await notes.locator('.pnx-srow', { hasText: 'Box outline' }).getByRole('button', { name: 'Bold' }).click();
    await showTab(notes, 'Sync and files');
    await notes.locator('.pnx-files > summary').click();
    const [download] = await Promise.all([
      notes.waitForEvent('download'),
      notes.getByRole('button', { name: 'Export settings' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('pnyx-settings.pnyx');
    const file = info.outputPath('pnyx-settings.pnyx');
    await download.saveAs(file);
    const text = readFileSync(file, 'utf8');
    expect(text.endsWith('}\n')).toBe(true);
    expect(JSON.parse(text)).toMatchObject({ pnyx: 'settings', v: 1, values: { boxWidth: 'bold' } });
    await notes.getByRole('button', { name: 'Laptop' }).click();
    await expect(deck.locator('html')).toHaveAttribute('data-boxwidth', 'normal');
    await notes.locator('.pnx-settings input[type="file"]').setInputFiles(file);
    await expect(deck.locator('html')).toHaveAttribute('data-boxwidth', 'bold');
    await expect(notes.locator('.pnx-toast')).toContainText('Settings imported');
    await notes.locator('.pnx-paste').fill('{"pnyx":"settings","v":2,"profile":"laptop","values":{}}');
    await notes.getByRole('button', { name: 'Apply text' }).click();
    await expect(notes.locator('.pnx-toast')).toContainText('newer pnyx');
    await notes.locator('.pnx-paste').fill(JSON.stringify({ pnyx: 'settings', v: 1, profile: 'custom', values: { markColor: 'javascript:1' } }));
    await notes.getByRole('button', { name: 'Apply text' }).click();
    await expect(notes.locator('.pnx-toast')).toContainText('"markColor"');
    await expect(deck.locator('html')).toHaveAttribute('data-boxwidth', 'bold');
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

    await notes.keyboard.press('m');
    await settings(notes);
    await notes.locator('.pnx-settings details').first().evaluate((d) => d.setAttribute('open', ''));
    const row = notes.locator('.pnx-srow', { hasText: 'Show marks while drawing on the deck' });
    await setSwitch(row, 'Off');
    await notes.keyboard.press('Escape');
    await notes.mouse.move(a.x, a.y);
    await notes.mouse.down();
    await notes.mouse.move(b.x, b.y, { steps: 8 });
    await settle(notes);
    await expect(box).toBeHidden();
    await notes.mouse.up();
    await expect(deck.locator('.pnx-stage > .pnx-overlay .pnx-mark-box')).toHaveCount(1);
  });
});
