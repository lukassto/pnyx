import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { chromium } from 'playwright-core';
import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHttpServer } from '../../src/adapters/server/app';
import type { RunningServer } from '@pnyx/app';

const SLIDES = [
  {
    id: 'one',
    title: 'Opening',
    steps: 0,
    notesText: 'Welcome everyone.\nSecond line.',
    timingSec: 60,
  },
  { id: 'two', title: 'The problem', steps: 2, notesText: 'Explain it.', timingSec: 60 },
  { id: 'three', title: 'The fix', steps: 0, notesText: '', timingSec: 60 },
];
const DATA = { deckId: 'abc', title: 'Talk', durationSec: 180, slides: SLIDES };
const haveChromium = (() => {
  try {
    return existsSync(chromium.executablePath());
  } catch {
    return false;
  }
})();

let server: RunningServer;
let browser: Browser;
let page: Page;
let n = 0;

const peer = (body: Record<string, unknown>) =>
  fetch(`http://127.0.0.1:${server.port}/__pnyx/command`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${server.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ v: 1, d: 'abc', id: 'peer', n: n++, l: 10 + n, ...body }),
  });
const text = (selector: string) => page.locator(selector).innerText();

describe.skipIf(!haveChromium)('phone clicker in a browser at 390 px', () => {
  beforeAll(async () => {
    const dir = path.join(mkdtempSync(path.join(tmpdir(), 'pnyx-clk-')), 'dist');
    mkdirSync(dir);
    writeFileSync(
      path.join(dir, 'index.html'),
      `<body><script type="application/json" id="pnx-data">${JSON.stringify(DATA)}</script></body>`,
    );
    const started = await createHttpServer().start({
      dir,
      port: 0,
      lan: false,
      lanHosts: [],
      live: false,
      scripts: { sync: '', edit: '' },
    });
    if (!started.ok) throw new Error('no server');
    server = started.value;
    browser = await chromium.launch();
    page = await (
      await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        // The clicker CSP forbids string evaluation, which waitForFunction with a string needs.
        bypassCSP: true,
      })
    ).newPage();
    await page.goto(`http://127.0.0.1:${server.port}/__pnyx/clicker#token=${server.token}`);
    await page.waitForFunction("document.getElementById('title').textContent.includes('Slide 1')");
  });
  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  it('shows the next slide title, the notes and big buttons', async () => {
    expect(await text('#title')).toContain('Slide 1 of 3');
    expect(await text('#next-title')).toBe('Next: The problem');
    expect(await text('#notes')).toContain('Welcome everyone.');
    for (const id of ['prev', 'next', 'black']) {
      const box = await page.locator(`#${id}`).boundingBox();
      expect(box?.height, id).toBeGreaterThanOrEqual(64);
      expect(box?.width, id).toBeGreaterThanOrEqual(64);
    }
    expect(await page.evaluate<number>('document.documentElement.scrollWidth')).toBeLessThanOrEqual(
      390,
    );
    const dir = process.env.PNYX_SHOTS_DIR;
    if (dir !== undefined) {
      mkdirSync(dir, { recursive: true });
      await page.screenshot({ path: path.join(dir, 'clicker-390.png') });
    }
  });

  it('toggles the blackout button and follows the audience state', async () => {
    expect(await text('#black')).toBe('Black');
    await page.locator('#black').click();
    expect(await text('#black')).toBe('Show');
    expect(await page.getAttribute('#black', 'aria-pressed')).toBe('true');
    await page.locator('#black').click();
    expect(await text('#black')).toBe('Black');
    await peer({ k: 'blackout', mode: 'white' });
    await page.waitForFunction("document.getElementById('black').textContent === 'Show'");
    await peer({ k: 'blackout', mode: 'none' });
    await page.waitForFunction("document.getElementById('black').textContent === 'Black'");
  });

  it('shows the pace against the plan', async () => {
    expect(await text('#pace')).toBe('');
    await peer({ k: 'timer', timer: { running: true, baseMs: 400_000, since: Date.now() } });
    await page.waitForFunction("document.getElementById('pace').className === 'behind'");
    expect(await text('#pace')).toMatch(/^\d\d:\d\d behind plan$/);
    await peer({ k: 'nav', slide: 2, step: 0, tEl: 0 });
    await page.waitForFunction("document.getElementById('title').textContent.includes('Slide 3')");
    expect(await text('#next-title')).toBe('Last slide');
    expect(await text('#notes')).toBe('No notes for this slide.');
    await peer({ k: 'timer', timer: { running: true, baseMs: 5_000, since: Date.now() } });
    await page.waitForFunction("document.getElementById('pace').className === 'ahead'");
    expect(await text('#pace')).toMatch(/ahead of plan$/);
    await peer({ k: 'nav', slide: 1, step: 0, tEl: 0 });
    await peer({ k: 'timer', timer: { running: true, baseMs: 70_000, since: Date.now() } });
    await page.waitForFunction("document.getElementById('pace').className === 'on'");
    expect(await text('#pace')).toBe('On pace');
  });

  it('keeps the toast in the flow above the notes and clears it after 4 seconds', async () => {
    await page.locator('#next').click();
    await page.waitForFunction("document.getElementById('toast').textContent !== ''");
    const toast = await page.locator('#toast').boundingBox();
    const notes = await page.locator('#notes').boundingBox();
    expect(toast).not.toBeNull();
    expect((toast?.y ?? 0) + (toast?.height ?? 0)).toBeLessThanOrEqual((notes?.y ?? 0) + 0.5);
    expect(
      await page.evaluate<string>("getComputedStyle(document.getElementById('toast')).position"),
    ).toBe('static');
    await page.waitForFunction("document.getElementById('toast').textContent === ''", undefined, {
      timeout: 6000,
    });
  });
});
