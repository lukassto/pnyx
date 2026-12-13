import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Page, expect, test } from '@playwright/test';
import { dismissHint, lastToast, setSwitch, settingRow, showTab } from './helpers/speaker';
import { writeFixture } from './helpers/runtime-fixture';
import { idle, settle } from './helpers/settle';

interface Pair {
  deck: Page;
  notes: Page;
  errors: string[];
}

async function open(ctx: BrowserContext, query = '', before?: (p: Page) => Promise<void>): Promise<Pair> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-pres-')));
  const errors: string[] = [];
  const deck = await ctx.newPage();
  const notes = await ctx.newPage();
  for (const p of [deck, notes]) p.on('pageerror', (e) => errors.push(e.message));
  if (before) await before(deck);
  await deck.goto(urls.deck);
  await notes.goto(urls.notes + query);
  await dismissHint(notes);
  await expect(notes.locator('.pnx-ui-app')).toHaveAttribute('data-link', 'on');
  return { deck, notes, errors };
}

/** Where the deck is: the active slide and how many of its steps are shown. Each click changes it. */
const position = (p: Page) =>
  p.evaluate(
    () =>
      `${document.querySelector('.pnx-slide.is-active')?.id}|${document.querySelectorAll('.pnx-slide.is-active .is-built').length}`,
  );

const counter = (p: Page) => p.locator('.pnx-ui-counter');

test.describe('blackout trust', () => {
  test('a blanked deck is announced on the speaker page, and nothing shows on the deck', async ({ context }) => {
    const { deck, notes, errors } = await open(context);
    await notes.keyboard.press('b');
    await expect(lastToast(notes)).toHaveText('Audience screen black');
    await expect(deck.locator('.pnx-screen')).toBeVisible();
    await expect(deck.locator('.pnx-toast')).toHaveCount(0);
    await notes.keyboard.press('w');
    await expect(lastToast(notes)).toHaveText('Audience screen white');
    await notes.keyboard.press('w');
    await expect(lastToast(notes)).toHaveText('Audience screen back');
    await expect(deck.locator('.pnx-screen')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('the audience deck never shows a toast while the speaker page drives it', async ({ context }) => {
    const { deck, notes } = await open(context);
    for (const k of ['ArrowRight', 'b', 'b', 'w', 'w']) await notes.keyboard.press(k);
    await expect(notes.locator('.pnx-ui-toast').first()).toBeVisible();
    await settle(deck);
    await expect(deck.locator('.pnx-toast')).toHaveCount(0);
  });
});

test.describe('overview and go to slide', () => {
  test('G opens an overview with titles on the speaker page, arrows move, Enter jumps, Esc closes', async ({ context }) => {
    const { deck, notes } = await open(context);
    await notes.keyboard.press('g');
    await expect(notes.locator('.pnx-overview')).toBeVisible();
    await expect(notes.locator('.pnx-overview .pnx-thumb')).toHaveCount(7);
    await expect(notes.locator('.pnx-overview .pnx-thumb.is-current .pnx-thumb-cap')).toHaveText('1Introduction to pnyx');
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('Enter');
    await expect(notes.locator('.pnx-overview')).toBeHidden();
    await expect(deck.locator('.pnx-slide.is-active h2')).toHaveText('Pick a theme');
    await notes.keyboard.press('o');
    await notes.keyboard.press('Escape');
    await expect(notes.locator('.pnx-overview')).toBeHidden();
    await expect(counter(notes)).toHaveText(/^3\s*\/\s*7$/);
  });

  test('digits then Enter jump on both pages, with a badge, Esc and the timeout cancel', async ({ context }) => {
    const { deck, notes } = await open(context);
    await notes.keyboard.press('5');
    await expect(notes.locator('.pnx-goto')).toHaveText('Go to 5');
    await notes.keyboard.press('Enter');
    await expect(deck.locator('.pnx-slide.is-active h2')).toHaveText('Present with notes');
    await deck.keyboard.press('2');
    await expect(deck.locator('.pnx-goto')).toHaveText('Go to 2');
    expect(await deck.locator('.pnx-goto').evaluate((el) => Number(getComputedStyle(el).opacity))).toBeLessThan(1);
    await deck.keyboard.press('Escape');
    await expect(deck.locator('.pnx-goto')).toBeHidden();
    await deck.keyboard.press('3');
    await deck.keyboard.press('Enter');
    await expect(counter(notes)).toHaveText(/^3\s*\/\s*7$/);
    await notes.keyboard.press('1');
    await expect(notes.locator('.pnx-goto')).toBeVisible();
    await expect(notes.locator('.pnx-goto')).toBeHidden({ timeout: 4000 });
    await notes.keyboard.press('Enter');
    await expect(counter(notes)).toHaveText(/^3\s*\/\s*7$/);
  });
});

test.describe('timer', () => {
  test('is Ready on load and keeps still until it is started', async ({ context }) => {
    const { notes } = await open(context);
    const timer = notes.locator('.pnx-ui-timer');
    await expect(timer).toHaveAttribute('data-run', 'ready');
    await notes.clock.install();
    await notes.clock.runFor(1200);
    await notes.keyboard.press('ArrowRight');
    await expect(timer).toHaveAttribute('data-run', 'ready');
    await timer.locator('.tplay').click();
    await expect(timer).toHaveAttribute('data-run', 'run');
    await expect(timer.locator('.tv')).toHaveText(/^00:0\d$/);
  });

  test('T starts it from Ready, and a jump keeps it running', async ({ context }) => {
    const { notes } = await open(context);
    await notes.keyboard.press('t');
    await expect(notes.locator('.pnx-ui-timer')).toHaveAttribute('data-run', 'run');
    await notes.keyboard.press('5');
    await notes.keyboard.press('Enter');
    await expect(counter(notes)).toHaveText(/^5\s*\/\s*7$/);
    await expect(notes.locator('.pnx-ui-timer')).toHaveAttribute('data-run', 'run');
  });
});

test.describe('marks', () => {
  test('say who sees them in the hint beside the toolbar', async ({ context }) => {
    const { notes } = await open(context);
    await notes.keyboard.press('m');
    await expect(notes.locator('.pnx-hint-state')).toHaveText('Visible to the audience');
    const pill = (await notes.locator('.pnx-hint').boundingBox())!;
    const slide = (await notes.locator('.pnx-preview-current').boundingBox())!;
    expect(pill.y >= slide.y + slide.height || pill.y + pill.height <= slide.y).toBe(true);
    await notes.keyboard.press('Escape');
    await showTab(notes, 'Sync and files');
    await setSwitch(settingRow(notes, 'mirrorMarks'), 'Off');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('m');
    await expect(notes.locator('.pnx-hint-state')).toHaveText('Private');
  });
});

test.describe('notes and layout', () => {
  test('notes grow to 56 px with the plus key, are remembered and show in the settings', async ({ context }) => {
    const { notes } = await open(context);
    const size = (): Promise<number> =>
      notes.locator('.pnx-ui-notes-body').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const first = await size();
    expect(first).toBeGreaterThan(14);
    for (let i = 0; i < 40; i++) await notes.keyboard.press('+');
    const big = await size();
    expect(big).toBeGreaterThan(first);
    await notes.reload();
    await dismissHint(notes);
    expect(await size()).toBe(big);
    await expect(notes.locator('#fontval, .pnx-ui-fsz .fv').first()).toHaveText('56');
    await notes.keyboard.press('0');
    expect(await size()).toBe(first);
  });

  test('Notes first puts the notes between the current slide and the next slide, at full height', async ({ context }) => {
    const { notes } = await open(context);
    await notes.setViewportSize({ width: 1440, height: 860 });
    await settle(notes);
    const box = async (sel: string) => (await notes.locator(sel).boundingBox())!;
    const cur = await box('.pnx-ui-panel.cur');
    const panel = await box('.pnx-ui-panel.notes');
    const next = await box('.pnx-ui-panel.next');
    expect(panel.x).toBeGreaterThan(cur.x + cur.width - 2);
    expect(next.x).toBeGreaterThan(panel.x + panel.width - 2);
    expect(panel.y + panel.height).toBeGreaterThan(860 - 30);
  });
});

test.describe('pointer, click to advance, resume and errors', () => {
  test('the pointer is large by default: 36 px on the stage', async ({ context }) => {
    const { deck, notes } = await open(context);
    const box = (await notes.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
    await notes.mouse.move(box.x + box.width / 2 - 30, box.y + box.height / 2);
    await notes.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    await expect(deck.locator('html')).toHaveAttribute('data-pointersize', 'large');
    const h = await deck.locator('.pnx-cur').evaluate((el) => parseFloat(getComputedStyle(el, '::before').height));
    const scale = await deck.locator('.pnx-viewport').evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--pnx-scale')));
    expect(scale).toBeGreaterThan(0);
    expect(Math.abs(h - 36)).toBeLessThan(0.5);
  });

  test('a click advances the deck only when the setting is on: right two thirds forward, left third back', async ({ context }) => {
    const { deck } = await open(context);
    const w = deck.viewportSize()!.width;
    await deck.mouse.click(w * 0.8, 300);
    await expect(deck.locator('.pnx-slide.is-active .is-built')).toHaveCount(0);
    await deck.evaluate(() => localStorage.setItem('pnyx:click-advance', 'deck'));
    await deck.reload();
    // A view transition covers the page for a moment, so the clicks are paced like a person's.
    for (let i = 0; i < 4; i++) {
      const before = await position(deck);
      await idle(deck);
      await deck.mouse.click(w * 0.8, 300);
      await expect.poll(() => position(deck)).not.toBe(before);
    }
    await expect(deck.locator('.pnx-slide.is-active h2')).toHaveText('Write a deck as data');
    await expect(deck.locator('.pnx-slide.is-active .is-built')).toHaveCount(3);
    await deck.mouse.click(w * 0.1, 300);
    await expect(deck.locator('.pnx-slide.is-active .is-built')).toHaveCount(2);
  });

  test('a reopened deck offers Start from slide 1 on the speaker page only', async ({ context }) => {
    const { deck, notes } = await open(context);
    await notes.keyboard.press('4');
    await notes.keyboard.press('Enter');
    await expect(counter(notes)).toHaveText(/^4\s*\/\s*7$/);
    await notes.close();
    await deck.reload();
    await expect(deck.locator('.pnx-slide.is-active h2')).toHaveText('Build it');
    await settle(deck);
    const again = await context.newPage();
    await again.goto(deck.url().replace('index.html', 'notes.html').split('#')[0]!);
    await expect(again.locator('.pnx-ui-toast').last()).toContainText('Back at slide 4', { timeout: 3000 });
    await expect(deck.locator('.pnx-toast')).toHaveCount(0);
    await again.getByRole('button', { name: 'Start from slide 1' }).click();
    await expect(counter(again)).toHaveText(/^1\s*\/\s*7$/);
    await expect(deck.locator('.pnx-slide.is-active h1')).toHaveText('Introduction to pnyx');
    await expect(again.locator('.pnx-ui-timer')).toHaveAttribute('data-run', 'ready');
  });

  test('mashing the arrow keys raises no page error on either page', async ({ context }) => {
    const { deck, notes, errors } = await open(context);
    for (let i = 0; i < 40; i++) await deck.keyboard.press(i % 7 < 5 ? 'ArrowRight' : 'ArrowLeft');
    for (let i = 0; i < 40; i++) await notes.keyboard.press(i % 5 < 3 ? 'ArrowRight' : 'ArrowLeft');
    await settle(deck);
    await settle(notes);
    expect(errors).toEqual([]);
  });
});
