import { describe, expect, it } from 'vitest';
import { createOpener, openerCommand } from '../../src/adapters/opener';

describe('opener', () => {
  it('picks the command of each platform', () => {
    expect(openerCommand('darwin', 'http://x')).toEqual({ file: 'open', args: ['http://x'] });
    expect(openerCommand('linux', 'http://x')).toEqual({ file: 'xdg-open', args: ['http://x'] });
    expect(openerCommand('win32', 'http://x')).toEqual({
      file: 'cmd',
      args: ['/c', 'start', '""', 'http://x'],
    });
  });
  it('runs it detached through the spawn function and refuses other URLs', async () => {
    const seen: string[][] = [];
    const run = (file: string, args: readonly string[]) => {
      seen.push([file, ...args]);
      return { on: () => undefined, unref: () => undefined };
    };
    const opener = createOpener('linux', run);
    expect((await opener.open('http://127.0.0.1:4173/notes.html')).ok).toBe(true);
    expect(seen).toEqual([['xdg-open', 'http://127.0.0.1:4173/notes.html']]);
    for (const bad of [
      'https://evil.example/',
      'file:///etc/passwd',
      'http://127.0.0.1:1/ & calc',
    ]) {
      const r = await opener.open(bad);
      expect(!r.ok && r.error[0]?.code, bad).toBe('E_CLI_OPEN_FAILED');
    }
    expect(seen).toHaveLength(1);
  });
  it('reports a failing opener', async () => {
    const run = () => ({
      on: (_e: 'error', cb: (e: Error) => void) => cb(new Error('spawn xdg-open ENOENT')),
      unref: () => undefined,
    });
    const r = await createOpener('linux', run).open('http://localhost:1/');
    expect(!r.ok && r.error[0]?.message).toContain('ENOENT');
  });
});

describe('opener on Windows', () => {
  it('refuses a URL that cmd.exe would expand, also in the fragment', async () => {
    const seen: string[][] = [];
    const run = (file: string, args: readonly string[]) => {
      seen.push([file, ...args]);
      return { on: () => undefined, unref: () => undefined };
    };
    const opener = createOpener('win32', run);
    for (const bad of [
      'http://127.0.0.1:1/%PATH%',
      'http://127.0.0.1:1/#a%20b',
      'http://127.0.0.1:1/#a!b',
    ]) {
      const r = await opener.open(bad);
      expect(r.ok, bad).toBe(false);
    }
    expect((await opener.open('http://127.0.0.1:1/__pnyx/clicker#token=abc123_-')).ok).toBe(true);
    expect(seen).toHaveLength(1);
  });
});
