import { describe, expect, it } from 'vitest';
import { AGENT_TABLE } from '../../src/connect/agent-table';
import { checkServer } from '../../src/connect/check';
import { commandLine, connectStep, detectAgents, removeStep } from '../../src/connect/plan';
import { serverSpec } from '../../src/clients/spec';
import { connectService } from '../../src/services/connect';
import type { ConnectInput, ConnectOutput } from '../../src/services/connect';
import { makeDeps } from '../../src/testing/deps';
import { fakeAgents } from '../../src/testing/agents';
import type { FakeAgentsOptions } from '../../src/testing/agents';

const spec = serverSpec();
const input = (over: Partial<ConnectInput> = {}): ConnectInput => ({
  agent: undefined,
  yes: true,
  dryRun: false,
  remove: false,
  write: false,
  version: '0.2.0',
  preface: () => 'PLAN',
  ...over,
});

function setup(o: FakeAgentsOptions = {}, confirm = true, interactive = true) {
  const agents = fakeAgents(o);
  const asked: { question: string; defaultYes: boolean | undefined }[] = [];
  const base = makeDeps({}).deps;
  const deps = {
    agents,
    clock: base.clock,
    system: { ...base.system, interactive: () => interactive },
    terminal: {
      confirm: (question: string, defaultYes?: boolean) => (
        asked.push({ question, defaultYes }),
        Promise.resolve(confirm)
      ),
    },
  };
  return { agents, asked, deps };
}
const value = (r: Awaited<ReturnType<typeof connectService>>): ConnectOutput => {
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
};

describe('the agent table', () => {
  const step = (id: string) =>
    connectStep(
      AGENT_TABLE.find((a) => a.id === id)!,
      spec,
    );
  it('builds argv arrays with the agents own add command', () => {
    expect(step('claude-code').argv).toEqual([
      'claude',
      'mcp',
      'add',
      '--scope',
      'user',
      'pnyx',
      '--',
      'npx',
      '-y',
      '@pnyx/cli',
      'mcp',
    ]);
    expect(step('codex').argv).toEqual([
      'codex',
      'mcp',
      'add',
      'pnyx',
      '--',
      'npx',
      '-y',
      '@pnyx/cli',
      'mcp',
    ]);
    expect(step('kimi').argv?.slice(0, 5)).toEqual(['kimi', 'mcp', 'add', 'pnyx', '--']);
    expect(step('copilot-cli').argv?.[0]).toBe('copilot');
  });
  it('passes the Droid command as the one quoted string its page shows', () => {
    expect(step('droid').argv).toEqual(['droid', 'mcp', 'add', 'pnyx', 'npx -y @pnyx/cli mcp']);
  });
  it('gives VS Code one JSON argument, so no shell can split it', () => {
    const argv = step('vscode').argv!;
    expect(argv.slice(0, 2)).toEqual(['code', '--add-mcp']);
    expect(argv).toHaveLength(3);
    expect(JSON.parse(argv[2]!)).toEqual({
      name: 'pnyx',
      type: 'stdio',
      command: 'npx',
      args: ['-y', '@pnyx/cli', 'mcp'],
    });
  });
  it.each([
    ['gemini', 'unverified'],
    ['hermes', 'interactive'],
    ['opencode', 'unverified'],
    ['qwen', 'unverified'],
    ['cursor', 'undocumented'],
  ])('only prints for %s (%s)', (id, reason) => {
    expect(step(id)).toMatchObject({ argv: null, print: reason });
  });
  it('removes with the agents own command, or by hand when there is none', () => {
    const rm = (id: string) =>
      removeStep(
        AGENT_TABLE.find((a) => a.id === id)!,
        spec,
      );
    expect(rm('claude-code').argv).toEqual(['claude', 'mcp', 'remove', 'pnyx']);
    expect(rm('gemini').argv).toEqual(['gemini', 'mcp', 'remove', '-s', 'user', 'pnyx']);
    expect(rm('codex')).toMatchObject({ argv: null });
    expect(rm('vscode')).toMatchObject({ argv: null });
  });
  it('has unique ids and an official source for each agent, and a client snippet to print', () => {
    expect(new Set(AGENT_TABLE.map((a) => a.id)).size).toBe(AGENT_TABLE.length);
    for (const a of AGENT_TABLE) expect(a.source).toMatch(/^https:\/\//);
  });
  it('shows words that need quotes in single quotes, for display only', () => {
    expect(commandLine(['a', 'b c', "it's"])).toBe("a 'b c' 'it'\\''s'");
  });
  it('detects only the executables that are on PATH', () => {
    const found = detectAgents(fakeAgents({ installed: ['claude', 'code', 'ls'] }));
    expect(found.map((a) => a.id)).toEqual(['claude-code', 'vscode']);
  });
});

describe('connecting', () => {
  it('runs the add command of each agent with --yes and checks afterwards', async () => {
    const { agents, deps, asked } = setup({
      installed: ['claude', 'gemini'],
      reply: (l) =>
        l === 'claude mcp list' && agents.calls.length > 1 ? { stdout: 'pnyx: npx - ok' } : {},
    });
    const out = value(await connectService(deps, input()));
    expect(asked).toEqual([]);
    expect(out.outcomes.map((o) => [o.id, o.status])).toEqual([
      ['claude-code', 'connected'],
      ['gemini', 'printed'],
    ]);
    expect(agents.calls.map((c) => c.slice(0, 3).join(' '))).toContain('claude mcp add');
    expect(out.server).toEqual({ ok: true, toolCount: 8, detail: '' });
    expect(out.registered).toEqual([
      { id: 'claude-code', label: 'Claude Code', registered: 'yes', file: null },
    ]);
  });
  it('lists, adds, then lists again, one command at a time and never through a shell', async () => {
    const { agents, deps } = setup({ installed: ['claude'] });
    await connectService(deps, input());
    expect(agents.calls.map((c) => c.slice(0, 3).join(' '))).toEqual([
      'claude mcp list',
      'claude mcp add',
      'claude mcp list',
    ]);
  });
  it('asks once with a default of yes and the plan above the question', async () => {
    const { deps, asked, agents } = setup({ installed: ['claude', 'codex'] });
    const out = value(await connectService(deps, input({ yes: false })));
    expect(asked).toHaveLength(1);
    expect(asked[0]?.defaultYes).toBe(true);
    expect(asked[0]?.question).toBe('PLAN\nConnect pnyx to these 2 agents?');
    expect(out.asked).toBe(true);
    expect(agents.calls.some((c) => c[1] === 'mcp' && c[2] === 'add')).toBe(true);
  });
  it('changes nothing when the answer is no', async () => {
    const { deps, agents } = setup({ installed: ['claude'] }, false);
    const r = await connectService(deps, input({ yes: false }));
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_NOT_CONFIRMED');
    expect(agents.calls).toEqual([]);
  });
  it('does not ask without a terminal, it needs --yes', async () => {
    const { deps, agents } = setup({ installed: ['claude'] }, true, false);
    const r = await connectService(deps, input({ yes: false }));
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_NEEDS_TERMINAL');
    expect(agents.calls).toEqual([]);
  });
  it('asks nothing when only snippets would be printed', async () => {
    const { deps, asked } = setup({ installed: ['cursor'] }, true, false);
    const out = value(await connectService(deps, input({ yes: false })));
    expect(asked).toEqual([]);
    expect(out.outcomes[0]).toMatchObject({ id: 'cursor', status: 'printed' });
  });
  it('a dry run shows the plan and runs nothing, not even the check', async () => {
    const { deps, agents } = setup({ installed: ['claude', 'hermes'] });
    const out = value(await connectService(deps, input({ dryRun: true, yes: false })));
    expect(out.mode).toBe('dry-run');
    expect(out.plan.map((p) => [p.id, p.command === null ? null : 'cmd'])).toEqual([
      ['claude-code', 'cmd'],
      ['hermes', null],
    ]);
    expect(agents.calls).toEqual([]);
    expect(agents.sent).toEqual([]);
  });
  it('--agent limits to one agent, rejects an unknown one and reports one that is missing', async () => {
    const { deps, agents } = setup({ installed: ['claude', 'codex'] });
    const one = value(await connectService(deps, input({ agent: 'codex' })));
    expect(one.plan.map((p) => p.id)).toEqual(['codex']);
    expect(agents.calls.every((c) => c[0] === 'codex')).toBe(true);
    const bad = await connectService(deps, input({ agent: 'nobody' }));
    expect(!bad.ok && bad.error[0]?.code).toBe('E_CLI_USAGE_BAD_VALUE');
    const gone = value(await connectService(deps, input({ agent: 'amp', dryRun: true })));
    expect(gone.missing).toEqual(['amp']);
  });
});

describe('running it again', () => {
  it('reports already connected when the list command names pnyx, without adding', async () => {
    const { deps, agents } = setup({
      installed: ['claude'],
      reply: (l) =>
        l === 'claude mcp list' ? { stdout: 'pnyx: npx -y @pnyx/cli mcp - Connected' } : {},
    });
    const out = value(await connectService(deps, input()));
    expect(out.outcomes[0]?.status).toBe('already');
    expect(agents.calls.some((c) => c[2] === 'add')).toBe(false);
  });
  it('does not take a path that contains pnyx for a registered server', async () => {
    const { deps } = setup({
      installed: ['claude'],
      reply: (l) => (l === 'claude mcp list' ? { stdout: 'other: /home/me/pnyx/server' } : {}),
    });
    expect(value(await connectService(deps, input())).outcomes[0]?.status).toBe('connected');
  });
  it('counts a failed add that says the entry exists as connected, with no list command', async () => {
    const { deps } = setup({
      installed: ['amp'],
      reply: () => ({ code: 1, stderr: 'MCP server pnyx already exists in config' }),
    });
    expect(value(await connectService(deps, input())).outcomes[0]?.status).toBe('already');
  });
  it('shows the first lines of stderr when an add fails', async () => {
    const { deps } = setup({
      installed: ['amp'],
      reply: () => ({ code: 2, stderr: 'boom\nsecond\nthird\nfourth\nfifth' }),
    });
    const o = value(await connectService(deps, input())).outcomes[0];
    expect(o).toMatchObject({ status: 'failed', detail: 'boom | second | third | fourth' });
  });
  it('reports a Windows batch shim as not run, with the command for the person', async () => {
    const { deps, agents } = setup({
      installed: ['amp'],
      reply: () => ({ code: null, shim: true, stderr: 'amp is a Windows batch shim' }),
    });
    const o = value(await connectService(deps, input())).outcomes[0];
    expect(o).toMatchObject({ status: 'shim', detail: 'amp mcp add pnyx -- npx -y @pnyx/cli mcp' });
    expect(agents.calls).toHaveLength(1);
  });
  it('does not add when the list command is a shim', async () => {
    const { deps, agents } = setup({
      installed: ['claude'],
      reply: (line) => (line === 'claude mcp list' ? { code: null, shim: true } : {}),
    });
    const o = value(await connectService(deps, input())).outcomes[0];
    expect(o?.status).toBe('shim');
    expect(agents.calls).toEqual([['claude', 'mcp', 'list']]);
  });
  it('reports a timeout', async () => {
    const { deps } = setup({ installed: ['amp'], reply: () => ({ code: null, timedOut: true }) });
    expect(value(await connectService(deps, input())).outcomes[0]?.detail).toContain('timed out');
  });
});

describe('removing', () => {
  it('runs the agents own remove command and prints the steps where there is none', async () => {
    const { deps, agents } = setup({
      installed: ['claude', 'codex'],
      reply: (l) => (l === 'claude mcp list' ? { stdout: 'pnyx: x' } : {}),
    });
    const out = value(await connectService(deps, input({ remove: true })));
    expect(out.outcomes.map((o) => [o.id, o.status])).toEqual([
      ['claude-code', 'removed'],
      ['codex', 'printed'],
    ]);
    expect(agents.calls.map((c) => c.join(' '))).toContain('claude mcp remove pnyx');
    expect(out.server).toBeNull();
  });
  it('says was not connected when the list does not name pnyx', async () => {
    const { deps, agents } = setup({
      installed: ['claude'],
      reply: () => ({ stdout: 'other: x' }),
    });
    const out = value(await connectService(deps, input({ remove: true })));
    expect(out.outcomes[0]?.status).toBe('absent');
    expect(agents.calls.some((c) => c[2] === 'remove')).toBe(false);
  });
});

describe('the automatic check', () => {
  it('sends initialize, the initialized notification and tools/list, and expects eight tools', async () => {
    const agents = fakeAgents();
    expect(await checkServer(agents)).toEqual({ ok: true, toolCount: 8, detail: '' });
    expect(agents.sent.map((m) => m.method)).toEqual([
      'initialize',
      'notifications/initialized',
      'tools/list',
    ]);
    expect(agents.sent[0]).toMatchObject({ params: { protocolVersion: '2025-03-26' } });
  });
  it.each([
    [{ tools: 7 }, { ok: false, toolCount: 7, detail: 'count' }],
    [{ tools: null }, { ok: false, toolCount: 0, detail: 'start' }],
    [{ silent: true }, { ok: false, toolCount: 0, detail: 'initialize' }],
  ])('fails for %j', async (o, expected) => {
    expect(await checkServer(fakeAgents(o))).toEqual(expected);
  });
  it('is part of a connect run and fails the result when the server is broken', async () => {
    const { deps } = setup({ installed: [], tools: 3 });
    const out = value(await connectService(deps, input()));
    expect(out.server).toMatchObject({ ok: false, detail: 'count' });
  });
});
