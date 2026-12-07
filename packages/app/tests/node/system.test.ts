import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { afterAll, describe, expect, it } from 'vitest';
import { failWith } from '../../src/errors';
import { createSystem } from '../../src/node/system';
import type { FsPort } from '../../src/ports';
import { memoryFs } from '../../src/testing/memory-fs';

const tty = { isTTY: true };
const sys = (env: NodeJS.ProcessEnv = {}, proc: Partial<Parameters<typeof createSystem>[1]> = {}) =>
  createSystem(env, { version: 'v22.0.0', platform: 'linux', ...proc });

describe('plain values', () => {
  it('passes version, platform, env and pid through, with defaults for the optional parts', () => {
    const s = sys({ A: 'b' }, { pid: 77, argv: ['node', '/x/pnyx'] });
    expect(s.nodeVersion()).toBe('v22.0.0');
    expect(s.platform()).toBe('linux');
    expect(s.env('A')).toBe('b');
    expect(s.env('NOPE')).toBeUndefined();
    expect(s.pid()).toBe(77);
    expect(s.scriptPath()).toBe('/x/pnyx');
    const bare = sys();
    expect(bare.pid()).toBe(0);
    expect(bare.scriptPath()).toBe('');
    expect(sys({}, { argv: ['node'] }).scriptPath()).toBe('');
  });
  it('knows its own process is alive and a huge pid is not', () => {
    const s = sys();
    expect(s.alive(process.pid)).toBe(true);
    expect(s.alive(2_147_483_646)).toBe(false);
  });
  it('has a home folder from the operating system', () => {
    expect(typeof sys().home()).toBe('string');
  });
  it('checks for a module through the importer', async () => {
    const s = createSystem({}, { version: 'v22', platform: 'linux' }, (n) =>
      n === 'there' ? Promise.resolve({}) : Promise.reject(new Error('no')),
    );
    expect(await s.hasModule('there')).toBe(true);
    expect(await s.hasModule('gone')).toBe(false);
  });
});

describe('interactive', () => {
  const both = { stdin: tty, stderr: tty };
  it('is true for a terminal on stdin and stderr', () => {
    expect(sys({}, both).interactive()).toBe(true);
  });
  it('needs stdin to be a terminal', () => {
    expect(sys({}, { stdin: { isTTY: false }, stderr: tty }).interactive()).toBe(false);
    expect(sys({}, { stderr: tty }).interactive()).toBe(false);
  });
  it('needs stderr to be a terminal', () => {
    expect(sys({}, { stdin: tty, stderr: { isTTY: false } }).interactive()).toBe(false);
    expect(sys({}, { stdin: tty }).interactive()).toBe(false);
  });
  it('is false in CI, except when CI is empty or 0', () => {
    expect(sys({ CI: 'true' }, both).interactive()).toBe(false);
    expect(sys({ CI: '1' }, both).interactive()).toBe(false);
    expect(sys({ CI: '' }, both).interactive()).toBe(true);
    expect(sys({ CI: '0' }, both).interactive()).toBe(true);
  });
  it('is false inside an agent session', () => {
    expect(sys({ CLAUDECODE: '1' }, both).interactive()).toBe(false);
  });
});

describe('terminal', () => {
  it('reports the streams and the size, with defaults when unknown', () => {
    const t = sys(
      {},
      { stdin: tty, stdout: { isTTY: true, columns: 120, rows: 50 }, stderr: { isTTY: false } },
    ).terminal();
    expect(t).toEqual({
      stdinTTY: true,
      stdoutTTY: true,
      stderrTTY: false,
      columns: 120,
      rows: 50,
    });
    const bare = sys().terminal();
    expect(bare).toMatchObject({ stdinTTY: false, stdoutTTY: false, stderrTTY: false });
    expect(bare.columns).toBeGreaterThan(0);
    expect(bare.rows).toBeGreaterThan(0);
  });
});

describe('readStdin', () => {
  it('reads everything from a pipe', async () => {
    const stdin = Object.assign(Readable.from(['ab', 'cd']), { isTTY: false });
    expect(await sys({}, { stdin }).readStdin()).toBe('abcd');
  });
  it('returns an empty string for a terminal, no stdin, or a stream that cannot set encoding', async () => {
    const terminal = Object.assign(Readable.from(['x']), { isTTY: true });
    expect(await sys({}, { stdin: terminal }).readStdin()).toBe('');
    expect(await sys().readStdin()).toBe('');
    expect(await sys({}, { stdin: { isTTY: false } }).readStdin()).toBe('');
  });
});

describe('writeNew and writable', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pnyx-system-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  it('creates a new file and never overwrites one', async () => {
    const file = join(dir, 'a.txt');
    expect(await sys().writeNew(file, 'one')).toBeUndefined();
    expect(readFileSync(file, 'utf8')).toBe('one');
    expect(await sys().writeNew(file, 'two')).toBe('the file already exists');
    expect(readFileSync(file, 'utf8')).toBe('one');
  });
  it('returns the error message for any other failure', async () => {
    const message = await sys().writeNew(join(dir, 'missing', 'a.txt'), 'x');
    expect(message).toMatch(/ENOENT/);
  });
  it('probes the folder with a file and removes it again', async () => {
    const fs = memoryFs({});
    expect(await sys().writable(fs)).toBe(true);
    expect(fs.files.has('.pnyx-write-check')).toBe(false);
  });
  it('is false when the probe cannot be written, and removes nothing', async () => {
    const removed: string[] = [];
    const fs = {
      writeText: () => Promise.resolve(failWith('E_CLI_DEP_PDFLIB')),
      remove: (p: string) => Promise.resolve(void removed.push(p)),
    } as unknown as FsPort;
    expect(await sys().writable(fs)).toBe(false);
    expect(removed).toEqual([]);
  });
});
