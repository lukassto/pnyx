import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

const bin = path.resolve(import.meta.dirname, '../../dist/bin.js');
const AGENT_VARS = ['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CI', 'NO_COLOR', 'FORCE_COLOR'];
const env = (extra: Record<string, string>): NodeJS.ProcessEnv => ({
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !AGENT_VARS.includes(k))),
  TERM: 'xterm-256color',
  COLORTERM: 'truecolor',
  ...extra,
});

describe('the built binary in a pipe', () => {
  it('prints no banner, no escape codes and the plain lines, whatever the terminal claims', () => {
    const work = realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-term-')));
    try {
      const run = (args: string[]) =>
        spawnSync(process.execPath, [bin, ...args], { cwd: work, encoding: 'utf8', env: env({}) });
      const home = run([]);
      expect(home.stdout).not.toContain('\u001b');
      expect(home.stdout).not.toContain('▀');
      expect(home.stdout.split('\n')[0]).toMatch(/^pnyx \d+\.\d+\.\d+/);
      const made = run(['new', 'talk', '--yes', '--title', 'Pipe']);
      expect(made.status).toBe(0);
      expect(made.stdout + made.stderr).not.toContain('\u001b');
      expect(made.stderr).toMatch(/^pnyx create talk\/deck\.md$/m);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  });

  it('keeps --json the one document on stdout, also with colour forced', () => {
    const r = spawnSync(process.execPath, [bin, 'build', 'missing.md', '--json'], {
      cwd: tmpdir(),
      encoding: 'utf8',
      env: env({ FORCE_COLOR: '3', FORCE_HYPERLINK: '1' }),
    });
    expect(r.status).not.toBe(0);
    const doc = JSON.parse(r.stdout) as { ok: boolean; errors: { code: string }[] };
    expect(doc.ok).toBe(false);
    expect(doc.errors[0]?.code).toBe('E_FS_NOT_FOUND');
    expect(r.stdout).not.toContain('\u001b');
  });
});
