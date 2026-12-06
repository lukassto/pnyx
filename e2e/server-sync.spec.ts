import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

// Two browser contexts share no BroadcastChannel and no localStorage, so the only way the speaker
// page can follow the deck page is the server transport of `pnyx serve`. One run, no retries.
const BIN = join(process.cwd(), 'packages/cli/dist/bin.js');
const DECK = join(process.cwd(), 'examples/starter');
let server: ChildProcess | undefined;

test.afterAll(() => {
  server?.kill();
});

/** The links the terminal prints. They carry the token in the fragment, the only way a page gets it. */
async function start(project: string, port: number): Promise<{ deck: string; presenter: string }> {
  server = spawn(process.execPath, [BIN, 'serve', 'dist', '--cwd', project, '--port', String(port), '--quiet'], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start')), 15_000);
    let text = '';
    server?.stdout?.on('data', (chunk: Buffer) => {
      text += chunk.toString();
      const deck = /Deck:\s+(\S+)/.exec(text)?.[1];
      const presenter = /Presenter:\s+(\S+)/.exec(text)?.[1];
      if (deck !== undefined && presenter !== undefined) {
        clearTimeout(timer);
        resolve({ deck, presenter });
      }
    });
  });
}

test('the speaker page follows the deck page through the server', async ({ browser }) => {
  // The output folder must be inside the project, so the deck is copied to a temp project.
  const project = mkdtempSync(join(tmpdir(), 'pnx-sync-'));
  cpSync(DECK, project, { recursive: true });
  const built = spawnSync(process.execPath, [BIN, 'build', '--cwd', project, '--no-lint', '--quiet']);
  expect(built.status, built.stderr.toString()).toBe(0);
  const port = 4300 + Math.floor(Math.random() * 500);
  const links = await start(project, port);
  const deck = await (await browser.newContext()).newPage();
  const notes = await (await browser.newContext()).newPage();
  await notes.goto(links.presenter);
  await deck.goto(links.deck);
  const ids = await deck.evaluate(
    () =>
      (JSON.parse(document.getElementById('pnx-data')?.textContent ?? '{}') as { slides: { id: string }[] }).slides.map(
        (s) => s.id,
      ),
  );
  await expect(deck.locator('.pnx-slide.is-active')).toHaveCount(1);
  await deck.locator('body').click({ position: { x: 20, y: 20 } });
  await deck.keyboard.press('PageDown');
  await expect.poll(() => notes.url(), { timeout: 15_000 }).toContain(`#${ids[1]}`);
  await notes.keyboard.press('PageDown');
  await expect.poll(() => deck.url(), { timeout: 15_000 }).toContain(`#${ids[2]}`);
});
