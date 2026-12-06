import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { settle } from './helpers/settle';
import { stagePoint } from './helpers/stage';

test.describe('the pnyx mark', () => {
  type Corner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  const rectOf = (page: Page, sel: string): Promise<{ x: number; y: number; width: number; height: number } | null> =>
    page.locator(sel).first().boundingBox({ timeout: 500 }).catch(() => null);
  const overlaps = (
    a: { x: number; y: number; width: number; height: number },
    b: { x: number; y: number; width: number; height: number },
  ): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const intact = (page: Page, sel: string): Promise<boolean> =>
    page.locator(sel).first().evaluate((el) => {
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility === 'visible' && Number(cs.opacity) === 0.6 && cs.zIndex === '2147483647';
    });

  for (const corner of ['bottom-right', 'bottom-left', 'top-right', 'top-left'] as Corner[]) {
    test(`controls, hints and toasts keep clear of a ${corner} mark on the deck and in split view`, async ({ context }) => {
      const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-mark-')), { markCorner: corner });
      const deck = await context.newPage();
      await deck.goto(urls.deck);
      await deck.keyboard.press('ArrowRight');
      const mark = '.pnx-slide.is-active .pnx-watermark';
      await expect(deck.locator(mark)).toBeVisible();
      await expect(deck.locator('html')).toHaveAttribute('data-pnx-mark', corner);
      const m = (await rectOf(deck, mark))!;
      for (const sel of ['.pnx-controls', '.pnx-toast', '.pnx-progress']) {
        const r = await rectOf(deck, sel);
        if (r) expect(overlaps(m, r), `${sel} covers the mark`).toBe(false);
      }
      expect(await intact(deck, mark)).toBe(true);
      // The controls wait in the corner now: Tab brings them up before the click.
      await deck.keyboard.press('Tab');
      await deck.getByRole('button', { name: 'Split' }).click();
      await deck.waitForURL(/notes\.html\?mode=split/);
      await deck.getByRole('button', { name: 'Got it' }).click();
      await deck.keyboard.press('m');
      const p = await stagePoint(deck, 0.3, 0.4);
      await deck.mouse.click(p.x, p.y);
      const pm = (await rectOf(deck, '.pnx-preview-current .pnx-watermark'))!;
      expect(pm.width).toBeGreaterThan(0);
      for (const sel of ['.pnx-preview-current .pnx-hint', '.pnx-toast']) {
        const r = await rectOf(deck, sel);
        if (r) expect(overlaps(pm, r), `${sel} covers the mark`).toBe(false);
      }
      expect(await intact(deck, '.pnx-preview-current .pnx-watermark')).toBe(true);
    });
  }

  test('marks mode does not pick the pnyx mark: no box on it, no pin or list entry for it', async ({ context }) => {
    const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-mark-')));
    const notes = await context.newPage();
    await notes.goto(urls.notes);
    await notes.getByRole('button', { name: 'Got it' }).click();
    await notes.keyboard.press('m');
    const m = (await rectOf(notes, '.pnx-preview-current .pnx-watermark'))!;
    await notes.mouse.move(m.x + m.width / 2, m.y + m.height / 2, { steps: 3 });
    await settle(notes);
    await expect(notes.locator('.pnx-preview-current .pnx-region')).toBeHidden();
    await expect(notes.locator('.pnx-preview-current .pnx-mark')).toHaveCount(0);
    await expect(notes.locator('.pnx-tab[data-tab="marks"] .pnx-count')).toHaveText('');
    const exported = await notes.evaluate(
      () => (window as unknown as { pnyx: { exportMarks(): { file: { marks: unknown[] } } } }).pnyx.exportMarks().file.marks,
    );
    expect(exported).toEqual([]);
  });

  test('stays visible and untouched in print mode and is not mirrored as a pin', async ({ context }) => {
    const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-mark-')));
    const page = await context.newPage();
    await page.goto(`${urls.deck}?mode=print`);
    const marks = page.locator('.pnx-watermark');
    await expect(marks).toHaveCount(7);
    for (let i = 0; i < 7; i++) {
      await expect(marks.nth(i)).toBeVisible();
      const b = (await marks.nth(i).boundingBox())!;
      expect(b.width).toBeGreaterThan(0);
    }
    expect(await intact(page, '.pnx-watermark')).toBe(true);
    await expect(page.locator('.pnx-controls')).toHaveCount(0);
    await expect(page.locator('.pnx-stage > .pnx-overlay .pnx-mark')).toHaveCount(0);
  });
});
