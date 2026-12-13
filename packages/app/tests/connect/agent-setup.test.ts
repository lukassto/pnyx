import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AGENT_TABLE } from '../../src/connect/agent-table';
import { chooseCommand } from '../../src/connect/server-command';
import { BROWSER_INSTALL } from '../../src/config/connect-defaults';
import { connectService } from '../../src/services/connect';
import type { ConnectInput, ConnectOutput } from '../../src/services/connect';
import { initExtrasService } from '../../src/services/init-extras';
import type { ExtrasInput } from '../../src/services/init-extras';
import { fakeAgents, makeDeps, memoryFs } from '../../src/testing';
import type { FakeAgentsOptions } from '../../src/testing';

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
function setup(o: FakeAgentsOptions = {}) {
  const agents = fakeAgents(o);
  const base = makeDeps().deps;
  return {
    agents,
    deps: {
      agents,
      clock: base.clock,
      system: base.system,
      terminal: base.terminal,
      userHome: undefined,
    },
  };
}
const value = (r: Awaited<ReturnType<typeof connectService>>): ConnectOutput => {
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
};

describe('the command the agents are given', () => {
  it('is `pnyx mcp` when a pnyx of this version is on PATH', async () => {
    const { agents } = setup({
      installed: ['pnyx'],
      reply: (l) => (l === 'pnyx --version' ? { stdout: '0.2.0\n' } : {}),
    });
    const chosen = await chooseCommand(agents, '0.2.0');
    expect(chosen).toMatchObject({ source: 'global', spec: { command: 'pnyx', args: ['mcp'] } });
    expect(agents.calls).toEqual([['pnyx', '--version']]);
  });
  it('is npx when there is no pnyx on PATH, and nothing is run to find out', async () => {
    const { agents } = setup();
    const chosen = await chooseCommand(agents, '0.2.0');
    expect(chosen.source).toBe('npx');
    expect(chosen.spec).toMatchObject({ command: 'npx', args: ['-y', '@pnyx/cli', 'mcp'] });
    expect(agents.calls).toEqual([]);
  });
  it.each(['pnyx 0.1.0', '10.2.0', '0.2.01', '', 'error'])(
    'is npx when the pnyx on PATH reports "%s"',
    async (stdout) => {
      const { agents } = setup({ installed: ['pnyx'], reply: () => ({ stdout }) });
      expect((await chooseCommand(agents, '0.2.0')).source).toBe('mismatch');
    },
  );
  it('accepts a line such as "pnyx 0.2.0"', async () => {
    const { agents } = setup({ installed: ['pnyx'], reply: () => ({ stdout: 'pnyx 0.2.0\n' }) });
    expect((await chooseCommand(agents, '0.2.0')).source).toBe('global');
  });
  it('is given to the agent as the add command, and the note says why', async () => {
    const { agents, deps } = setup({
      installed: ['claude', 'pnyx'],
      reply: (l) => (l === 'pnyx --version' ? { stdout: '0.2.0' } : {}),
    });
    const out = value(await connectService(deps, input()));
    expect(agents.calls.find((c) => c[2] === 'add')).toEqual([
      'claude',
      'mcp',
      'add',
      '--scope',
      'user',
      'pnyx',
      '--',
      'pnyx',
      'mcp',
    ]);
    expect(out.command).toEqual({ line: 'pnyx mcp', source: 'global' });
    expect(out.notes[0]).toContain('`pnyx mcp`');
  });
  it('warns that npx checks the registry at every start and recommends the global install', async () => {
    const { deps } = setup({ installed: ['claude'] });
    const out = value(await connectService(deps, input()));
    expect(out.command.source).toBe('npx');
    expect(out.notes[0]).toContain('checks the npm registry on every start');
    expect(out.notes[0]).toContain('`npm install --global @pnyx/cli`');
  });
});

describe('the honest check', () => {
  it('starts the registered command itself, not only the server of this install', async () => {
    const { agents, deps } = setup({ installed: ['claude', 'npx'] });
    const out = value(await connectService(deps, input()));
    expect(agents.started).toEqual([[], ['npx', '-y', '@pnyx/cli', 'mcp']]);
    expect(out.server).toMatchObject({ ok: true, toolCount: 8 });
    expect(out.registeredCommand).toEqual({
      command: 'npx -y @pnyx/cli mcp',
      check: { ok: true, toolCount: 8, detail: '' },
    });
  });
  it('says so when the registered command cannot be started from here', async () => {
    const { agents, deps } = setup({ installed: ['claude'] });
    const out = value(await connectService(deps, input()));
    expect(agents.started).toEqual([[]]);
    expect(out.registeredCommand).toEqual({ command: 'npx -y @pnyx/cli mcp', check: null });
  });
  it('fails when the registered command does not list the tools', async () => {
    const { agents, deps } = setup({ installed: ['claude', 'npx'], tools: 3 });
    const out = value(await connectService(deps, input()));
    expect(agents.started).toHaveLength(2);
    expect(out.registeredCommand?.check).toMatchObject({
      ok: false,
      toolCount: 3,
      detail: 'count',
    });
  });
  it('does not run it when nothing was registered, and not in a dry run', async () => {
    const none = setup({ installed: ['npx'] });
    expect(value(await connectService(none.deps, input())).registeredCommand).toBeNull();
    const dry = setup({ installed: ['claude', 'npx'] });
    await connectService(dry.deps, input({ dryRun: true }));
    expect(dry.agents.started).toEqual([]);
  });
});

describe('the reload hint', () => {
  it('has a text for every agent of the table, a command only where the docs give one', () => {
    for (const a of AGENT_TABLE) expect(a.reload === null || a.reload.length > 0, a.id).toBe(true);
    const byId = new Map(AGENT_TABLE.map((a) => [a.id, a.reload]));
    expect(byId.get('claude-code')).toBe('/mcp');
    expect(byId.get('hermes')).toBe('/reload mcp');
    expect(byId.get('codex')).toBeNull();
  });
  it('lists each connected agent with its own command', async () => {
    const { deps } = setup({ installed: ['claude', 'codex', 'amp'] });
    const out = value(await connectService(deps, input()));
    expect(out.reload).toEqual([
      { id: 'claude-code', label: 'Claude Code', command: '/mcp' },
      { id: 'codex', label: 'OpenAI Codex', command: null },
      { id: 'amp', label: 'Amp', command: null },
    ]);
  });
  it('leaves out an agent that failed or that only printed', async () => {
    const { deps } = setup({
      installed: ['claude', 'gemini'],
      reply: (l) => (l.includes('mcp add') ? { code: 1, stderr: 'no' } : {}),
    });
    expect(value(await connectService(deps, input())).reload).toEqual([]);
  });
});

const extras = (over: Partial<ExtrasInput> = {}): ExtrasInput => ({
  agents: [{ id: 'claude-code', label: 'Claude Code' }],
  skill: 'yes',
  browser: 'no',
  version: '0.2.0',
  yes: false,
  ...over,
});

describe('the optional steps of init', () => {
  function deps(
    over: { interactive?: boolean; answer?: boolean; scriptPath?: string; probe?: boolean } = {},
  ) {
    const base = makeDeps().deps;
    const asked: string[] = [];
    const agents = fakeAgents();
    return {
      asked,
      agents,
      deps: {
        agents,
        fs: memoryFs({}, '/tmp/project'),
        userHome: memoryFs({}, '/tmp/home'),
        skillSource: memoryFs({ 'SKILL.md': 'skill\n' }, '/pkg/skills/pnyx'),
        system: {
          ...base.system,
          interactive: () => over.interactive ?? false,
          scriptPath: () => over.scriptPath ?? '/usr/local/lib/node_modules/@pnyx/cli/dist/bin.js',
        },
        terminal: { confirm: (q: string) => (asked.push(q), Promise.resolve(over.answer ?? true)) },
        browser: {
          ...base.browser,
          probe: () =>
            Promise.resolve({
              playwright: over.probe === true,
              chromium: over.probe === true,
              detail: '',
            }),
        },
      },
    };
  }
  const run = async (d: ReturnType<typeof deps>, i: ExtrasInput) => {
    const r = await initExtrasService(d.deps, i);
    if (!r.ok) throw new Error('failed');
    return r.value;
  };

  it('installs the skill with --skill, into the temporary home', async () => {
    const d = deps();
    const out = await run(d, extras());
    expect(out.skill).toEqual([
      {
        id: 'claude-code',
        label: 'Claude Code',
        status: 'installed',
        path: '~/.claude/skills/pnyx',
        detail: '',
      },
    ]);
    expect(d.deps.userHome.files.has('.claude/skills/pnyx/SKILL.md')).toBe(true);
  });
  it('asks in a terminal and installs nothing on a no, and asks nothing without a terminal', async () => {
    const no = deps({ interactive: true, answer: false });
    expect((await run(no, extras({ skill: 'ask' }))).skill).toEqual([]);
    expect(no.asked[0]).toContain('Claude Code');
    expect(no.deps.userHome.files.size).toBe(0);
    const silent = deps();
    await run(silent, extras({ skill: 'ask' }));
    expect(silent.asked).toEqual([]);
    expect(silent.deps.userHome.files.size).toBe(0);
  });
  it('--no-skill never asks', async () => {
    const d = deps({ interactive: true });
    await run(d, extras({ skill: 'no' }));
    expect(d.asked).toEqual([]);
  });
  it('says which agent has no user skill folder', async () => {
    const out = await run(deps(), extras({ agents: [{ id: 'vscode', label: 'VS Code' }] }));
    expect(out.skill[0]).toMatchObject({ id: 'vscode', status: 'none' });
  });
  it('runs the browser install only for a global install and only after a yes', async () => {
    const d = deps({ interactive: true });
    const out = await run(d, extras({ skill: 'no', browser: 'ask' }));
    expect(out.browser).toEqual({ status: 'installed', detail: '' });
    expect(d.agents.calls).toEqual([
      ['npm', 'install', '--global', BROWSER_INSTALL.package],
      [BROWSER_INSTALL.binary, 'install', 'chromium'],
    ]);
    expect(d.asked[0]).toContain('about 150 MB');
    const no = deps({ interactive: true, answer: false });
    expect((await run(no, extras({ skill: 'no', browser: 'ask' }))).browser?.status).toBe(
      'declined',
    );
    expect(no.agents.calls).toEqual([]);
  });
  it('prints the commands instead when pnyx runs from npx, and does nothing when asked nothing', async () => {
    const npx = deps({ scriptPath: '/home/me/.npm/_npx/abc/node_modules/@pnyx/cli/dist/bin.js' });
    const out = await run(npx, extras({ skill: 'no', browser: 'yes' }));
    expect(out.browser?.status).toBe('manual');
    expect(npx.agents.calls).toEqual([]);
    const quiet = deps();
    expect((await run(quiet, extras({ skill: 'no', browser: 'ask' }))).browser).toBeNull();
  });
  it('does not install what is there, and reports a failed step', async () => {
    const there = deps({ probe: true });
    expect((await run(there, extras({ skill: 'no', browser: 'yes' }))).browser?.status).toBe(
      'present',
    );
    expect(there.agents.calls).toEqual([]);
    const bad = deps();
    bad.deps.agents = fakeAgents({ reply: () => ({ code: 1, stderr: 'offline\nmore' }) });
    const out = await run(bad, extras({ skill: 'no', browser: 'yes' }));
    expect(out.browser).toEqual({
      status: 'failed',
      detail: `npm install --global ${BROWSER_INSTALL.package}: offline`,
    });
  });
  it('pins the browser package to the peer range of @pnyx/app', () => {
    const pkg = JSON.parse(
      readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
    ) as {
      peerDependencies: Record<string, string>;
    };
    expect(BROWSER_INSTALL.package).toBe(
      `playwright-core@${pkg.peerDependencies['playwright-core']}`,
    );
  });
});
