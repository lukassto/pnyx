import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Locator, type Page, expect, test } from '@playwright/test';
import { dismissHint, resetRow, setSwitch, settingRow } from './helpers/speaker';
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
  await dismissHint(notes);
  return { deck, notes, urls };
}

const at = async (page: Page, fx: number, fy: number): Promise<{ x: number; y: number }> => {
  const box = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
};
/** Find a setting by a search for its name and return its row. */
const row = async (notes: Page, id: string, query: string): Promise<Locator> => {
  if (!(await notes.locator('.pnx-ui-ovl.open .pnx-ui-modal.settings').isVisible()))
    await notes.keyboard.press(',');
  await notes.locator('.pnx-ui-modal.settings .pnx-ui-search input').fill(query);
  const r = settingRow(notes, id);
  await expect(r).toBeVisible();
  return r;
};
const pick = async (notes: Page, id: string, query: string, value: string): Promise<void> => {
  const at = await row(notes, id, query);
  // An on and off setting is a switch; every other one is a group of buttons or a select.
  if ((value === 'On' || value === 'Off') && (await at.getByRole('switch').count()) > 0)
    return setSwitch(at, value);
  if ((await at.locator('select').count()) > 0) {
    await at.locator('select').selectOption({ label: value });
    return;
  }
  await at.getByRole('radio', { name: value, exact: true }).click();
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
    const laser = await row(notes, 'lColor', 'laser colour');
    await laser.locator('.pnx-ui-colorbtn').click();
    await notes.locator('.pnx-ui-cpick .pnx-ui-cs[role="radio"]').nth(1).click();
    await notes.keyboard.press('Escape');
    await pick(notes, 'lSize', 'laser size', 'L');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('l');
    const p = await at(notes, 0.5, 0.5);
    await notes.mouse.move(p.x, p.y);
    await notes.mouse.move(p.x + 5, p.y + 5);
    const dot = deck.locator('.pnx-stage > .pnx-overlay .pnx-laser');
    await expect(dot).toHaveClass(/is-on/);
    await expect(deck.locator('html')).toHaveCSS('--pnx-laser-s', '44');
  });

  test('strong pen smoothing keeps strokes whole', async ({ context }) => {
    const { deck, notes } = await open(context);
    await pick(notes, 'smoothing', 'smoothing', 'Strong');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('d');
    await stroke(notes);
    const path = deck.locator('.pnx-stage > .pnx-overlay .pnx-stroke');
    await expect(path).toHaveCount(1);
    expect(await path.getAttribute('d')).toMatch(/^M[\d.]+ [\d.]+(Q|L)/);
  });

  test('marks fade on the deck and stay in the list', async ({ context }) => {
    const { deck, notes } = await open(context);
    await pick(notes, 'markFade', 'fade', '5 s');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('m');
    const p = await at(notes, 0.3, 0.4);
    await notes.mouse.click(p.x, p.y);
    const mark = deck.locator('.pnx-stage > .pnx-overlay .pnx-mark');
    await expect(mark).toHaveCount(1);
    await expect(mark).toHaveCount(0, { timeout: 8000 });
    await expect(notes.locator('.pnx-preview-current .pnx-mark')).toHaveCount(1);
  });

  test('marks are cleared when the slide changes, if asked', async ({ context }) => {
    const { deck, notes } = await open(context);
    await pick(notes, 'clearOnChange', 'slide change', 'On');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('m');
    const p = await at(notes, 0.3, 0.4);
    await notes.mouse.click(p.x, p.y);
    const mark = deck.locator('.pnx-stage > .pnx-overlay .pnx-mark');
    await expect(mark).toHaveCount(1);
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('Escape');
    for (let i = 0; i < 4; i++) await notes.keyboard.press('ArrowRight');
    for (let i = 0; i < 4; i++) await notes.keyboard.press('ArrowLeft');
    await expect(deck.locator('.pnx-counter')).toHaveText('1 / 7');
    await expect(mark).toHaveCount(0);
    await expect(notes.locator('.pnx-preview-current .pnx-mark')).toHaveCount(0);
  });

  test('progress bar and counter switch off on the deck, and a row reset brings one back', async ({ context }) => {
    const { deck, notes } = await open(context);
    await expect(deck.locator('.pnx-progress')).toBeVisible();
    await pick(notes, 'progressBar', 'progress bar', 'Off');
    await pick(notes, 'slideCounter', 'slide counter', 'Off');
    await expect(deck.locator('.pnx-progress')).toBeHidden();
    await expect(deck.locator('.pnx-counter')).toBeHidden();
    await resetRow(await row(notes, 'slideCounter', 'slide counter'));
    await expect(deck.locator('.pnx-counter')).toBeVisible();
  });

  test('density, theme and the next slide apply to the speaker page', async ({ context }) => {
    const { notes } = await open(context);
    const bar = notes.locator('.pnx-ui-bar');
    const before = (await bar.boundingBox())!.height;
    await pick(notes, 'density', 'density', 'Compact');
    await expect.poll(async () => (await bar.boundingBox())!.height).toBeLessThan(before);
    const themes = await row(notes, 'theme', 'theme');
    await themes.getByText('Paper', { exact: true }).click();
    await expect(notes.locator('html')).toHaveAttribute('data-pnx-ui-theme', 'paper');
    await pick(notes, 'nextMode', 'next slide', 'Off');
    await notes.keyboard.press('Escape');
    await expect(notes.locator('.pnx-ui-panel.next')).toBeHidden();
  });

  test('settings survive a reload', async ({ context }) => {
    const { notes } = await open(context);
    await pick(notes, 'pinSize', 'pin size', 'Large');
    await pick(notes, 'density', 'density', 'Compact');
    await notes.reload();
    await dismissHint(notes);
    await expect((await row(notes, 'pinSize', 'pin size')).getByRole('radio', { name: 'Large', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(notes.locator('.pnx-ui-app')).toHaveAttribute('data-density', 'compact');
  });

  test('export and import round trip the settings file', async ({ context }, info) => {
    const { deck, notes } = await open(context);
    await pick(notes, 'pinSize', 'pin size', 'Large');
    const files = await row(notes, 'files', 'export');
    const [download] = await Promise.all([
      notes.waitForEvent('download'),
      files.getByRole('button', { name: 'Export', exact: true }).click(),
    ]);
    const file = info.outputPath('pnyx-settings.pnyx');
    await download.saveAs(file);
    expect((JSON.parse(readFileSync(file, 'utf8')) as { values: unknown }).values).toMatchObject({
      pinSize: 'large',
    });
    await notes.locator('.pnx-ui-modal.settings .pnx-ui-search input').fill('');
    await notes.locator('.pnx-ui-snav .foot .pnx-ui-btn').first().click();
    await expect(deck.locator('html')).toHaveAttribute('data-pinsize', 'medium');
    const [chooser] = await Promise.all([
      notes.waitForEvent('filechooser'),
      (await row(notes, 'files', 'export')).getByRole('button', { name: 'Import', exact: true }).click(),
    ]);
    await chooser.setFiles(file);
    await expect(deck.locator('html')).toHaveAttribute('data-pinsize', 'large');
  });
});
