import { describe, expect, it } from 'vitest';
import { fakeAgents, makeDeps } from '@pnyx/app/testing';
import type { FakeAgentsOptions } from '@pnyx/app/testing';
import { runCli } from '../helpers/host';

const run = (argv: string[], o: FakeAgentsOptions = {}, env: Record<string, string> = {}) => {
  const agents = fakeAgents(o);
  const base = makeDeps().deps.system;
  const system = { ...base, env: (n: string) => env[n] };
  return runCli(argv, { files: {}, env, deps: { agents, system } }).then((r) => ({ ...r, agents }));
};
const data = (r: { out: string }) =>
  (JSON.parse(r.out) as { data: Record<string, unknown> }).data as {
    mode: string;
    outcomes: { id: string; status: string }[];
    server: { ok: boolean };
  };

describe('pnyx init', () => {
  it('a dry run prints what it found and the exact commands, and changes nothing', async () => {
    const r = await run(['init', '--dry-run'], { installed: ['claude', 'hermes'] });
    expect(r.code).toBe(0);
    expect(r.out).toContain('Found 2 agents on this machine:');
    expect(r.out).toContain('claude mcp add --scope user pnyx -- npx -y @pnyx/cli mcp');
    expect(r.out).toContain(
      'not run (its add command asks questions), print it with: pnyx mcp config hermes',
    );
    expect(r.out).toContain('Dry run: nothing was changed.');
    expect(r.agents.calls).toEqual([]);
  });
  it('says so when no agent is found', async () => {
    const r = await run(['init', '--yes']);
    expect(r.out).toContain('No supported agent found on PATH');
    expect(r.out).toContain('pass  the MCP server of this install starts and lists 8 tools');
    expect(r.code).toBe(0);
  });
  it('says in one line that a batch shim is not run and shows the command', async () => {
    const r = await run(['init', '--yes'], {
      installed: ['claude'],
      reply: () => ({ code: null, shim: true }),
    });
    expect(r.out).toContain(
      '- Claude Code: not run: this agent is a Windows batch shim and pnyx does not start it. Run this in your own terminal: `claude mcp add --scope user pnyx -- npx -y @pnyx/cli mcp`',
    );
    expect(r.code).toBe(0);
  });
  it('--yes connects, then prints a pass or fail list', async () => {
    const r = await run(['init', '--yes'], { installed: ['claude'] });
    expect(r.out).toContain('+ Claude Code: connected');
    expect(r.out).toContain('Check');
    expect(r.out).toContain('fail  Claude Code does not list pnyx');
    expect(r.out).toContain('fix: run pnyx init --agent claude-code again');
    expect(r.code).toBe(1);
  });
  it('a working run exits 0 and --json carries the outcome and the check', async () => {
    let added = false;
    const r = await run(['init', '--yes', '--json'], {
      installed: ['codex'],
      reply: (l) => {
        if (l.includes('mcp add')) added = true;
        return l === 'codex mcp list' && added ? { stdout: 'pnyx  npx' } : {};
      },
    });
    expect(r.code).toBe(0);
    const d = data(r);
    expect(d.mode).toBe('connect');
    expect(d.outcomes).toMatchObject([{ id: 'codex', status: 'connected' }]);
    expect(d.server.ok).toBe(true);
  });
  it('asks nothing and fails without a terminal and without --yes', async () => {
    const r = await run(['init', '--json'], { installed: ['claude'] }, {});
    expect(JSON.parse(r.out)).toMatchObject({ errors: [{ code: 'E_CLI_NEEDS_TERMINAL' }] });
    expect(r.agents.calls).toEqual([]);
  });
  it('is refused in an agent session, except as a dry run', async () => {
    const env = { CLAUDECODE: '1' };
    const refused = await run(['init', '--yes', '--json'], { installed: ['claude'] }, env);
    expect(JSON.parse(refused.out)).toMatchObject({ errors: [{ code: 'E_CLI_AGENT_SESSION' }] });
    expect(refused.agents.calls).toEqual([]);
    const dry = await run(['init', '--dry-run'], { installed: ['claude'] }, env);
    expect(dry.code).toBe(0);
  });
  it('--remove runs the removal and says what it did', async () => {
    const r = await run(['init', '--remove', '--yes'], {
      installed: ['claude', 'amp'],
      reply: (l) => (l === 'claude mcp list' ? { stdout: 'pnyx: x' } : {}),
    });
    expect(r.out).toContain('+ Claude Code: disconnected');
    expect(r.out).toContain('- Amp: not run, see above');
    expect(r.out).toContain('no remove command is documented');
  });
  it('--agent names one agent, and an unknown id is a usage error', async () => {
    const r = await run(['init', '--agent', 'claude', '--dry-run'], {
      installed: ['claude', 'codex'],
    });
    expect(r.out).toContain('Found 1 agent on this machine:');
    expect(r.out).not.toContain('codex mcp add');
    const bad = await run(['init', '--agent', 'nobody', '--dry-run', '--json']);
    expect(bad.code).toBe(2);
    const gone = await run(['init', '--agent', 'amp', '--dry-run']);
    expect(gone.out).toContain('amp was not found on PATH.');
    expect(gone.code).toBe(1);
  });
});

describe('pnyx doctor, agents section', () => {
  const doctor = async (o: FakeAgentsOptions) => {
    const r = await runCli(['doctor', '--json'], { files: {}, deps: { agents: fakeAgents(o) } });
    const checks = (
      JSON.parse(r.out) as {
        data: { checks: { id: string; status: string; detail: string; fix?: string }[] };
      }
    ).data.checks;
    return { r, by: (id: string) => checks.find((c) => c.id === id)! };
  };
  it('lists the agents found, and passes when the server answers', async () => {
    const { by } = await doctor({ installed: ['claude'], reply: () => ({ stdout: 'pnyx: x' }) });
    expect(by('agents.found')).toMatchObject({ status: 'info', detail: 'Claude Code' });
    expect(by('agents.connected')).toMatchObject({ status: 'ok', detail: 'Claude Code' });
    expect(by('agents.server')).toMatchObject({ status: 'ok', detail: '8 tools' });
  });
  it('warns about an agent that does not list pnyx and says how to fix it', async () => {
    const { by } = await doctor({ installed: ['codex'], reply: () => ({ stdout: 'other' }) });
    expect(by('agents.connected')).toMatchObject({
      status: 'warn',
      detail: 'OpenAI Codex not connected',
      fix: 'Run `pnyx init` to connect them.',
    });
  });
  it('marks a shim as info text, not as a warning or a failure', async () => {
    const { by } = await doctor({
      installed: ['claude'],
      reply: () => ({ code: null, shim: true }),
    });
    expect(by('agents.connected')).toMatchObject({ status: 'ok' });
    expect(by('agents.connected').detail).toBe(
      'Claude Code: cannot run, shim (a Windows batch file, pnyx does not start it)',
    );
  });
  it('cannot confirm an agent without a list command, and does not warn', async () => {
    const { by } = await doctor({ installed: ['amp'] });
    expect(by('agents.connected')).toMatchObject({ status: 'ok' });
    expect(by('agents.connected').detail).toContain('cannot be confirmed');
  });
  it('fails when the server does not list its tools, with a fix', async () => {
    const { r, by } = await doctor({ tools: 2 });
    expect(by('agents.server')).toMatchObject({ status: 'fail' });
    expect(by('agents.server').detail).toContain('lists 2 tools, expected 8');
    expect(r.code).toBe(1);
  });
  it('is quiet about the agents in the default human output when all is well', async () => {
    const r = await runCli(['doctor'], { files: {}, deps: { agents: fakeAgents() } });
    expect(r.out).not.toContain('agents.');
    expect(makeDeps().deps.agents.has('x')).toBe(false);
  });
});
