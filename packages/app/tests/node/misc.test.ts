import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createPlaywrightBrowser } from '../../src/node/browser-playwright';
import { createNodeFs } from '../../src/node/fs-node';
import { createLog, createSystem } from '../../src/node/system';
import { walk } from '../../src/services/fs-util';
import { memoryFs } from '../../src/testing/memory-fs';

const tmp = () => realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-misc-')));

describe('node fs list, exists and remove', () => {
  it('lists sorted entries and reports kinds', async () => {
    const dir = tmp();
    mkdirSync(path.join(dir, 'sub'));
    writeFileSync(path.join(dir, 'b.txt'), '');
    writeFileSync(path.join(dir, 'a.txt'), '');
    const fs = createNodeFs(dir);
    const r = await fs.list('.');
    expect(r.ok && r.value).toEqual([
      { name: 'a.txt', kind: 'file' },
      { name: 'b.txt', kind: 'file' },
      { name: 'sub', kind: 'dir' },
    ]);
    expect(await fs.exists('a.txt')).toBe(true);
    expect(await fs.exists('../a.txt')).toBe(false);
    expect((await fs.makeDir('x/y')).ok).toBe(true);
    expect((await fs.remove('x')).ok).toBe(true);
    expect(await fs.exists('x')).toBe(false);
    const abs = await fs.absolute('a.txt');
    expect(abs.ok && abs.value).toBe(path.join(dir, 'a.txt'));
  });
  it('walks nested folders', async () => {
    const fs = memoryFs({ 'a/b/c.txt': '1', 'a/d.txt': '2', 'e.txt': '3' });
    const r = await walk(fs, 'a');
    expect(r.ok && r.value.sort()).toEqual(['b/c.txt', 'd.txt']);
  });
});

describe('log and system', () => {
  it('log writes steps unless quiet and colours only on request', () => {
    const out: string[] = [];
    createLog((t) => void out.push(t), { color: false, quiet: false }).step('hello');
    createLog((t) => void out.push(t), { color: false, quiet: true }).step('hidden');
    createLog((t) => void out.push(t), { color: true, quiet: false }).warn('careful');
    expect(out[0]).toBe('pnyx hello\n');
    expect(out).toHaveLength(2);
    expect(out[1]).toContain('\u001b[33m');
  });
  it('system checks write permission through the port', async () => {
    const sys = createSystem({ A: '1' }, { version: 'v22.14.0', platform: 'linux' });
    expect(sys.env('A')).toBe('1');
    expect(sys.platform()).toBe('linux');
    expect(await sys.writable(memoryFs())).toBe(true);
  });
});

describe('playwright adapter with a fake module', () => {
  it('wraps pages and passes print options', async () => {
    const calls: string[] = [];
    const page = {
      goto: (u: string) => Promise.resolve(void calls.push(`goto ${u}`)),
      evaluate: (e: string) => Promise.resolve(void calls.push(`eval ${e.slice(0, 12)}`)),
      waitForTimeout: () => Promise.resolve(),
      screenshot: () => Promise.resolve(new Uint8Array([1])),
      emulateMedia: (o: { media: string }) => Promise.resolve(void calls.push(`media ${o.media}`)),
      pdf: (o: { pageRanges?: string }) =>
        Promise.resolve((calls.push(`pdf ${o.pageRanges ?? '-'}`), new Uint8Array([2]))),
      close: () => Promise.resolve(),
    };
    const browser = {
      newContext: () => Promise.resolve({ newPage: () => Promise.resolve(page) }),
      close: () => Promise.resolve(),
    };
    const pw = {
      chromium: { launch: () => Promise.resolve(browser), executablePath: () => '/nowhere' },
    };
    const r = await createPlaywrightBrowser(() => Promise.resolve(pw)).launch();
    if (!r.ok) throw new Error('launch failed');
    const p = await r.value.newPage({ width: 10, height: 10 });
    await p.goto('file:///x');
    await p.settle();
    await p.screenshot();
    await p.pdf({ screen: true, pages: '2' });
    await p.pdf({ screen: false });
    expect(await p.evaluate<undefined>('1')).toBeUndefined();
    await p.close();
    await r.value.close();
    expect(calls).toContain('media screen');
    expect(calls).toContain('pdf 2');
    expect(calls).toContain('pdf -');
    expect(await createPlaywrightBrowser(() => Promise.resolve(pw)).probe()).toMatchObject({
      playwright: true,
      chromium: false,
    });
  });
});
