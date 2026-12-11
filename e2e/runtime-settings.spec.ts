import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Locator, type Page, expect, test } from '@playwright/test';
import { setSwitch, showTab } from './helpers/speaker';
import { writeFixture } from './helpers/runtime-fixture';

interface Pair {
  deck: Page;
  notes: Page;
  urls: { deck: string; notes: string };
}

async function open(ctx: BrowserContext): Promise<Pair> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-set-')), { scheme: 'light' });
  const deck = await ctx.newPage();
  const notes = await ctx.newPage();
  await deck.goto(urls.deck);
  await notes.goto(urls.notes);
  await notes.getByRole('button', { name: 'Got it' }).click();
  return { deck, notes, urls };
}

const at = async (page: Page, fx: number, fy: number): Promise<{ x: number; y: number }> => {
  const box = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
};
const panel = async (notes: Page): Promise<void> => {
  if (!(await notes.locator('.pnx-settings').isVisible()))
    await notes.getByRole('button', { name: 'Settings' }).click();
  await notes
    .locator('.pnx-settings details')
    .evaluateAll((all) => all.forEach((d) => d.setAttribute('open', '')));
};
const row = (notes: Page, section: string, label: string): Locator =>
  notes
    .locator('.pnx-ssection', { has: notes.locator('h3', { hasText: section }) })
    .locator('.pnx-srow', { hasText: label })
    .first();
const pick = async (notes: Page, section: string, label: string, value: string): Promise<void> => {
  await panel(notes);
  await showTab(notes, section);
  const at = row(notes, section, label);
  // An on and off setting is a switch; every other one is a group of buttons.
  if ((value === 'On' || value === 'Off') && (await at.getByRole('switch').count()) > 0)
    return setSwitch(at, value);
  await at.getByRole('button', { name: value, exact: true }).click();
};
const stroke = async (notes: Page): Promise<void> => {
  const a = await at(notes, 0.2, 0.5);
  const b = await at(notes, 0.7, 0.5);
  await notes.mouse.move(a.x, a.y);
  await notes.mouse.down();
  for (let i = 1; i <= 10; i++)
    await notes.mouse.move(a.x + ((b.x - a.x) * i) / 10, a.y + (i % 2 ? 6 : -6));
  await notes.mouse.up();
};

test.describe('more settings', () => {
  test('laser colour and size reach the deck', async ({ context }) => {
    const { deck, notes } = await open(context);
    await panel(notes);
    await showTab(notes, 'Laser');
    await row(notes, 'Laser', 'Colour').getByLabel('bad').click();
    await pick(notes, 'Laser', 'Size', 'Large');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('l');
    const p = await at(notes, 0.5, 0.5);
    await notes.mouse.move(p.x, p.y);
    await notes.mouse.move(p.x + 5, p.y + 5);
    const dot = deck.locator('.pnx-stage > .pnx-overlay .pnx-laser');
    await expect(dot).toHaveClass(/is-on/);
    await expect(dot).toHaveCSS('background-color', 'rgb(220, 38, 38)');
    await expect(deck.locator('html')).toHaveCSS('--pnx-laser-s', '44');
  });

  test('strong pen smoothing keeps strokes whole', async ({ context }) => {
    const { deck, notes } = await open(context);
    await pick(notes, 'Pen and highlighter', 'Smoothing', 'Strong');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('d');
    await stroke(notes);
    const path = deck.locator('.pnx-stage > .pnx-overlay .pnx-stroke');
    await expect(path).toHaveCount(1);
    expect(await path.getAttribute('d')).toMatch(/^M[\d.]+ [\d.]+(Q|L)/);
  });

  test('marks fade on the deck and stay in the list', async ({ context }) => {
    const { deck, notes } = await open(context);
    await pick(notes, 'Marks', '5 s', '5 s');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('m');
    const p = await at(notes, 0.3, 0.4);
    await notes.mouse.click(p.x, p.y);
    const mark = deck.locator('.pnx-stage > .pnx-overlay .pnx-mark');
    await expect(mark).toHaveCount(1);
    await expect(mark).toHaveCount(0, { timeout: 8000 });
    await expect(notes.locator('.pnx-preview-current .pnx-mark')).toHaveCount(1);
  });

  test('marks leave the deck when the slide changes, if asked', async ({ context }) => {
    const { deck, notes } = await open(context);
    await pick(notes, 'Marks', 'Clear marks on slide change', 'On');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('m');
    const p = await at(notes, 0.3, 0.4);
    await notes.mouse.click(p.x, p.y);
    const mark = deck.locator('.pnx-stage > .pnx-overlay .pnx-mark');
    await expect(mark).toHaveCount(1);
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowLeft');
    await notes.keyboard.press('ArrowLeft');
    await notes.keyboard.press('ArrowLeft');
    await notes.keyboard.press('ArrowLeft');
    await expect(deck.locator('.pnx-counter')).toHaveText('1 / 7');
    await expect(mark).toHaveCount(0);
    await expect(notes.locator('.pnx-preview-current .pnx-mark')).toHaveCount(1);
  });

  test('the start view is used when the address has no mode', async ({ context }) => {
    const { urls, notes } = await open(context);
    await pick(notes, 'Presenter', 'Start view', 'Split');
    const page = await context.newPage();
    await page.goto(urls.deck);
    await expect(page).toHaveURL(/notes\.html\?mode=split/);
    await expect(page.locator('.pnx-speaker')).toHaveAttribute('data-view', 'split');
    await page.goto(urls.deck + '?mode=deck');
    await expect(page.locator('.pnx-counter')).toBeVisible();
  });

  test('progress bar and counter switch off on the deck', async ({ context }) => {
    const { deck, notes } = await open(context);
    await expect(deck.locator('.pnx-progress')).toBeVisible();
    await pick(notes, 'Deck', 'Progress bar', 'Off');
    await pick(notes, 'Deck', 'Slide counter', 'Off');
    await expect(deck.locator('.pnx-progress')).toBeHidden();
    await expect(deck.locator('.pnx-counter')).toBeHidden();
    await row(notes, 'Deck', 'Slide counter').getByRole('button', { name: /Reset/ }).click();
    await expect(deck.locator('.pnx-counter')).toBeVisible();
  });

  test('density and colour scheme apply to the speaker page', async ({ context }) => {
    const { notes } = await open(context);
    const bar = notes.locator('.pnx-bar');
    const before = (await bar.boundingBox())!.height;
    await pick(notes, 'Presenter', 'Density', 'Compact');
    await expect.poll(async () => (await bar.boundingBox())!.height).toBeLessThan(before);
    await pick(notes, 'Presenter', 'Appearance', 'Dark');
    await expect(notes.locator('html')).toHaveAttribute('data-pnx-chrome', 'dark');
    await expect(notes.locator('.pnx-speaker')).toHaveCSS('background-color', 'rgb(15, 17, 20)');
    await pick(notes, 'Layout', 'Next slide preview', 'Off');
    await expect(notes.locator('.pnx-next-wrap')).toBeHidden();
  });

  test('a profile changes the deck, and settings survive a reload', async ({ context }) => {
    const { deck, notes } = await open(context);
    await panel(notes);
    await notes.getByRole('button', { name: 'Projector' }).click();
    await expect(deck.locator('html')).toHaveAttribute('data-pinsize', 'large');
    await expect(deck.locator('html')).toHaveCSS('--pnx-pen-w', '9');
    await pick(notes, 'Presenter', 'Deck controls', 'After 5 s');
    await notes.reload();
    await panel(notes);
    await expect(notes.getByRole('button', { name: 'Projector' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await showTab(notes, 'Presenter');
    await expect(
      row(notes, 'Presenter', 'Deck controls').getByRole('button', { name: 'After 5 s' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await deck.reload();
    await expect(deck.locator('html')).toHaveAttribute('data-lasertrail', 'short');
  });

  test('export and import round trip with presenter values, and a first-round file still imports', async ({
    context,
  }, info) => {
    const { deck, notes } = await open(context);
    await pick(notes, 'Presenter', 'Density', 'Compact');
    await pick(notes, 'Marks', 'Pin size', 'Large');
    await showTab(notes, 'Sync and files');
    const [download] = await Promise.all([
      notes.waitForEvent('download'),
      notes.getByRole('button', { name: 'Export settings' }).click(),
    ]);
    const file = info.outputPath('pnyx-settings.pnyx');
    await download.saveAs(file);
    expect((JSON.parse(readFileSync(file, 'utf8')) as { values: unknown }).values).toMatchObject({
      density: 'compact',
      pinSize: 'large',
    });
    await notes.getByRole('button', { name: 'Reset all' }).click();
    await expect(deck.locator('html')).toHaveAttribute('data-pinsize', 'medium');
    await notes.locator('.pnx-settings input[type="file"]').setInputFiles(file);
    await expect(deck.locator('html')).toHaveAttribute('data-pinsize', 'large');
    await expect(notes.locator('html')).toHaveAttribute('data-pnx-density', 'compact');
    await notes
      .locator('.pnx-paste')
      .fill('{"pnyx":"settings","v":1,"profile":"projector","values":{"boxWidth":"bold"}}');
    await notes.getByRole('button', { name: 'Apply text' }).click();
    await expect(deck.locator('html')).toHaveAttribute('data-boxwidth', 'bold');
    await expect(deck.locator('html')).toHaveAttribute('data-pinsize', 'medium');
  });
});
