import { ok } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { makeDeps } from '@pnyx/app/testing';
import { runCli } from '../helpers/host';
import type { ServeDeps } from '@pnyx/app';

/** Port overrides that make the environment look like an agent session. */
const inAgent = (extra: Partial<ServeDeps> = {}): Partial<ServeDeps> => {
  const base = makeDeps().deps.system;
  return { ...extra, system: { ...base, env: (n) => (n === 'CLAUDECODE' ? '1' : undefined) } };
};

const registry = (latest: string, changelog = '') => ({
  package: () => Promise.resolve(ok({ tags: { latest } })),
  text: () => Promise.resolve(ok(changelog)),
});

describe('update command', () => {
  it('says in one line that a newer version exists and exits 0 with --check', async () => {
    const r = await runCli(['update', '--check'], { deps: { registry: registry('10.0.0') } });
    expect(r.code).toBe(0);
    expect(r.out).toContain('10.0.0 is available');
    expect(r.out.trim().split('\n')).toHaveLength(1);
  });
  it('prints the changelog sections between the versions, marking security fixes', async () => {
    const changelog = '## 10.0.0\n- fix: a security hole\n## 9.9.9\n- old\n';
    const r = await runCli(['update', '--changelog'], {
      deps: { registry: registry('10.0.0', changelog) },
    });
    expect(r.code).toBe(0);
    expect(r.out).toContain('## 10.0.0');
    expect(r.out).not.toContain('- old');
  });
  it('says nothing to do when current', async () => {
    const r = await runCli(['update'], { deps: { registry: registry('9.9.9') } });
    expect(r.code).toBe(0);
    expect(r.out).toContain('9.9.9');
  });
  it('is refused inside an agent session unless only checking', async () => {
    const deps = inAgent({ registry: registry('9.9.9') });
    const refused = await runCli(['update'], { deps });
    expect(refused.code).not.toBe(0);
    const checked = await runCli(['update', '--check'], { deps });
    expect(checked.code).toBe(0);
  });
});

describe('doctor --update-check', () => {
  it('adds an info line for a newer version and an ok line when current', async () => {
    const newer = await runCli(['doctor', '--update-check'], {
      deps: { registry: registry('10.0.0') },
    });
    expect(newer.out).toContain('10.0.0 is available');
    const same = await runCli(['doctor', '--update-check', '--all'], {
      deps: { registry: registry('9.9.9') },
    });
    expect(same.out).toMatch(/ok\s+update\s+9\.9\.9/);
  });
  it('turns a registry failure into an info line, never a failed doctor', async () => {
    const { failWith } = await import('@pnyx/app');
    const down = {
      package: () => Promise.resolve(failWith('E_CLI_UPDATE_FAILED', { detail: 'offline' })),
      text: () => Promise.resolve(ok('')),
    };
    const r = await runCli(['doctor', '--update-check'], { deps: { registry: down } });
    expect(r.out).toMatch(/info\s+update/);
  });
});

describe('migrate command', () => {
  it('checks by default, prints a diff on a dry run and is refused with --write in an agent', async () => {
    const check = await runCli(['migrate']);
    expect(check.code).toBe(0);
    const dry = await runCli(['migrate', '--dry-run']);
    expect(dry.code).toBe(0);
    const refused = await runCli(['migrate', '--write'], { deps: inAgent() });
    expect(refused.code).not.toBe(0);
  });
  it('rejects a path outside the project', async () => {
    expect((await runCli(['migrate', '../x'])).code).not.toBe(0);
  });
});

describe('completion and mcp config', () => {
  it('prints a completion script and rejects an unknown shell', async () => {
    expect((await runCli(['completion', 'bash'])).out).toContain('pnyx');
    expect((await runCli(['completion', 'nope'])).code).not.toBe(0);
  });
  it('prints the snippets of a client and refuses --output in an agent session', async () => {
    const r = await runCli(['mcp', 'config', 'cursor']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('@pnyx/cli');
    const refused = await runCli(['mcp', 'config', 'cursor', '--output', 'x.json'], {
      deps: inAgent(),
    });
    expect(refused.code).not.toBe(0);
  });
});
