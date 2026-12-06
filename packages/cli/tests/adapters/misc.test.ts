import { mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findConfigFile } from '../../src/adapters/config-finder';
import { createHub } from '../../src/adapters/server/hub';
import { readVersion } from '../../src/adapters/version';
import { createNetwork, createWatcher, isIgnored } from '../../src/adapters/watcher';

const tmp = () => realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-misc-')));

describe('config finder', () => {
  const files: Record<string, string> = {
    '/a/pnyx.config.yaml': 'output: x',
    '/b/other.yaml': 'y',
  };
  const deps = {
    path: path.posix,
    readFile: (p: string) =>
      files[p] === undefined ? Promise.reject(new Error('ENOENT')) : Promise.resolve(files[p]),
  };
  it('walks up to the nearest config', async () => {
    expect(await findConfigFile(deps, '/a/b/c')).toEqual({
      dir: '/a',
      file: '/a/pnyx.config.yaml',
      text: 'output: x',
    });
    expect(await findConfigFile(deps, '/b/c')).toBeUndefined();
  });
  it('reads an explicit file', async () => {
    expect((await findConfigFile(deps, '/b', '../a/pnyx.config.yaml'))?.dir).toBe('/a');
  });
});

describe('watcher', () => {
  it('reports a change in the folder', async () => {
    const dir = tmp();
    let stop = (): void => undefined;
    let timer: NodeJS.Timeout | undefined;
    const changed = new Promise<void>((resolve) => {
      stop = createWatcher(20).watch(dir, [], resolve);
      // The OS watcher can need a moment to arm, so write until it reports instead of once.
      timer = setInterval(() => writeFileSync(path.join(dir, 'deck.md'), String(Date.now())), 25);
    });
    await changed;
    clearInterval(timer);
    stop();
  }, 15_000);
  it('ignores output folders, temporary files and dot-git style folders', () => {
    const skip = new Set(['dist', 'node_modules']);
    expect(isIgnored('dist/index.html', skip)).toBe(true);
    expect(isIgnored('a\\node_modules\\x.js', skip)).toBe(true);
    expect(isIgnored('deck.md.ab12.tmp', skip)).toBe(true);
    expect(isIgnored('deck.md', skip)).toBe(false);
    expect(isIgnored('distant/x.md', skip)).toBe(false);
  });
  it('lists LAN addresses without internal ones', () => {
    for (const a of createNetwork().lanAddresses()) expect(a).not.toBe('127.0.0.1');
  });
});

describe('small adapters', () => {
  it('reads the package version', async () => {
    expect(await readVersion()).toMatch(/^\d+\.\d+\.\d+/);
  });
  it('hub fans out events and drops closed clients', () => {
    const hub = createHub();
    const written: string[] = [];
    const handlers: (() => void)[] = [];
    const res = {
      write: (t: string) => written.push(t),
      on: (_e: string, h: () => void) => handlers.push(h),
      end: () => undefined,
    };
    hub.add(res as never);
    hub.send({ name: 'toast', data: 'a\nb' });
    hub.heartbeat();
    expect(written[0]).toBe('event: toast\ndata: a\ndata: b\n\n');
    expect(written[1]).toBe(': ping\n\n');
    handlers[0]?.();
    expect(hub.size()).toBe(0);
    hub.closeAll();
  });
});
