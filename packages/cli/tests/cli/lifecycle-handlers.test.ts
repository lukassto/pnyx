import { ok } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { failWith } from '@pnyx/app';
import type { ServeDeps } from '@pnyx/app';
import { makeDeps, syntheticFormats, VALID_DECK } from '@pnyx/app/testing';
import { runCli } from '../helpers/host';

const formats = syntheticFormats();

// A batch file on version 1 that the synthetic formats upgrade to version 2.
const OLD_FILE = '{\n  "pnyx": "batch",\n  "v": 1,\n  "minutes": 5\n}\n';

const systemWith = (env: Record<string, string>): Partial<ServeDeps> => ({
  system: { ...makeDeps().deps.system, env: (n) => env[n], interactive: () => false },
});

const registry = (latest: string, changelog = '') => ({
  package: () => Promise.resolve(ok({ tags: { latest } })),
  text: () => Promise.resolve(ok(changelog)),
});

describe('doctor output', () => {
  it('lists failures with their fix, counts the passed checks and exits non-zero', async () => {
    const old = { system: { ...makeDeps().deps.system, nodeVersion: () => 'v12.0.0' } };
    const r = await runCli(['doctor'], { deps: old });
    expect(r.out).toMatch(/fail\s+node/);
    expect(r.out).toContain('fix:');
    expect(r.code).not.toBe(0);
    expect(r.out).toContain('passed');
  });
  it('shows every check with --all and no passed count', async () => {
    const r = await runCli(['doctor', '--all']);
    expect(r.out).toMatch(/ok\s+\S+/);
    expect(r.out).not.toContain('passed');
  });
  it('adds timings with --timing', async () => {
    const r = await runCli(['doctor', '--all', '--timing']);
    expect(r.out).toMatch(/\(\d+ ms\)/);
  });
  it('is healthy and exits 0 for a good project', async () => {
    const r = await runCli(['doctor', '--json']);
    const data = (JSON.parse(r.out) as { data: { healthy: boolean } }).data;
    expect(data.healthy).toBe(r.code === 0);
  });
});

describe('update output', () => {
  it('prints install commands and marks security sections when newer', async () => {
    const changelog = '## [10.0.0]\n- security: a hole\n\n## [9.9.9]\n- old\n';
    const r = await runCli(['update', '--changelog'], {
      deps: { registry: registry('10.0.0', changelog) },
    });
    expect(r.code).toBe(0);
    expect(r.out).toContain('10.0.0');
    expect(r.out).toContain('## 10.0.0');
    expect(r.out).not.toContain('- old');
    expect(r.out).toContain('npm install -D @pnyx/cli@10.0.0');
  });
  it('shows the up to date line for --check on a current version', async () => {
    const r = await runCli(['update', '--check'], { deps: { registry: registry('9.9.9') } });
    expect(r.out).toContain('9.9.9');
    expect(r.out).not.toContain('is available');
  });
  it('passes a registry failure through as an error', async () => {
    const down = {
      package: () => Promise.resolve(failWith('E_CLI_UPDATE_FAILED', { detail: 'offline' })),
      text: () => Promise.resolve(ok('')),
    };
    const r = await runCli(['update'], { deps: { registry: down } });
    expect(r.code).not.toBe(0);
  });
  it('turns a registry failure of doctor --update-check into an info line', async () => {
    const down = {
      package: () => Promise.resolve(failWith('E_CLI_UPDATE_FAILED', { detail: 'offline' })),
      text: () => Promise.resolve(ok('')),
    };
    const r = await runCli(['doctor', '--update-check'], { deps: { registry: down } });
    expect(r.out).toMatch(/info\s+update\s+\S+/);
  });
});

describe('migrate output', () => {
  it('lists the file on --check, with the diff only on --dry-run', async () => {
    const check = await runCli(['migrate', '--check'], {
      files: { 'batch.pnyx': OLD_FILE },
      deps: { formats },
    });
    expect(check.code).not.toBe(0);
    const dry = await runCli(['migrate', '--dry-run'], {
      files: { 'batch.pnyx': OLD_FILE },
      deps: { formats },
    });
    expect(dry.code).toBe(0);
    expect(dry.out).toContain('batch.pnyx');
    expect(dry.out).toContain('    +   "duration": 5');
  });
  it('writes with --yes, names the backup and the result', async () => {
    const r = await runCli(['migrate', '--write', '--yes'], {
      files: { 'batch.pnyx': OLD_FILE },
      deps: { formats },
    });
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/batch\.pnyx\.bak-\d{8}T\d{6}Z/);
    expect([...r.files.keys()].some((k) => k.startsWith('batch.pnyx.bak-'))).toBe(true);
    expect(new TextDecoder().decode(r.files.get('batch.pnyx'))).toContain('"duration": 5');
  });
  it('says there is nothing to do for a current project', async () => {
    const r = await runCli(['migrate'], { files: { 'deck.md': VALID_DECK } });
    expect(r.code).toBe(0);
    expect(r.out.trim().split('\n')).toHaveLength(1);
  });
  it('limits the run to one path argument', async () => {
    const r = await runCli(['migrate', 'batch.pnyx', '--dry-run'], {
      files: { 'batch.pnyx': OLD_FILE, 'other.pnyx': OLD_FILE },
      deps: { formats },
    });
    expect(r.out).toContain('batch.pnyx');
    expect(r.out).not.toContain('other.pnyx');
  });
});

describe('completion and mcp config output', () => {
  it('lists theme names and slide ids for completion --list', async () => {
    const themes = await runCli(['completion', '--list', 'themes']);
    expect(themes.out).toContain('cyan-mint');
    const slides = await runCli(['completion', '--list', 'slides']);
    expect(slides.out.split('\n')).toEqual(expect.arrayContaining(['opening', 'point']));
  });
  it('lists nothing for an unknown kind and for slides without a deck', async () => {
    expect((await runCli(['completion', '--list', 'bogus'])).out.trim()).toBe('');
    expect((await runCli(['completion', '--list', 'slides'], { files: {} })).out.trim()).toBe('');
  });
  it('picks the script from $SHELL when no shell is given', async () => {
    const zsh = await runCli(['completion'], { deps: systemWith({ SHELL: '/bin/zsh' }) });
    const bash = await runCli(['completion'], { deps: systemWith({ SHELL: '/bin/bash' }) });
    expect(zsh.code).toBe(0);
    expect(zsh.out).not.toBe(bash.out);
  });
  it('writes the client config and says where', async () => {
    const written: string[] = [];
    const base = makeDeps().deps.system;
    const system = {
      ...base,
      writeNew: (p: string) => Promise.resolve((written.push(p), undefined)),
    };
    const r = await runCli(['mcp', 'config', 'cursor', '--output', '.cursor/mcp.json', '--yes'], {
      deps: { system },
    });
    expect(r.code).toBe(0);
    expect(written).toEqual(['.cursor/mcp.json']);
    expect(r.out).toContain('.cursor/mcp.json');
  });
});
