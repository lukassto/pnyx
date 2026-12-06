import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Page, expect, test } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';

interface Pair {
  deck: Page;
  notes: Page;
  errors: string[];
}

async function open(ctx: BrowserContext): Promise<Pair> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-sync-')));
  const errors: string[] = [];
  const deck = await ctx.newPage();
  const notes = await ctx.newPage();
  for (const p of [deck, notes]) p.on('pageerror', (e) => errors.push(e.message));
  await deck.goto(urls.deck);
  await notes.goto(urls.notes);
  return { deck, notes, errors };
}

const drawStroke = async (notes: Page): Promise<void> => {
  await notes.keyboard.press('d');
  const box = (await notes.locator('.pnx-preview-current').boundingBox())!;
  await notes.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5);
  await notes.mouse.down();
  await notes.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.7, { steps: 6 });
  await notes.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.5, { steps: 6 });
  await notes.mouse.up();
};

test('loads from file:// without errors and shows the first slide', async ({ context }) => {
  const { deck, notes, errors } = await open(context);
  await expect(deck.locator('.pnx-slide.is-active h1')).toHaveText('Introduction to pnyx');
  await expect(deck.locator('.pnx-counter')).toHaveText('1 / 7');
  await expect(notes.locator('.pnx-preview-next .pnx-slide h2')).toHaveText('Write a deck as data');
  expect(errors).toEqual([]);
});

test('the notes page follows a key pressed on the deck, and back', async ({ context }) => {
  const { deck, notes } = await open(context);
  await deck.keyboard.press('ArrowRight');
  await expect(notes.locator('.pnx-caption-text')).toContainText('Now 2 /');
  await expect(notes.locator('.pnx-status')).toHaveAttribute('data-status', 'synced');
  await notes.keyboard.press('ArrowRight');
  await expect(deck.locator('.pnx-slide.is-active .is-built')).toHaveCount(1);
  await notes.getByRole('tab', { name: 'Slides' }).click();
  await notes.locator('.pnx-pane-slides .pnx-thumb').nth(5).click();
  await expect(deck.locator('.pnx-slide.is-active h2')).toHaveText('Draw while you talk');
});

test('builds advance before slides and stay in sync', async ({ context }) => {
  const { deck, notes } = await open(context);
  await deck.keyboard.press('ArrowRight');
  await deck.keyboard.press('ArrowRight');
  await expect(deck.locator('.pnx-slide.is-active .is-built')).toHaveCount(1);
  await expect(notes.locator('.pnx-preview-current .is-built')).toHaveCount(1);
});

test('every build step reaches the other page, in both directions, without skipping', async ({
  context,
}) => {
  const { deck, notes } = await open(context);
  await notes.keyboard.press('ArrowRight');
  await expect(deck.locator('.pnx-slide.is-active h2')).toHaveText('Write a deck as data');
  for (const n of [1, 2, 3]) {
    await notes.keyboard.press('ArrowRight');
    await expect(deck.locator('.pnx-slide.is-active .is-built')).toHaveCount(n);
    await expect(notes.locator('.pnx-preview-current .is-built')).toHaveCount(n);
  }
  await deck.keyboard.press('ArrowLeft');
  await expect(notes.locator('.pnx-preview-current .is-built')).toHaveCount(2);
  await notes.keyboard.press('ArrowRight');
  await notes.keyboard.press('ArrowRight');
  await expect(deck.locator('.pnx-counter')).toHaveText('3 / 7');
});

test('the address holds the slide id and the step, and a link restores them', async ({
  context,
  browser,
}) => {
  const { deck } = await open(context);
  await deck.keyboard.press('ArrowRight');
  await deck.keyboard.press('ArrowRight');
  await expect.poll(() => deck.url()).toMatch(/\?step=1#s1$/);
  // A fresh context has no other page whose newer state would win on join.
  const restored = await (await browser.newContext()).newPage();
  await restored.goto(`${deck.url().split('#')[0]}#s3`);
  await expect(restored.locator('.pnx-slide.is-active h2')).toHaveText('Build it');
  await restored.goto(`${deck.url().split('?')[0]}?mode=overview#s2`);
  await expect(restored.locator('.pnx-overview')).toBeVisible();
});

test('a stroke drawn on the notes page appears on the deck, and clear removes it', async ({ context }) => {
  const { deck, notes } = await open(context);
  await drawStroke(notes);
  await expect(deck.locator('.pnx-stroke')).toHaveCount(1);
  await notes.keyboard.press('z');
  await expect(deck.locator('.pnx-stroke')).toHaveCount(0);
  await drawStroke(notes);
  await notes.keyboard.press('c');
  await expect(deck.locator('.pnx-stroke')).toHaveCount(0);
});

test('the laser dot shows on the deck', async ({ context }) => {
  const { deck, notes } = await open(context);
  await notes.keyboard.press('l');
  const box = (await notes.locator('.pnx-preview-current').boundingBox())!;
  await notes.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await notes.mouse.move(box.x + box.width / 2 + 20, box.y + box.height / 2 + 10);
  await expect(deck.locator('.pnx-laser.is-on')).toHaveCount(1);
});

test('syncs through localStorage when BroadcastChannel is missing', async ({ context }) => {
  await context.addInitScript(() => {
    Reflect.deleteProperty(window, 'BroadcastChannel');
  });
  const { deck, notes } = await open(context);
  expect(await deck.evaluate(() => typeof BroadcastChannel)).toBe('undefined');
  await deck.keyboard.press('ArrowRight');
  await expect(notes.locator('.pnx-caption-text')).toContainText('Now 2 /');
  await drawStroke(notes);
  await expect(deck.locator('.pnx-stroke')).toHaveCount(1);
  await expect(notes.locator('.pnx-status')).toHaveAttribute('data-status', 'synced');
});

test('syncs through BroadcastChannel when localStorage is blocked', async ({ context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  const { deck, notes, errors } = await open(context);
  await deck.keyboard.press('ArrowRight');
  await expect(notes.locator('.pnx-caption-text')).toContainText('Now 2 /');
  expect(errors).toEqual([]);
});

test('print mode shows all slides without chrome', async ({ context }) => {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-print-')));
  const page = await context.newPage();
  await page.goto(`${urls.deck}?print`);
  await expect(page.locator('.pnx-slide.is-active')).toHaveCount(7);
  await expect(page.locator('.pnx-controls')).toHaveCount(0);
});
