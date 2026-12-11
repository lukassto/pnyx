import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Page, expect, test } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';

const SHOTS = process.env.PNYX_SHOTS;

async function open(ctx: BrowserContext): Promise<{ deck: Page; notes: Page; errors: string[] }> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-del-')));
  const errors: string[] = [];
  const deck = await ctx.newPage();
  const notes = await ctx.newPage();
  for (const p of [deck, notes]) p.on('pageerror', (e) => errors.push(e.message));
  await deck.goto(urls.deck);
  await notes.goto(urls.notes);
  await notes.getByRole('button', { name: 'Got it' }).click();
  await expect(notes.locator('.pnx-status')).toHaveAttribute('data-status', 'synced');
  return { deck, notes, errors };
}

const point = async (page: Page, fx: number, fy: number): Promise<{ x: number; y: number }> => {
  const box = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
};

/** Three pins in marks mode, then back to the pointer. */
async function addPins(notes: Page): Promise<void> {
  await notes.keyboard.press('m');
  for (const [fx, fy] of [[0.2, 0.5], [0.5, 0.5], [0.8, 0.5]] as const) {
    const p = await point(notes, fx, fy);
    await notes.mouse.click(p.x, p.y);
  }
  await notes.keyboard.press('Escape');
}

const pins = (page: Page) => page.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)');
const deckMarks = (page: Page) => page.locator('.pnx-stage > .pnx-overlay .pnx-mark');

test.describe('removing marks', () => {
  test('hover shows a round x that removes the mark, and the deck follows at once', async ({ context }) => {
    const { deck, notes, errors } = await open(context);
    await addPins(notes);
    await expect(deckMarks(deck)).toHaveCount(3);
    const x = notes.locator('.pnx-preview-current .pnx-mark-x').nth(1);
    await expect(x).toBeHidden();
    await pins(notes).nth(1).hover();
    await expect(x).toBeVisible();
    if (SHOTS) await notes.screenshot({ path: join(SHOTS, 'marks-hover-x.png') });
    await x.click();
    await expect(pins(notes)).toHaveCount(2);
    await expect(deckMarks(deck)).toHaveCount(2, { timeout: 500 });
    await expect(notes.locator('.pnx-toast')).toContainText('Mark 2 deleted');
    await notes.locator('.pnx-toast-action').click();
    await expect(pins(notes).nth(1)).toHaveText('2');
    await expect(deckMarks(deck)).toHaveCount(3);
    expect(errors).toEqual([]);
  });

  test('a click selects, Delete removes, Esc only deselects', async ({ context }) => {
    const { deck, notes } = await open(context);
    await addPins(notes);
    await pins(notes).first().click();
    await expect(pins(notes).first()).toHaveClass(/is-selected/);
    if (SHOTS) await notes.screenshot({ path: join(SHOTS, 'marks-selected.png') });
    await notes.keyboard.press('Escape');
    await expect(pins(notes).first()).not.toHaveClass(/is-selected/);
    await expect(pins(notes)).toHaveCount(3);
    await pins(notes).first().click();
    await notes.keyboard.press('Delete');
    await expect(pins(notes)).toHaveCount(2);
    await expect(deckMarks(deck)).toHaveCount(2);
    await notes.locator('.pnx-toast-action').click();
    await expect(pins(notes).first()).toHaveText('1');
  });

  test('the list has a visible trash button on every row, and clear all has undo', async ({ context }) => {
    const { deck, notes } = await open(context);
    await addPins(notes);
    await notes.getByRole('tab', { name: /Marks/ }).click();
    const trash = notes.locator('.pnx-mdel');
    await expect(trash).toHaveCount(3);
    await expect(trash.first()).toBeVisible();
    await trash.nth(1).click();
    await expect(deckMarks(deck)).toHaveCount(2);
    await notes.getByRole('button', { name: 'Clear all marks on this slide', exact: true }).click();
    await expect(deckMarks(deck)).toHaveCount(0);
    await notes.locator('.pnx-toast-action').click();
    await expect(deckMarks(deck)).toHaveCount(2);
    await notes.getByRole('button', { name: 'Clear all marks', exact: true }).click();
    await expect(pins(notes)).toHaveCount(0);
  });

  test('the context menu removes a mark, and a freed number is reused', async ({ context }) => {
    const { notes } = await open(context);
    await addPins(notes);
    await pins(notes).nth(1).click({ button: 'right' });
    await notes.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(pins(notes)).toHaveCount(2);
    await notes.keyboard.press('m');
    const p = await point(notes, 0.5, 0.2);
    await notes.mouse.click(p.x, p.y);
    await notes.keyboard.press('Escape');
    await expect(pins(notes)).toHaveText(['1', '2', '3']);
    await expect(notes.locator('.pnx-hint')).toBeHidden();
    await notes.keyboard.press('m');
    await expect(notes.locator('.pnx-hint')).toContainText('Click a mark, then Delete to remove it');
  });
});
