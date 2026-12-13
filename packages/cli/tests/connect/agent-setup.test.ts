import { describe, expect, it } from 'vitest';
import { fakeAgents, makeDeps, memoryFs } from '@pnyx/app/testing';
import type { FakeAgentsOptions } from '@pnyx/app/testing';
import { runCli } from '../helpers/host';

/** A temporary home and the skill of the package, both in memory: the real home is never touched. */
function machine(home: Record<string, string> = {}) {
  return {
    userHome: memoryFs(home, '/tmp/home'),
    skillSource: memoryFs({ 'SKILL.md': '# skill\n', 'reference/a.md': 'a\n' }, '/pkg/skills/pnyx'),
  };
}
const run = (
  argv: string[],
  o: FakeAgentsOptions = {},
  env: Record<string, string> = {},
  m = machine(),
  config?: string,
) =>
  runCli(argv, {
    files: {},
    env,
    ...(config === undefined ? {} : { config }),
    deps: {
      agents: fakeAgents(o),
      system: { ...makeDeps().deps.system, env: (n: string) => env[n] },
      ...m,
    },
  }).then((r) => ({ ...r, m }));
/** The list command of the agent shows pnyx once an entry exists. */
const listsPnyx = (l: string) => (l.endsWith('mcp list') ? { stdout: 'pnyx  npx' } : {});
const lines = (out: string): string[] => out.trimEnd().split('\n');

describe('pnyx init --write', () => {
  const gemini = ['init', '--agent', 'gemini', '--write', '--yes', '--no-skill'];
  it('edits the file, shows the diff and the backup, and ends with the reload command', async () => {
    const before = '{\n  "theme": "dark"\n}\n';
    const m = machine({ '.gemini/settings.json': before });
    const r = await run(gemini, { installed: ['gemini'], reply: listsPnyx }, {}, m);
    expect(r.out).toContain('Gemini CLI  edit ~/.gemini/settings.json, a backup copy is kept');
    expect(r.out).toContain('+     "pnyx": {');
    expect(r.out).toContain(
      '+ Gemini CLI: entry written to ~/.gemini/settings.json, backup ~/.gemini/settings.json.bak-19700101T000001000Z',
    );
    expect(
      new TextDecoder().decode(
        m.userHome.files.get('.gemini/settings.json.bak-19700101T000001000Z'),
      ),
    ).toBe(before);
    expect(
      JSON.parse(new TextDecoder().decode(m.userHome.files.get('.gemini/settings.json'))),
    ).toMatchObject({
      theme: 'dark',
      mcpServers: { pnyx: { command: 'npx', args: ['-y', '@pnyx/cli', 'mcp'] } },
    });
    expect(lines(r.out).slice(-3)).toEqual([
      '',
      'Load pnyx in your agents:',
      '  Gemini CLI: in a running session run `/mcp refresh`, or start a new session',
    ]);
  });
  it('is quiet the second time: nothing to change, no new backup', async () => {
    const m = machine();
    await run(gemini, { installed: ['gemini'] }, {}, m);
    const again = await run(gemini, { installed: ['gemini'] }, {}, m);
    expect(again.out).toContain('already holds the entry, nothing to change');
    expect(again.out).toContain('+ Gemini CLI: already connected');
    expect([...m.userHome.files.keys()].filter((k) => k.includes('.bak-'))).toEqual([]);
  });
  it('refuses a file it cannot parse and exits 1 with the file untouched', async () => {
    const m = machine({ '.gemini/settings.json': '{ "a": // comment\n}' });
    const r = await run(gemini, { installed: ['gemini'] }, {}, m);
    expect(r.code).toBe(1);
    expect(r.out).toContain('not edited: The config file ~/.gemini/settings.json was not changed');
    expect(r.out).toContain('x Gemini CLI: failed:');
    expect(new TextDecoder().decode(m.userHome.files.get('.gemini/settings.json'))).toBe(
      '{ "a": // comment\n}',
    );
  });
  it('a dry run shows the diff and writes nothing', async () => {
    const r = await run(['init', '--agent', 'gemini', '--write', '--dry-run'], {
      installed: ['gemini'],
    });
    expect(r.out).toContain('+     "pnyx": {');
    expect(r.out).toContain('Dry run: nothing was changed.');
    expect(r.m.userHome.files.size).toBe(0);
  });
  it('is refused in an agent session, except as a dry run', async () => {
    const r = await run([...gemini, '--json'], { installed: ['gemini'] }, { CLAUDECODE: '1' });
    expect(JSON.parse(r.out)).toMatchObject({ errors: [{ code: 'E_CLI_AGENT_SESSION' }] });
    expect(r.m.userHome.files.size).toBe(0);
  });
  it('without --write and without a terminal an agent with no add command only prints', async () => {
    const r = await run(['init', '--agent', 'gemini', '--yes', '--no-skill'], {
      installed: ['gemini'],
    });
    expect(r.out).toContain('- Gemini CLI: not run, see above');
    expect(r.m.userHome.files.size).toBe(0);
  });
});

describe('what the check says', () => {
  it('keeps three levels apart: entry present, server starts, not verified with the agent', async () => {
    let added = false;
    const r = await run(['init', '--yes', '--no-skill'], {
      installed: ['claude', 'amp', 'npx'],
      reply: (l) => {
        if (l.includes('mcp add')) added = true;
        return l === 'claude mcp list' && added ? { stdout: 'pnyx: x' } : {};
      },
    });
    expect(r.out).toContain('pass  the MCP server of this install starts and lists 8 tools');
    expect(r.out).toContain(
      'pass  the registered command `npx -y @pnyx/cli mcp` starts and lists 8 tools',
    );
    expect(r.out).toContain('pass  Claude Code: entry present, its own list command shows pnyx');
    expect(r.out).toContain('info  Amp: not verified with the agent, it has no list command');
    expect(r.out).toContain(
      'info  not verified with the agent: pnyx cannot look inside a running agent.',
    );
  });
  it('does not claim the registered command works when it could not be started here', async () => {
    const r = await run(['init', '--yes', '--no-skill'], { installed: ['amp'] });
    expect(r.out).toContain(
      'info  the registered command `npx -y @pnyx/cli mcp` could not be started from here',
    );
    expect(r.out).not.toContain('pass  the registered command');
  });
  it('fails, with a fix, when the registered command does not answer as an MCP server', async () => {
    const r = await run(['init', '--yes', '--no-skill'], { installed: ['amp', 'npx'], tools: 2 });
    expect(r.out).toContain(
      'fail  the registered command `npx -y @pnyx/cli mcp` did not work as an MCP server',
    );
    expect(r.out).toContain('fix: run `npx -y @pnyx/cli mcp` in a terminal');
    expect(r.code).toBe(1);
  });
  it('names a file that was written when the agent cannot confirm it', async () => {
    const r = await run(['init', '--agent', 'cursor', '--write', '--yes', '--no-skill'], {
      installed: ['cursor'],
    });
    expect(r.out).toContain(
      'info  Cursor: entry present in ~/.cursor/mcp.json, not verified with the agent (it has no list command)',
    );
  });
  it('shows the new fields in --json', async () => {
    const r = await run(['init', '--yes', '--no-skill', '--json'], {
      installed: ['claude', 'npx'],
    });
    const d = (JSON.parse(r.out) as { data: Record<string, unknown> }).data;
    expect(d).toMatchObject({
      command: { line: 'npx -y @pnyx/cli mcp', source: 'npx' },
      registeredCommand: { command: 'npx -y @pnyx/cli mcp', check: { ok: true, toolCount: 8 } },
      reload: [{ id: 'claude-code', command: '/mcp' }],
      skill: [],
      browser: null,
    });
  });
});

describe('the reload hint', () => {
  it.each([
    ['claude', 'Claude Code', 'in a running session run `/mcp`, or start a new session'],
    ['codex', 'OpenAI Codex', 'start a new session, it reads its MCP servers at start'],
    [
      'code',
      'VS Code',
      'in a running session run `Developer: Reload Window`, or start a new session',
    ],
  ])('for %s the last line is its own', async (bin, label, text) => {
    const r = await run(['init', '--yes', '--no-skill'], { installed: [bin] });
    expect(lines(r.out).at(-1)).toBe(`  ${label}: ${text}`);
  });
  it('is not printed when nothing was connected', async () => {
    const r = await run(['init', '--yes', '--no-skill'], { installed: ['cursor'] });
    expect(r.out).not.toContain('Load pnyx in your agents');
  });
});

describe('the command the agents get', () => {
  it('is pnyx mcp when this version is on PATH, otherwise npx with a warning', async () => {
    const global = await run(['init', '--dry-run'], {
      installed: ['claude', 'pnyx'],
      reply: (l) => (l === 'pnyx --version' ? { stdout: '9.9.9\n' } : {}),
    });
    expect(global.out).toContain('claude mcp add --scope user pnyx -- pnyx mcp');
    expect(global.out).toContain('pnyx 9.9.9 is on PATH, so the agents start `pnyx mcp`.');
    const npx = await run(['init', '--dry-run'], { installed: ['claude'] });
    expect(npx.out).toContain('which checks the npm registry on every start');
    expect(npx.out).toContain('`npm install --global @pnyx/cli`');
    const old = await run(['init', '--dry-run'], {
      installed: ['claude', 'pnyx'],
      reply: (l) => (l === 'pnyx --version' ? { stdout: '0.1.0' } : {}),
    });
    expect(old.out).toContain('pnyx on PATH reports "0.1.0", this is 9.9.9');
    expect(old.out).toContain('npx -y @pnyx/cli mcp');
  });
});

describe('the skill in init', () => {
  it('--skill installs it into the user folder of each found agent, in the temporary home', async () => {
    const r = await run(['init', '--yes', '--skill'], { installed: ['claude', 'code'] });
    expect(r.out).toContain('+ Claude Code: skill installed in ~/.claude/skills/pnyx');
    expect(r.out).toContain('- VS Code: no user skill folder is known');
    expect([...r.m.userHome.files.keys()]).toContain('.claude/skills/pnyx/SKILL.md');
  });
  it('--no-skill leaves it out, says how to install it later, and both flags are an error', async () => {
    const r = await run(['init', '--yes', '--no-skill'], { installed: ['claude'] });
    expect(r.out).toContain('Install it with `pnyx skill install --agent <id>`');
    expect(r.m.userHome.files.size).toBe(0);
    const both = await run(['init', '--skill', '--no-skill', '--json'], { installed: ['claude'] });
    expect(both.code).toBe(2);
  });
});

describe('pnyx skill install', () => {
  it('goes to the user folder outside a project, in the temporary home', async () => {
    const r = await run(['skill', 'install', '--agent', 'claude-code']);
    expect(r.out).toContain(
      'Installed the pnyx skill for Claude Code in ~/.claude/skills/pnyx (2 files).',
    );
    expect(r.out).toContain('Start a new Claude Code session so it loads the skill.');
    expect([...r.m.userHome.files.keys()]).toContain('.claude/skills/pnyx/reference/a.md');
    expect([...r.files.keys()]).toEqual([]);
  });
  it('goes to the project inside a project, and --scope decides otherwise', async () => {
    const inside = await run(
      ['skill', 'install', '--agent', 'claude'],
      {},
      {},
      machine(),
      'deck: deck.md\n',
    );
    expect(inside.out).toContain('in .claude/skills/pnyx');
    expect([...inside.files.keys()]).toContain('.claude/skills/pnyx/SKILL.md');
    expect(inside.m.userHome.files.size).toBe(0);
    const user = await run(
      ['skill', 'install', '--agent', 'claude', '--scope', 'user'],
      {},
      {},
      machine(),
      'deck: deck.md\n',
    );
    expect(user.m.userHome.files.size).toBeGreaterThan(0);
    const bad = await run(['skill', 'install', '--agent', 'claude', '--scope', 'both', '--json']);
    expect(bad.code).toBe(2);
  });
  it('needs --agent, is refused in an agent session and allowed as a dry run', async () => {
    const none = await run(['skill', 'install', '--json']);
    expect(JSON.parse(none.out)).toMatchObject({
      errors: [{ code: 'E_CLI_USAGE_MISSING_ARGUMENT' }],
    });
    const refused = await run(
      ['skill', 'install', '--agent', 'claude', '--json'],
      {},
      { CLAUDECODE: '1' },
    );
    expect(JSON.parse(refused.out)).toMatchObject({ errors: [{ code: 'E_CLI_AGENT_SESSION' }] });
    const dry = await run(
      ['skill', 'install', '--agent', 'claude', '--dry-run'],
      {},
      { CLAUDECODE: '1' },
    );
    expect(dry.code).toBe(0);
    expect(dry.out).toContain('Dry run: would copy 2 files');
    expect(dry.m.userHome.files.size).toBe(0);
  });
  it('reports a second run as current and a foreign folder as an error', async () => {
    const m = machine();
    await run(['skill', 'install', '--agent', 'claude'], {}, {}, m);
    const again = await run(['skill', 'install', '--agent', 'claude'], {}, {}, m);
    expect(again.out).toContain('is already current');
    const foreign = await run(
      ['skill', 'install', '--agent', 'claude', '--json'],
      {},
      {},
      machine({ '.claude/skills/pnyx/SKILL.md': 'mine' }),
    );
    expect(JSON.parse(foreign.out)).toMatchObject({ errors: [{ code: 'E_SKILL_EXISTS' }] });
    expect(foreign.code).toBe(1);
  });
});
