import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { type Server, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Page, expect, test } from '@playwright/test';
import { EDIT_RUNTIME_JS } from '../packages/runtime/src/index';
import { writeFixture } from './helpers/runtime-fixture';
import { idle } from './helpers/settle';
import { stagePoint } from './helpers/stage';

const MAGENTA = 'oklch(0.6 0.26 345)';

interface Pair {
  deck: Page;
  notes: Page;
  urls: { deck: string; notes: string };
  errors: string[];
}

async function open(ctx: BrowserContext, query = ''): Promise<Pair> {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-ux-')));
  const errors: string[] = [];
  const deck = await ctx.newPage();
  const notes = await ctx.newPage();
  for (const p of [deck, notes]) p.on('pageerror', (e) => errors.push(e.message));
  await deck.goto(urls.deck);
  await notes.goto(urls.notes + query);
  await notes.getByRole('button', { name: 'Got it' }).click();
  return { deck, notes, urls, errors };
}

const dropPin = async (notes: Page, fx = 0.3, fy = 0.4): Promise<void> => {
  const p = await stagePoint(notes, fx, fy);
  await notes.mouse.move(p.x, p.y);
  await notes.mouse.down();
  await notes.mouse.up();
};

test.describe('marks', () => {
  test('mark mode gives feedback at once: armed button, hint pill and ghost pin', async ({ context }) => {
    const { notes, errors } = await open(context);
    await notes.keyboard.press('m');
    await expect(notes.locator('.pnx-tool[data-tool="mark"]')).toHaveClass(/is-on/);
    await expect(notes.locator('.pnx-hint')).toContainText('Click to drop a pin');
    await expect(notes.locator('.pnx-hint')).toContainText('Esc');
    const p = await stagePoint(notes, 0.3, 0.4);
    await notes.mouse.move(p.x, p.y, { steps: 3 });
    const ghost = (await notes.locator('.pnx-preview-current .pnx-ghost').boundingBox())!;
    // The pin tip sits on the pointer: offset (-4, -20) of a 24px pin.
    expect(Math.abs(ghost.x + 4 - p.x)).toBeLessThan(3);
    expect(Math.abs(ghost.y + 20 - p.y)).toBeLessThan(3);
    // Marks are free: nothing on the slide is picked, so no hover box and no block name appear.
    await notes.mouse.move(p.x, p.y + 10);
    await expect(notes.locator('.pnx-preview-current .pnx-region')).toBeHidden();
    await notes.keyboard.press('Escape');
    await expect(notes.locator('.pnx-hint')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('a click drops a magenta numbered pin that shows on both pages, a drag draws a box', async ({ context }) => {
    const { deck, notes } = await open(context);
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('m');
    await dropPin(notes);
    const pin = notes.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)');
    await expect(pin).toHaveText('1');
    const scale = await notes.locator('.pnx-preview-current .pnx-viewport').evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--pnx-scale')));
    await expect.poll(async () => Math.round((await pin.boundingBox())!.width)).toBe(24);
    expect(scale).toBeGreaterThan(0);
    const probe = await pin.evaluate((el, magenta) => {
      const swatch = document.createElement('i');
      swatch.style.background = magenta;
      document.body.append(swatch);
      const want = getComputedStyle(swatch).backgroundColor;
      swatch.remove();
      return { got: getComputedStyle(el).backgroundColor, want };
    }, MAGENTA);
    expect(probe.got).toBe(probe.want);
    await expect(notes.locator('.pnx-toast')).toContainText('Mark 1 added');
    await expect(notes.locator('.pnx-toast-action')).toHaveText('Undo');
    await expect(notes.locator('.pnx-bubble, .pnx-bubble-input, .pnx-idea-row')).toHaveCount(0);
    await expect(notes.locator('.pnx-tab[data-tab="marks"] .pnx-count')).toHaveText('1');
    await expect(deck.locator('.pnx-stage > .pnx-overlay .pnx-mark-pin:not(.pnx-ghost)')).toHaveText('1');

    const a = await stagePoint(notes, 0.5, 0.55);
    const b = await stagePoint(notes, 0.8, 0.85);
    await notes.mouse.move(a.x, a.y);
    await notes.mouse.down();
    await notes.mouse.move(b.x, b.y, { steps: 5 });
    await expect(notes.locator('.pnx-preview-current .pnx-region .pnx-tag')).toHaveText('2');
    await notes.mouse.up();
    const mark = notes.locator('.pnx-preview-current .pnx-mark-box');
    await expect(mark.locator('b')).toHaveText('2');
    await idle(notes);
    const r = (await mark.boundingBox())!;
    expect(Math.abs(r.x - a.x)).toBeLessThan(2.5);
    expect(Math.abs(r.width - (b.x - a.x))).toBeLessThan(2.5);
    await expect(deck.locator('.pnx-stage > .pnx-overlay .pnx-mark-box')).toHaveCount(1);
  });

  test('marks survive a reload and slide changes, and slide 2 has none', async ({ context }) => {
    const { notes } = await open(context);
    await notes.keyboard.press('m');
    await dropPin(notes);
    await notes.keyboard.press('Escape');
    await notes.getByRole('tab', { name: /Marks/ }).click();
    await expect(notes.locator('.pnx-mtext')).toHaveText('Pin');
    await notes.clock.install();
    await notes.clock.runFor(400);
    await notes.reload();
    await expect(notes.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)')).toHaveText('1');
    await notes.getByRole('tab', { name: /Marks/ }).click();
    await expect(notes.locator('.pnx-mtext')).toHaveText('Pin');
    await notes.evaluate(() => (document.activeElement as HTMLElement).blur());
    for (let i = 0; i < 4; i++) await notes.keyboard.press('ArrowRight');
    await expect(notes.locator('.pnx-preview-current .pnx-mark')).toHaveCount(0);
    for (let i = 0; i < 4; i++) await notes.keyboard.press('ArrowLeft');
    await expect(notes.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)')).toHaveText('1');
  });

  test('hovering a row lights the pin, hovering the pin lights the row, delete has undo with the same number', async ({ context }) => {
    const { notes } = await open(context);
    await notes.keyboard.press('m');
    await dropPin(notes, 0.3, 0.4);
    await dropPin(notes, 0.6, 0.6);
    await notes.keyboard.press('Escape');
    await notes.getByRole('tab', { name: /Marks/ }).click();
    await notes.locator('.pnx-mrow').first().hover();
    const pin = notes.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)').first();
    await expect(pin).toHaveAttribute('data-hover', '');
    await expect(notes.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)').nth(1)).toHaveCSS('opacity', '0.35');
    await notes.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)').nth(1).hover();
    await expect(notes.locator('.pnx-mrow').nth(1)).toHaveAttribute('data-hover', '');
    await notes.locator('.pnx-mrow').first().hover();
    await notes.locator('.pnx-mdel').first().click();
    await expect(notes.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)')).toHaveCount(1);
    await expect(notes.locator('.pnx-toast')).toContainText('Mark 1 deleted');
    await notes.locator('.pnx-toast-action').click();
    await expect(notes.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)')).toHaveCount(2);
    await expect(notes.locator('.pnx-mrow .pnx-pin-n').first()).toHaveText('1');
  });

  test('marks show on the deck by default and the private switch hides them within 300 ms', async ({ context }) => {
    const { deck, notes } = await open(context);
    await notes.keyboard.press('m');
    await dropPin(notes);
    await expect(deck.locator('.pnx-stage > .pnx-overlay .pnx-mark')).toHaveCount(1);
    await notes.getByRole('button', { name: 'Settings' }).click();
    const row = notes.locator('.pnx-srow', { hasText: 'Show marks on the deck' });
    await row.getByRole('button', { name: 'Off', exact: true }).click();
    await expect(deck.locator('.pnx-stage > .pnx-overlay .pnx-mark')).toHaveCount(0, { timeout: 300 });
    await row.getByRole('button', { name: 'On', exact: true }).click();
    await expect(deck.locator('.pnx-stage > .pnx-overlay .pnx-mark')).toHaveCount(1, { timeout: 300 });
  });
});

test.describe('views and settings', () => {
  test('the switcher changes ?mode= and keeps the slide, a deck link opens the deck only', async ({ context }) => {
    const { deck, notes, urls } = await open(context);
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await notes.getByRole('button', { name: 'Split' }).click();
    await expect(notes).toHaveURL(/mode=split/);
    await expect(notes).toHaveURL(/#s1/);
    await notes.getByRole('button', { name: 'Presenter' }).click();
    await expect(notes).toHaveURL(/mode=presenter/);
    await notes.getByRole('button', { name: 'Deck' }).click();
    await notes.waitForURL(/index\.html\?mode=deck/);
    await expect(notes).toHaveURL(/#s1/);
    await expect(notes.locator('.pnx-slide.is-active h2')).toHaveText('Write a deck as data');
    await expect(notes.locator('.pnx-speaker')).toHaveCount(0);
    await notes.close();
    await deck.close();
    const other = await context.newPage();
    await other.goto(`${urls.notes}?mode=deck&step=1#s2`);
    await other.waitForURL(/index\.html\?mode=deck/);
    await expect(other).toHaveURL(/step=1/);
    await expect(other.locator('.pnx-slide.is-active h2')).toHaveText('Pick a theme');
    await expect(other.locator('.pnx-speaker')).toHaveCount(0);
  });

  test('split view drives deck and presenter from one window and one session', async ({ context }) => {
    const { notes } = await open(context, '?mode=split');
    await expect(notes.locator('.pnx-speaker')).toHaveAttribute('data-view', 'split');
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await expect(notes.locator('.pnx-caption-text')).toContainText('Now 2 /');
    await expect(notes.locator('.pnx-caption-text')).toContainText('Write a deck as data');
    await expect(notes.locator('.pnx-preview-current .pnx-slide h2')).toHaveText('Write a deck as data');
    await expect(notes.locator('.pnx-preview-next .pnx-slide h2')).toHaveText('Pick a theme');
  });

  test('settings persist across a reload, reset restores the default, timer mode changes the display', async ({ context }) => {
    const { notes } = await open(context);
    await notes.getByRole('button', { name: 'Settings' }).click();
    const range = notes.locator('.pnx-settings input[type="range"]').first();
    await range.fill('2.2');
    await expect(notes.locator('.pnx-notes-body')).toHaveCSS('font-size', /3[0-9.]+px/);
    await notes.locator('.pnx-settings .pnx-seg', { hasText: 'Remaining' }).click();
    await expect(notes.locator('.pnx-plan')).toHaveText('');
    await notes.reload();
    await notes.getByRole('button', { name: 'Settings' }).click();
    await expect(notes.locator('.pnx-settings input[type="range"]').first()).toHaveValue('2.2');
    await notes.locator('.pnx-srow', { hasText: 'Notes text size' }).getByRole('button', { name: /Reset/ }).click();
    await expect(notes.locator('.pnx-settings input[type="range"]').first()).toHaveValue('1.5');
    await notes.keyboard.press('Escape');
    await notes.getByRole('button', { name: 'Synced with the deck' }).or(notes.locator('.pnx-status')).click();
    await expect(notes.locator('.pnx-sync-panel')).toContainText('Browser channel');
  });

  test('the intro banner shows once, ? opens the help with every key on both pages', async ({ context }) => {
    const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-ux-')));
    const notes = await context.newPage();
    await notes.goto(urls.notes);
    await expect(notes.locator('.pnx-banner')).toContainText('Split: big slide');
    await notes.getByRole('button', { name: 'Got it' }).click();
    await notes.reload();
    await expect(notes.locator('.pnx-banner')).toHaveCount(0);
    await notes.keyboard.press('?');
    for (const key of ['Laser pointer', 'Marks: click for a pin', 'Switch view', 'Show or hide marks', 'Edit the notes'])
      await expect(notes.locator('.pnx-help')).toContainText(key);
    await notes.keyboard.press('Escape');
    const deck = await context.newPage();
    await deck.goto(urls.deck);
    await deck.keyboard.press('?');
    await expect(deck.locator('.pnx-help')).toContainText('Open the speaker window');
    await expect(deck.locator('.pnx-help')).toContainText('?mode=deck');
  });

  test('a phone gets one column with tabs and a sticky tool bar, and a tap drops a mark', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const { notes } = await open(ctx);
    await expect(notes.locator('.pnx-tabs')).toBeVisible();
    const bar = (await notes.locator('.pnx-tools').boundingBox())!;
    expect(bar.y + bar.height).toBeGreaterThan(830);
    const overflow = await notes.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await notes.locator('.pnx-tool[data-tool="mark"]').tap();
    const p = await stagePoint(notes, 0.4, 0.4);
    await notes.touchscreen.tap(p.x, p.y);
    await expect(notes.locator('.pnx-preview-current .pnx-mark-pin:not(.pnx-ghost)')).toHaveText('1');
    await ctx.close();
  });

  test('stays alive inside an iframe', async ({ context }) => {
    const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-ux-')));
    const host = await context.newPage();
    const errors: string[] = [];
    host.on('pageerror', (e) => errors.push(e.message));
    const hostFile = urls.notes.replace('notes.html', 'host.html');
    writeFileSync(hostFile.replace('file://', ''), `<iframe id="f" src="notes.html?mode=split" width="1100" height="700"></iframe>`);
    await host.goto(hostFile);
    const frame = host.frameLocator('#f');
    await expect(frame.locator('.pnx-speaker')).toBeVisible();
    // In Split the slide list sits beside the notes, so it needs no tab.
    await frame.locator('.pnx-pane-slides .pnx-thumb').nth(3).click();
    await expect(frame.locator('.pnx-pane-slides .pnx-thumb.is-current b')).toHaveText('4');
    expect(errors).toEqual([]);
  });
});

test.describe('editing under pnyx dev', () => {
  let server: Server;
  let base = '';
  const state = { notes: 'First **note**', hash: 'h0', posts: [] as Record<string, unknown>[], stale: false, tokens: [] as (string | undefined)[] };

  test.beforeEach(async () => {
    const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-dev-')));
    const dir = urls.notes.replace('file://', '').replace(/notes\.html$/, '');
    state.notes = 'First **note**';
    state.hash = 'h0';
    state.posts = [];
    state.stale = false;
    state.tokens = [];
    server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://x');
      const json = (code: number, body: unknown): void => {
        res.writeHead(code, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(body));
      };
      if (url.pathname === '/__pnyx/live.js') return void res.writeHead(200, { 'Content-Type': 'text/javascript' }).end('');
      if (url.pathname === '/__pnyx/edit.js') return void res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(EDIT_RUNTIME_JS);
      if (url.pathname === '/__pnyx/capabilities') return json(200, { edit: '/__pnyx/edit', marks: '/__pnyx/marks' });
      if (url.pathname === '/__pnyx/edit' || url.pathname === '/__pnyx/marks') {
        state.tokens.push(req.headers.authorization);
        if (req.headers.authorization !== 'Bearer secret') return json(401, { error: 'token' });
        if (req.method === 'GET') return json(200, { text: state.notes, baseHash: state.hash });
        let body = '';
        req.on('data', (c: Buffer) => (body += c.toString()));
        req.on('end', () => {
          const parsed = JSON.parse(body) as Record<string, unknown>;
          state.posts.push(parsed);
          if (url.pathname === '/__pnyx/marks') return json(200, { ok: true });
          if (state.stale || parsed.baseHash !== state.hash) return json(409, { error: 'stale' });
          state.notes = (parsed.patch as { text: string }).text;
          state.hash = `h${state.posts.length}`;
          json(200, { baseHash: state.hash });
        });
        return;
      }
      const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      try {
        const html = readFileSync(join(dir, file), 'utf8').replace('</body>', '<script src="/__pnyx/live.js"></script></body>');
        res.writeHead(200, { 'Content-Type': 'text/html' }).end(html);
      } catch {
        res.writeHead(404).end('no');
      }
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  test.afterEach(async () => {
    await new Promise<void>((r) => server.close(() => r()));
  });

  test('edits the notes in place, autosaves with the token, undoes, and reports a stale file', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/notes.html#token=secret`);
    await page.getByRole('button', { name: 'Got it' }).click();
    await expect(page.locator('[data-dev]')).toHaveCount(1);
    await page.keyboard.press('Shift+E');
    const area = page.locator('.pnx-notes-edit');
    await expect(area).toHaveValue('First **note**');
    if (process.env.PNYX_SHOTS) await page.screenshot({ path: join(process.env.PNYX_SHOTS, 'edit-mode.png') });
    await area.fill('First **note** and more');
    await expect(page.locator('.pnx-save')).toHaveText(/Saved \d\d:\d\d/, { timeout: 3000 });
    expect(state.notes).toBe('First **note** and more');
    await expect(page.locator('.pnx-toast')).toContainText('Saved notes of slide 1');
    await page.locator('.pnx-toast-action').click();
    await expect(page.locator('.pnx-save')).toHaveText(/Saved/, { timeout: 3000 });
    await expect.poll(() => state.notes).toBe('First **note**');
    // Typing does not trigger shortcuts.
    await area.pressSequentially('mdb');
    await expect(page.locator('.pnx-preview-current')).toHaveAttribute('data-tool', 'pointer');
    await expect(page.locator('.pnx-screen')).toBeHidden();
    // The file changed on disk meanwhile.
    state.stale = true;
    await area.fill('mine');
    await expect(page.locator('.pnx-toast')).toContainText('deck.md changed on disk', { timeout: 3000 });
    await expect(area).toHaveValue('mine');
    expect(errors).toEqual([]);
  });

  test('refuses edits without a token and writes the marks file', async ({ page }) => {
    await page.goto(`${base}/notes.html`);
    await page.getByRole('button', { name: 'Got it' }).click();
    await expect(page.locator('[data-dev]')).toHaveCount(1);
    await page.keyboard.press('Shift+E');
    await page.locator('.pnx-notes-edit').fill('no token');
    await expect(page.locator('.pnx-toast')).toContainText('refused the edit', { timeout: 3000 });
    expect(state.tokens.every((t) => t === undefined)).toBe(true);
    await page.goto(`${base}/notes.html?again=1#token=secret`);
    await expect(page.locator('[data-dev]')).toHaveCount(1);
    await page.keyboard.press('m');
    const p = await stagePoint(page, 0.3, 0.4);
    await page.mouse.click(p.x, p.y);
    await expect.poll(() => state.posts.some((b) => Array.isArray(b.marks) && JSON.stringify(b).includes('"kind":"pin"')), { timeout: 3000 }).toBe(true);
  });

  test('a static page makes no request to a dev server', async ({ context }) => {
    const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-static-')));
    const page = await context.newPage();
    const seen: string[] = [];
    page.on('request', (r) => seen.push(r.url()));
    await page.goto(urls.notes);
    await page.waitForLoadState('networkidle');
    expect(seen.filter((u) => u.includes('__pnyx'))).toEqual([]);
    await expect(page.locator('[data-dev]')).toHaveCount(0);
  });
});
