import { ok } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import type { BroadcastEvent, ServeOptions, ServerPort } from '../../src/ports';
import { devService } from '../../src/services/dev';
import { serveService } from '../../src/services/serve';
import type { ServeInfo } from '../../src/services/serve';
import { makeDeps } from '../../src/testing/deps';
import { textOf } from '../../src/testing/memory-fs';

function fakeServer() {
  const started: ServeOptions[] = [];
  const events: BroadcastEvent[] = [];
  let closed = false;
  const port: ServerPort = {
    start: (o) =>
      Promise.resolve(
        (started.push(o),
        ok({
          port: 4000,
          token: 'tok',
          broadcast: (e) => void events.push(e),
          close: () => Promise.resolve(void (closed = true)),
        })),
      ),
  };
  return { port, started, events, isClosed: () => closed, isStarted: () => started.length > 0 };
}

describe('serveService', () => {
  it('refuses a folder without a build', async () => {
    const { deps } = makeDeps();
    const r = await serveService(deps, {
      dir: 'dist',
      port: 1,
      lan: false,
      announce: () => undefined,
      signal: new AbortController().signal,
    });
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_SERVE_NO_BUILD');
  });

  it('serves loopback by default and prints no clicker link', async () => {
    const srv = fakeServer();
    const { deps } = makeDeps({ 'dist/index.html': '<html>' }, { server: srv.port });
    const abort = new AbortController();
    let info: ServeInfo | undefined;
    const done = serveService(deps, {
      dir: 'dist',
      port: 4000,
      lan: false,
      announce: (i) => {
        info = i;
        abort.abort();
      },
      signal: abort.signal,
    });
    expect((await done).ok).toBe(true);
    expect(srv.started[0]).toMatchObject({ lan: false, lanHosts: [], live: false });
    expect(info?.clickerUrl).toBeUndefined();
    expect(info?.presenterUrl).toBe('http://127.0.0.1:4000/notes.html#token=tok');
    expect(info?.deckUrl).toBe('http://127.0.0.1:4000/index.html#token=tok');
    expect(srv.isClosed()).toBe(true);
  });

  it('with lan prints the clicker URL with the token in the fragment and a QR code', async () => {
    const srv = fakeServer();
    const { deps } = makeDeps({ 'dist/index.html': '<html>' }, { server: srv.port });
    const abort = new AbortController();
    let info: ServeInfo | undefined;
    await serveService(deps, {
      dir: 'dist',
      port: 4000,
      lan: true,
      announce: (i) => {
        info = i;
        abort.abort();
      },
      signal: abort.signal,
    });
    expect(info?.clickerUrl).toBe('http://192.168.1.20:4000/__pnyx/clicker#token=tok');
    expect(info?.qr.length).toBeGreaterThan(10);
    expect(srv.started[0]?.lanHosts).toEqual(['192.168.1.20']);
  });
});

/** Waits until a condition holds, checking on every macrotask, instead of sleeping a fixed time. */
const until = async (condition: () => boolean): Promise<void> => {
  for (let i = 0; i < 2000 && !condition(); i++) await new Promise((r) => setImmediate(r));
  expect(condition()).toBe(true);
};

describe('devService', () => {
  it('rebuilds on change, reloads on success and toasts on failure', async () => {
    const srv = fakeServer();
    let trigger: () => void = () => undefined;
    let ignored: readonly string[] = [];
    const watcher = {
      watch: (_r: string, i: readonly string[], cb: () => void) => (
        (trigger = cb),
        (ignored = i),
        () => undefined
      ),
    };
    const { deps, fs } = makeDeps(undefined, { server: srv.port, watcher });
    const abort = new AbortController();
    const reports: string[] = [];
    const run = devService(deps, {
      deck: 'deck.md',
      output: 'dist',
      port: 4000,
      signal: abort.signal,
      announce: () => undefined,
      report: (t, bad) => void reports.push(`${bad ? 'bad' : 'ok'}:${t}`),
    });
    await until(() => srv.started.length > 0 && srv.isStarted());
    expect(srv.started[0]?.live).toBe(true);
    expect(srv.started[0]?.layouts).toBeDefined();
    expect(fs.files.has('dist/index.html')).toBe(true);
    trigger();
    await until(() => srv.events.length === 1);
    expect(srv.events.at(-1)?.name).toBe('reload');
    // Saving a presenter layout in the project must not reload the speaker page.
    expect(ignored).toContain('presenter-layouts');
    await fs.writeText('deck.md', 'broken');
    trigger();
    await until(() => srv.events.length === 2);
    expect(srv.events.at(-1)).toMatchObject({ name: 'toast', payload: { bad: true } });
    abort.abort();
    expect((await run).ok).toBe(true);
    expect(srv.isClosed()).toBe(true);
    expect(reports.some((r) => r.startsWith('bad:'))).toBe(true);
  });
  it('writes .pnyx/session.pnyx with the token while it runs and removes it at the end', async () => {
    const srv = fakeServer();
    const { deps, fs } = makeDeps(undefined, { server: srv.port });
    const abort = new AbortController();
    const run = devService(deps, {
      deck: 'deck.md',
      output: 'dist',
      port: 4000,
      signal: abort.signal,
      announce: () => undefined,
      report: () => undefined,
    });
    await until(() => fs.files.has('.pnyx/session.pnyx'));
    const info = JSON.parse(textOf(fs, '.pnyx/session.pnyx') ?? '{}') as Record<string, unknown>;
    expect(info).toMatchObject({ v: 1, pid: 4242, lan: false });
    expect(typeof info.token).toBe('string');
    abort.abort();
    await run;
    expect(fs.files.has('.pnyx/session.pnyx')).toBe(false);
  });
});
