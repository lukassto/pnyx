import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { type Page, expect, test } from '@playwright/test';
import { cliArgs, words } from '../packages/cli/tests/helpers/doc-commands';

const root = resolve(import.meta.dirname, '..');
const bin = join(root, 'packages/cli/dist/bin.js');
const tutorial = readFileSync(join(root, 'docs/tutorials/present-it.md'), 'utf8');

/** Runs the `sh` blocks of the tutorial and returns the folder of the deck. */
function buildFromTutorial(): string {
  let cwd = realpathSync(mkdtempSync(join(tmpdir(), 'pnyx-present-')));
  const body = [...tutorial.matchAll(/```sh\n([\s\S]*?)\n```/g)].flatMap((m) => (m[1] ?? '').split('\n'));
  expect(body.length).toBeGreaterThanOrEqual(3);
  for (const cmd of body) {
    const [head = '', ...rest] = words(cmd);
    if (head === 'cd') {
      cwd = resolve(cwd, rest[0] ?? '.');
      continue;
    }
    const args = cliArgs(cmd);
    expect(args, `the tutorial uses a command the test does not know: ${cmd}`).toBeDefined();
    if (args === undefined) continue;
    const r = spawnSync(process.execPath, [bin, ...args], { cwd, encoding: 'utf8' });
    expect(r.status, `${cmd}\n${r.stderr}`).toBe(0);
  }
  return cwd;
}

const query = (page: Page): string => page.url().replace(/^[^?#]*/, '');

test('the present-it tutorial works in a browser', async ({ context }) => {
  const dir = buildFromTutorial();
  const deck = await context.newPage();
  await deck.goto(`file://${dir}/dist/index.html`);
  await deck.keyboard.press('ArrowRight');

  // Open the speaker page with S and see that the pages are in sync.
  const [notes] = await Promise.all([context.waitForEvent('page'), deck.keyboard.press('s')]);
  await notes.waitForLoadState();
  await notes.getByRole('button', { name: 'Got it' }).click();
  await expect(notes.getByText('Synced with the deck')).toBeVisible();
  await notes.keyboard.press('ArrowRight');
  await expect.poll(() => deck.url()).toBe(notes.url().replace('notes.html', 'index.html').replace(/\?.*#/, '#'));

  // V goes presenter, split, deck, presenter.
  await notes.keyboard.press('v');
  await expect.poll(() => query(notes)).toContain('mode=split');
  await notes.keyboard.press('v');
  await notes.waitForURL(/index\.html\?mode=deck/);
  await notes.keyboard.press('v');
  await notes.waitForURL(/notes\.html\?mode=presenter/);
  await notes.keyboard.press('v');
  await expect.poll(() => query(notes)).toContain('mode=split');

  // Marks: M, click on the preview, Esc, Alt+2.
  await notes.keyboard.press('m');
  await expect(notes.locator('.pnx-hint')).toContainText('Click to drop a pin, drag to draw a box');
  const box = (await notes.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  await notes.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
  await notes.mouse.down();
  await notes.mouse.up();
  await expect(notes.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)')).toHaveText('1');
  await notes.keyboard.press('Escape');
  await notes.keyboard.press('Alt+2');
  await expect(notes.locator('.pnx-mrow')).toHaveCount(1);
  await notes.getByRole('button', { name: 'Layout', exact: true }).click();
  await notes.locator('.pnx-layouts').getByRole('tab', { name: 'View' }).click();
  await expect(notes.getByText('Open deck on second screen')).toBeVisible();
  await expect(notes.getByText('Copy link to this view')).toBeVisible();
  await notes.keyboard.press('Escape');

  // Clicker: Page Down moves, the period blanks the screen and brings it back.
  const before = deck.url();
  await deck.keyboard.press('PageDown');
  await expect.poll(() => deck.url()).not.toBe(before);
  await deck.keyboard.press('.');
  await expect(deck.locator('.pnx-screen')).toHaveAttribute('data-mode', 'black');
  await deck.keyboard.press('.');
  await expect(deck.locator('.pnx-screen')).toBeHidden();

  // Timer: T pauses (the button then offers Resume) and R resets.
  await notes.keyboard.press('t');
  await expect(notes.getByRole('button', { name: 'Resume' })).toBeVisible();
  await notes.keyboard.press('t');
  await expect(notes.getByRole('button', { name: 'Pause' })).toBeVisible();
  await notes.keyboard.press('r');
});
