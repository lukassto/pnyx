import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The deck of examples/media is built with two accepted hosts and served by `pnyx serve`, whose
// sync server also joins the speaker page. YouTube is a stub: no test reaches the network. Each case
// runs once, nothing retries.
const BIN = join(process.cwd(), 'packages/cli/dist/bin.js');
const EXAMPLE = join(process.cwd(), 'examples/media');
const YOUTUBE = 'https://www.youtube-nocookie.com';
const LOCAL = 'http://localhost:5173';
const children: ChildProcess[] = [];
const servers: Server[] = [];

test.afterAll(() => {
  for (const child of children) child.kill();
  for (const server of servers) server.close();
});

/** A page of a demo app on a free port, and the number of times it was asked for. */
async function startDemoApp(): Promise<{ origin: string; hits: () => number }> {
  let hits = 0;
  const demo = createServer((_req, res) => {
    hits += 1;
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end('<!doctype html><title>Demo app</title><h1 id="app">Demo app</h1>');
  });
  servers.push(demo);
  await new Promise<void>((done) => demo.listen(0, '127.0.0.1', done));
  const address = demo.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  return { origin: `http://127.0.0.1:${port}`, hits: () => hits };
}

/** Copies the example, points its demo at the local app, builds it and serves the build. */
async function start(origin: string): Promise<{ deck: string; presenter: string }> {
  const project = mkdtempSync(join(tmpdir(), 'pnx-media-'));
  cpSync(EXAMPLE, project, { recursive: true, filter: (src) => !/[\\/]dist([\\/]|$)/.test(src) });
  const file = join(project, 'deck.md');
  writeFileSync(file, readFileSync(file, 'utf8').replace(LOCAL, origin));
  const accept = `youtube,${origin}`;
  const built = spawnSync(process.execPath, [BIN, 'build', '--cwd', project, '--no-lint', '--quiet', '--accept-network', accept]);
  expect(built.status, built.stderr.toString()).toBe(0);
  const port = 4800 + Math.floor(Math.random() * 400);
  const serve = spawn(process.execPath, [BIN, 'serve', 'dist', '--cwd', project, '--port', String(port), '--quiet', '--accept-network', accept], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  children.push(serve);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start')), 15_000);
    let text = '';
    serve.stdout.on('data', (chunk: Buffer) => {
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

const active = (page: Page): Promise<string | null> => page.locator('.pnx-slide.is-active').getAttribute('id');
const open = async (page: Page, url: string, slide: string): Promise<void> => {
  await page.goto(url.replace(/#.*$/, `#${slide}`));
  await expect(page.locator(`.pnx-slide.is-active#s-${slide}`)).toHaveCount(1);
};

test('a player is created by the click, once, and nothing is asked before', async ({ page }) => {
  const app = await startDemoApp();
  const links = await start(app.origin);
  const asked: string[] = [];
  await page.route(`${YOUTUBE}/**`, (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>player</title>' });
  });
  await open(page, links.deck, 'keynote-recording');
  await expect(page.locator('.pnx-slide.is-active .pnx-facade-play')).toBeVisible();
  expect(asked).toEqual([]);
  expect(await page.locator('iframe').count()).toBe(0);
  await page.locator('.pnx-slide.is-active .pnx-facade-play').click();
  const frame = page.locator('iframe');
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin');
  await expect(frame).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  await expect(frame).toHaveAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
  await expect.poll(() => asked.length).toBe(1);
  expect(asked[0]).toContain(`${YOUTUBE}/embed/aaaaaaaaaaa?`);
});

test('U opens the demo and returns to the same slide, and the speaker page shows the flag', async ({ browser }) => {
  const app = await startDemoApp();
  const links = await start(app.origin);
  const deck = await (await browser.newContext()).newPage();
  const notes = await (await browser.newContext()).newPage();
  await notes.goto(links.presenter);
  // The link carries the token of the sync server in its fragment, so it is opened as it is and the slide is chosen afterwards.
  await deck.goto(links.deck);
  await expect(deck.locator('.pnx-slide.is-active')).toHaveCount(1);
  // Both pages join the server after their load event. A key pressed before the deck page has
  // joined opens the demo only locally, and the first answer from the speaker page closes it again.
  await expect(notes.locator('.pnx-ui-status')).toContainText('Live');
  await deck.evaluate((id) => {
    window.location.hash = id;
  }, 'live-dashboard');
  await expect(deck.locator('.pnx-slide.is-active#s-live-dashboard')).toHaveCount(1);
  await expect(notes.locator('.pnx-demo-chip')).toBeHidden();
  const before = await active(deck);
  expect(app.hits()).toBe(0);
  await deck.keyboard.press('u');
  await expect(deck.locator('.pnx-demo-overlay iframe')).toHaveCount(1);
  await expect.poll(() => app.hits()).toBeGreaterThan(0);
  await expect(notes.locator('.pnx-demo-chip')).toBeVisible();
  await deck.keyboard.press('u');
  await expect(deck.locator('.pnx-demo-overlay')).toHaveCount(0);
  await expect(notes.locator('.pnx-demo-chip')).toBeHidden();
  expect(await active(deck)).toBe(before);
  await deck.keyboard.press('u');
  await expect(deck.locator('.pnx-demo-overlay')).toHaveCount(1);
  await deck.keyboard.press('Escape');
  await expect(deck.locator('.pnx-demo-overlay')).toHaveCount(0);
  expect(await active(deck)).toBe(before);
});

test('Space on a focused video does not leave the slide', async ({ page }) => {
  const app = await startDemoApp();
  const links = await start(app.origin);
  await open(page, links.deck, 'import-in-one-minute');
  // The Chromium of Playwright has no H.264, so the file never plays. The keys are what is under test.
  const video = page.locator('.pnx-slide.is-active video');
  await expect(video).toHaveCount(1);
  await video.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  expect(await active(page)).toBe('s-import-in-one-minute');
  await page.locator('body').focus();
  await video.evaluate((v) => v.blur());
  await page.keyboard.press('PageDown');
  await expect(page.locator('.pnx-slide.is-active#s-keynote-recording')).toHaveCount(1);
});
