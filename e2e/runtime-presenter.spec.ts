import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Page, expect, test } from '@playwright/test';
import { setSwitch, showView } from './helpers/speaker';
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
  await notes.getByRole('button', { name: 'Got it' }).click();
  await expect(notes.locator('.pnx-status')).toHaveAttribute('data-status', 'synced');
  return { deck, notes, errors };
}

/** Where the deck is: the active slide and how many of its steps are shown. Each click changes it. */
const position = (p: Page) =>
  p.evaluate(
    () =>
      `${document.querySelector('.pnx-slide.is-active')?.id}|${document.querySelectorAll('.pnx-slide.is-active .is-built').length}`,
  );

const caption = (p: Page) => p.locator('.pnx-caption-text');

test.describe('blackout trust', () => {
  test('a blanked deck is unmistakable on the speaker page, and nothing shows on the deck', async ({ context }) => {
    const { deck, notes, errors } = await open(context);
    await notes.keyboard.press('b');
    await expect(notes.locator('.pnx-blank-chip')).toHaveText('Audience: black');
    await expect(notes.locator('.pnx-blank-btn').first()).toHaveAttribute('aria-pressed', 'true');
    await expect(notes.locator('.pnx-blank-label')).toHaveText('Audience sees black');
    expect(await notes.locator('.pnx-preview-current .pnx-viewport').evaluate((el) => Number(getComputedStyle(el).opacity))).toBeLessThan(0.5);
    await expect(deck.locator('.pnx-screen')).toBeVisible();
    await expect(deck.locator('.pnx-toast')).toHaveCount(0);
    await notes.keyboard.press('w');
    await expect(notes.locator('.pnx-blank-chip')).toHaveText('Audience: white');
    await notes.locator('.pnx-blank-chip').click();
    await expect(notes.locator('.pnx-blank-chip')).toBeHidden();
    await expect(deck.locator('.pnx-screen')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('the audience deck never shows a toast while the speaker page drives it', async ({ context }) => {
    const { deck, notes } = await open(context);
    for (const k of ['ArrowRight', 'b', 'b', 'w', 'w']) await notes.keyboard.press(k);
    await expect(notes.locator('.pnx-toast')).toHaveCount(1);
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
    await expect(caption(notes)).toContainText('Now 3 /');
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
    await expect(caption(notes)).toContainText('Now 3 /');
    await notes.keyboard.press('1');
    await expect(notes.locator('.pnx-goto')).toBeVisible();
    await expect(notes.locator('.pnx-goto')).toBeHidden({ timeout: 4000 });
    await notes.keyboard.press('Enter');
    await expect(caption(notes)).toContainText('Now 3 /');
  });
});

test.describe('timer', () => {
  test('is Ready on load, starts with the first step forward and shows the slide against its plan', async ({ context }) => {
    const { notes } = await open(context);
    await expect(notes.locator('.pnx-total')).toHaveText('Ready');
    // Time passes without a key press: the timer must still say Ready.
    await notes.clock.install();
    await notes.clock.runFor(1200);
    await expect(notes.locator('.pnx-total')).toHaveText('Ready');
    await notes.keyboard.press('ArrowRight');
    await expect(notes.locator('.pnx-total')).toHaveText(/^00:0\d$/);
    await expect(notes.locator('.pnx-slide-clock')).toHaveText(/^slide 00:0\d \/ plan 01:00$/);
    await expect(notes.locator('.pnx-chip')).toBeVisible();
    await expect(notes.locator('.pnx-timers')).not.toHaveClass(/is-ready/);
  });

  test('T starts it from Ready, and jumping ahead is not called a lead', async ({ context }) => {
    const { notes } = await open(context);
    await notes.keyboard.press('t');
    await expect(notes.locator('.pnx-timers')).not.toHaveClass(/is-ready/);
    await notes.keyboard.press('5');
    await notes.keyboard.press('Enter');
    await expect(notes.locator('.pnx-chip')).toContainText('skipped');
  });
});

test.describe('marks', () => {
  test('say who sees them: badge on the tool, pill in the tools bar, one-time hint', async ({ context }) => {
    const { notes } = await open(context);
    await notes.keyboard.press('m');
    await expect(notes.locator('.pnx-hint-state')).toHaveText('Visible to the audience');
    await expect(notes.locator('.pnx-tool[data-tool="mark"] .pnx-tool-state')).toHaveText('Visible');
    await expect(notes.locator('.pnx-toast')).toContainText('Marks appear on the audience deck');
    const pill = (await notes.locator('.pnx-hint').boundingBox())!;
    const slide = (await notes.locator('.pnx-preview-current').boundingBox())!;
    expect(pill.y >= slide.y + slide.height || pill.y + pill.height <= slide.y).toBe(true);
    await notes.keyboard.press('Escape');
    await notes.getByRole('button', { name: 'Settings', exact: true }).click();
    await setSwitch(notes.locator('.pnx-srow', { hasText: 'Show marks on the deck' }).first(), 'Off');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('m');
    await expect(notes.locator('.pnx-hint-state')).toHaveText('Private');
  });
});

test.describe('notes and layout', () => {
  test('notes grow to 56 px, are remembered, and the lectern hint is in the settings and the help', async ({ context }) => {
    const { notes } = await open(context);
    const size = (): Promise<number> => notes.locator('.pnx-notes-body').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(await size()).toBe(24);
    for (let i = 0; i < 40; i++) await notes.keyboard.press('+');
    expect(await size()).toBe(56);
    await notes.reload();
    expect(await size()).toBe(56);
    await notes.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(notes.locator('.pnx-settings')).toContainText('Notes at the lectern');
    await expect(notes.locator('.pnx-settings .pnx-out').first()).toHaveText('56 px');
    await notes.keyboard.press('Escape');
    await notes.keyboard.press('?');
    await expect(notes.locator('.pnx-help')).toContainText('Notes at the lectern');
    await expect(notes.locator('.pnx-help')).toContainText('Type a slide number, then Enter');
  });

  test('Presenter puts notes right and fills the height, Split puts them under a big slide, Next fills its column', async ({ context }) => {
    // The two columns of Balanced, which this test measures, for this load only.
    const { notes } = await open(context, '?layout=balanced');
    await notes.setViewportSize({ width: 1440, height: 860 });
    const box = async (sel: string) => (await notes.locator(sel).boundingBox())!;
    const cur = await box('.pnx-preview-current');
    const panel = await box('.pnx-notes');
    const next = await box('.pnx-preview-next');
    expect(panel.x).toBeGreaterThan(cur.x + cur.width);
    expect(panel.y + panel.height).toBeGreaterThan(860 - 30);
    expect(next.width).toBeGreaterThan(panel.width - 4);
    await showView(notes, 'Split');
    await expect(notes.locator('.pnx-speaker')).toHaveAttribute('data-view', 'split');
    const cur2 = await box('.pnx-preview-current');
    const panel2 = await box('.pnx-notes');
    expect(panel2.y).toBeGreaterThan(cur2.y + cur2.height - 2);
    expect(panel2.y + panel2.height).toBeGreaterThan(860 - 30);
    expect(panel2.x).toBeLessThan(cur2.x + 4);
    const list = await box('.pnx-pane-slides');
    expect(list.x).toBeGreaterThan(cur2.x + cur2.width);
    await expect(notes.locator('.pnx-pane-slides .pnx-thumb')).toHaveCount(7);
    await expect(notes.locator('.pnx-seg[data-view="split"]')).toHaveAttribute('title', /big current slide with notes underneath/);
    await expect(notes.locator('.pnx-seg[data-view="presenter"]')).toHaveAttribute('title', /two screens/);
  });

  test('at 390 px the header has two rows before the slide', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const { notes } = await open(ctx);
    const rows = await notes.locator('.pnx-bar').evaluate((bar) => {
      const ys = new Set<number>();
      for (const el of Array.from(bar.querySelectorAll<HTMLElement>('h1, .pnx-switch, .pnx-status, .pnx-total, .pnx-actions, .pnx-chip'))) {
        const r = el.getBoundingClientRect();
        if (r.width > 0) ys.add(Math.floor((r.top + r.height / 2 - 4) / 36));
      }
      return ys.size;
    });
    expect(rows).toBeLessThanOrEqual(2);
    await ctx.close();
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
    await expect(caption(notes)).toContainText('Now 4 /');
    await notes.close();
    await deck.reload();
    await expect(deck.locator('.pnx-slide.is-active h2')).toHaveText('Build it');
    await settle(deck);
    const again = await context.newPage();
    await again.goto(deck.url().replace('index.html', 'notes.html').split('#')[0]!);
    await expect(again.locator('.pnx-toast')).toContainText('Back at slide 4', { timeout: 3000 });
    await expect(deck.locator('.pnx-toast')).toHaveCount(0);
    await again.getByRole('button', { name: 'Start from slide 1' }).click();
    await expect(caption(again)).toContainText('Now 1 /');
    await expect(deck.locator('.pnx-slide.is-active h1')).toHaveText('Introduction to pnyx');
    await expect(again.locator('.pnx-total')).toHaveText('Ready');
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
