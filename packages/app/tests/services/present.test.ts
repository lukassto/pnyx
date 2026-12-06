import { fail, ok } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import type { OpenerPort, ServerPort } from '../../src/ports';
import type { WindowRequest } from '../../src/present/plan';
import { problem } from '../../src/errors';
import { createDeckWindow } from '../../src/present/window';
import { planWindow } from '../../src/present/plan';
import { presentService } from '../../src/services/present';
import { makeDeps } from '../../src/testing/deps';
import { fakeLauncher } from '../../src/testing/window-launcher';

const base: WindowRequest = { browser: 'auto', profile: 'temp', fullscreen: false };

function setup(over: {
  installed?: string[];
  now?: () => number;
  request?: Partial<WindowRequest>;
}) {
  const launcher = fakeLauncher({ installed: over.installed ?? ['google-chrome-stable'] });
  const opened: string[] = [];
  const opener: OpenerPort = {
    open: (url) => {
      opened.push(url);
      return Promise.resolve(ok(undefined));
    },
  };
  let closed = false;
  const server: ServerPort = {
    start: () =>
      Promise.resolve(
        ok({
          port: 4000,
          token: 'tok',
          broadcast: () => undefined,
          close: () => Promise.resolve(void (closed = true)),
        }),
      ),
  };
  let tick = 0;
  const { deps } = makeDeps(undefined, {
    server,
    opener,
    windows: launcher.port,
    clock: { now: over.now ?? (() => (tick += 10_000)) },
  });
  const abort = new AbortController();
  const reports: string[] = [];
  let announced = 0;
  const run = presentService(deps, {
    deck: 'deck.md',
    output: 'dist',
    port: 4000,
    open: true,
    lint: false,
    signal: abort.signal,
    announce: () => {
      announced++;
    },
    report: (t, bad) => void reports.push(`${bad ? 'bad' : 'ok'}:${t}`),
    window: { ...base, ...over.request },
  });
  return {
    launcher,
    opened,
    abort,
    reports,
    run,
    isClosed: () => closed,
    announced: () => announced,
  };
}

const until = async (condition: () => boolean): Promise<void> => {
  for (let i = 0; i < 2000 && !condition(); i++) await new Promise((r) => setImmediate(r));
  expect(condition()).toBe(true);
};

describe('presentService', () => {
  it('opens the app window and the speaker page, and cleans up on Ctrl+C', async () => {
    const t = setup({});
    await until(() => t.launcher.starts.length === 1);
    const start = t.launcher.starts[0];
    expect(start?.file).toBe('google-chrome-stable');
    expect(start?.outlive).toBe(false);
    expect(start?.args[0]).toBe('--app=http://127.0.0.1:4000/index.html#token=tok');
    expect(start?.args).toContain('--user-data-dir=/tmp/pnyx-window-0');
    await until(() => t.opened.length === 1);
    expect(t.opened[0]).toBe('http://127.0.0.1:4000/notes.html#token=tok');
    t.abort.abort();
    expect((await t.run).ok).toBe(true);
    expect(t.launcher.stopped).toEqual([2000]);
    expect(t.launcher.removed).toEqual(['/tmp/pnyx-window-0']);
    expect(t.isClosed()).toBe(true);
    expect(t.reports[0]).toContain('Google Chrome as an app window');
  });

  it('stops the server when the person closes the window', async () => {
    const t = setup({});
    await until(() => t.launcher.starts.length === 1);
    t.launcher.closeWindow();
    expect((await t.run).ok).toBe(true);
    expect(t.reports.some((r) => r.includes('Deck window closed'))).toBe(true);
    expect(t.launcher.removed).toEqual(['/tmp/pnyx-window-0']);
    expect(t.isClosed()).toBe(true);
  });

  it('keeps serving when the browser ends right after the start', async () => {
    let t0 = 0;
    const t = setup({ now: () => (t0 += 5) });
    await until(() => t.launcher.starts.length === 1);
    t.launcher.closeWindow(3);
    await until(() => t.reports.some((r) => r.includes('ended') && r.startsWith('bad:')));
    expect(t.isClosed()).toBe(false);
    t.abort.abort();
    await t.run;
    expect(t.isClosed()).toBe(true);
  });

  it('leaves a running browser alone with profile none', async () => {
    const t = setup({ request: { profile: 'none' } });
    await until(() => t.launcher.starts.length === 1);
    expect(t.launcher.starts[0]?.outlive).toBe(true);
    expect(t.launcher.starts[0]?.args.some((a) => a.startsWith('--user-data-dir'))).toBe(false);
    t.launcher.closeWindow();
    await new Promise((r) => setImmediate(r));
    expect(t.isClosed()).toBe(false);
    t.abort.abort();
    await t.run;
    expect(t.launcher.stopped).toEqual([]);
    expect(t.launcher.profiles).toEqual([]);
  });

  it('uses the system opener for default and without any known browser', async () => {
    const forced = setup({ request: { browser: 'default' } });
    await until(() => forced.opened.length === 2);
    expect(forced.opened[0]).toBe('http://127.0.0.1:4000/index.html#token=tok');
    forced.abort.abort();
    await forced.run;
    const none = setup({ installed: [] });
    await until(() => none.opened.length === 2);
    expect(none.launcher.starts).toEqual([]);
    expect(none.reports[0]).toContain('no known browser was found');
    none.abort.abort();
    await none.run;
  });

  it('fails before building when a named browser is missing', async () => {
    const t = setup({ installed: [], request: { browser: 'brave' } });
    const r = await t.run;
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_PRESENT_NO_BROWSER');
    expect(t.announced()).toBe(0);
  });

  it('stops cleanly when Ctrl+C comes before the server is up', async () => {
    const t = setup({});
    t.abort.abort();
    expect((await t.run).ok).toBe(true);
    expect(t.launcher.profiles.length).toBe(t.launcher.removed.length);
  });
});

describe('the deck window on its own', () => {
  const plan = (launcher: ReturnType<typeof fakeLauncher>) => {
    const made = planWindow(launcher.port, base, false);
    if (!made.ok) throw new Error('no plan');
    return made.value;
  };
  const windowOver = (launcher: ReturnType<typeof fakeLauncher>, port = launcher.port) => {
    const reports: string[] = [];
    const deckWindow = createDeckWindow(
      {
        launcher: port,
        opener: undefined,
        clock: { now: () => 0 },
        report: (t) => void reports.push(t),
        onClosed: () => undefined,
      },
      plan(launcher),
    );
    return { deckWindow, reports };
  };

  it('refuses a URL that is not the local deck', async () => {
    const l = fakeLauncher({ installed: ['chromium'] });
    const { deckWindow, reports } = windowOver(l);
    await deckWindow.open('https://example.com/');
    expect(l.starts).toEqual([]);
    expect(reports[0]).toBe('not a local deck URL: https://example.com/');
  });

  it('removes the profile and tells the person when the browser cannot start', async () => {
    const l = fakeLauncher({ installed: ['chromium'] });
    const failing = {
      ...l.port,
      start: () =>
        Promise.resolve(fail([problem('E_CLI_OPEN_FAILED', { detail: 'denied', url: '' })])),
    };
    const { deckWindow, reports } = windowOver(l, failing);
    await deckWindow.open('http://127.0.0.1:4000/index.html#token=t');
    expect(l.removed).toEqual(['/tmp/pnyx-window-0']);
    expect(reports[0]).toBe(
      'Could not open the browser: denied Open the deck by hand: http://127.0.0.1:4000/index.html#token=t',
    );
  });

  it('reports a profile folder that cannot be made and starts nothing', async () => {
    const l = fakeLauncher({ installed: ['chromium'] });
    const failing = {
      ...l.port,
      createProfile: () =>
        Promise.resolve(fail([problem('E_FS_IO', { path: '/tmp', detail: 'full' })])),
    };
    const { deckWindow, reports } = windowOver(l, failing);
    await deckWindow.open('http://127.0.0.1:4000/index.html');
    expect(l.starts).toEqual([]);
    expect(reports[0]).toContain('full');
  });

  it('says that macOS keeps the browser running', () => {
    const l = fakeLauncher({
      platform: 'darwin',
      installed: ['/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'],
    });
    const lines = plan(l).lines;
    expect(lines[1]).toContain('On macOS a browser keeps running');
  });

  it('closing twice is harmless', async () => {
    const l = fakeLauncher({ installed: ['chromium'] });
    const { deckWindow } = windowOver(l);
    await deckWindow.open('http://127.0.0.1:4000/index.html');
    await deckWindow.close();
    await deckWindow.close();
    expect(l.stopped).toEqual([2000]);
    expect(l.removed).toEqual(['/tmp/pnyx-window-0']);
  });
});
