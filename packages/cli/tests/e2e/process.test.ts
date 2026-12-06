import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, realpathSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const bin = path.resolve(import.meta.dirname, '../../dist/bin.js');
let work = '';
// A clean environment: no agent marker, no CI, so the run is a plain terminal-less script run.
const clean = (extra: Record<string, string> = {}): NodeJS.ProcessEnv => {
  const drop = new Set(['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CI', 'FORCE_COLOR', 'NO_COLOR']);
  const kept = Object.entries(process.env).filter(([k]) => !drop.has(k));
  return { ...Object.fromEntries(kept), ...extra };
};
const pnyx = (args: string[], env: NodeJS.ProcessEnv = clean()) =>
  spawnSync(process.execPath, [bin, ...args], { cwd: work, encoding: 'utf8', env });

beforeAll(() => {
  work = realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-proc-')));
});
afterAll(async () => {
  const { rm } = await import('node:fs/promises');
  await rm(work, { recursive: true, force: true });
});

describe('the built binary', () => {
  it('exits 2 for an unknown global option and names the nearest one', () => {
    const r = pnyx(['--jsno']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('E_CLI_USAGE_UNKNOWN_OPTION');
    expect(r.stderr).toContain('Did you mean "--json"?');
    expect(pnyx(['-V']).status).toBe(2);
  });

  it('ends quietly when the reader closes the pipe early', async () => {
    // `schema deck` is long enough to fill the pipe, the reader takes one byte and goes away.
    const child = spawn(process.execPath, [bin, 'schema', 'deck'], { cwd: work, env: clean() });
    let err = '';
    child.stderr.on('data', (d: Buffer) => (err += d.toString()));
    child.stdout.once('data', () => child.stdout.destroy());
    const code = await new Promise<number | null>((resolve) => child.once('exit', resolve));
    expect(err).not.toContain('EPIPE');
    expect(err).not.toContain('    at ');
    expect(code).toBe(0);
  });

  it('keeps escape sequences out of JSON, with colour forced by the environment', () => {
    const r = pnyx(['doctor', '--json'], clean({ FORCE_COLOR: '1' }));
    expect(r.stdout).not.toContain('\u001b');
    expect(r.stderr).not.toContain('\u001b[?');
    expect(JSON.parse(r.stdout)).toMatchObject({ ok: true });
  });

  it('prints plain output without terminal modes when stdout is a pipe', () => {
    const r = pnyx([]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain('Examples');
    expect(r.stdout).not.toContain('\u001b');
  });

  it('detects the shell for completion and lists values', () => {
    expect(pnyx(['completion'], clean({ SHELL: '/bin/zsh' })).stdout).toContain('#compdef pnyx');
    expect(pnyx(['completion'], clean({ SHELL: '/usr/bin/fish' })).stdout).toContain(
      'complete -c pnyx',
    );
    expect(pnyx(['completion', '--list', 'themes']).stdout).toContain('cyan-mint');
    const bash = pnyx(['completion', 'bash']).stdout;
    expect(bash).toContain('cyan-mint');
    expect(bash).toContain('completion --list slides');
  });

  it('completes the slide ids of the deck in the folder', () => {
    pnyx(['new', 'comp', '--yes', '--quiet']);
    const r = spawnSync(process.execPath, [bin, 'completion', '--list', 'slides'], {
      cwd: path.join(work, 'comp'),
      encoding: 'utf8',
      env: clean(),
    });
    expect(r.stdout.trim().split('\n')).toContain('opening');
  });

  it('writes export notes to stdout with -o - and never a file called -', () => {
    pnyx(['new', 'dash', '--yes', '--quiet']);
    const cwd = path.join(work, 'dash');
    const r = spawnSync(process.execPath, [bin, 'export', 'notes', '-o', '-'], {
      cwd,
      encoding: 'utf8',
      env: clean(),
    });
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^# /);

    expect(existsSync(path.join(cwd, '-'))).toBe(false);
  });
});

const freePort = (): Promise<number> =>
  new Promise((resolve) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const port = (s.address() as { port: number }).port;
      s.close(() => resolve(port));
    });
  });

describe('interrupts', () => {
  // child.kill('SIGINT') ends the process at once on Windows, without running its handlers.
  it.skipIf(process.platform === 'win32')('says Interrupted. once and leaves at once on a second Ctrl+C', async () => {
    pnyx(['new', 'live', '--yes', '--quiet']);
    const cwd = path.join(work, 'live');
    pnyx(['build', '--quiet', '--no-lint'], clean());
    spawnSync(process.execPath, [bin, 'build', '--quiet', '--no-lint'], { cwd, env: clean() });
    const port = await freePort();
    const child = spawn(
      process.execPath,
      [bin, 'serve', 'dist', '--port', String(port), '--quiet'],
      {
        cwd,
        env: clean(),
      },
    );
    let err = '';
    child.stderr.on('data', (d: Buffer) => (err += d.toString()));
    await new Promise<void>((resolve) => child.stdout.once('data', () => resolve()));
    const closed = new Promise<number | null>((resolve) => child.once('exit', resolve));
    child.kill('SIGINT');
    child.kill('SIGINT');
    const code = await closed;
    expect(err.match(/Interrupted\./g)).toHaveLength(1);
    expect([0, 130]).toContain(code);
  });
});
