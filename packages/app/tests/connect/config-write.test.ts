import { parse as parseYaml } from 'yaml';
import { describe, expect, it } from 'vitest';
import { clientConfig } from '../../src/clients/registry';
import { serverSpec } from '../../src/clients/spec';
import { CONFIG_TARGETS, targetOf } from '../../src/connect/config-targets';
import { mergeEntry } from '../../src/connect/merge';
import { isFailure } from '../../src/connect/merge-types';
import { lineDiff } from '../../src/connect/text-diff';
import { tomlProblem } from '../../src/connect/toml-check';
import { connectService } from '../../src/services/connect';
import type { ConnectInput, ConnectOutput } from '../../src/services/connect';
import { fakeAgents, makeDeps, memoryFs } from '../../src/testing';

const spec = serverSpec();
const input = (over: Partial<ConnectInput> = {}): ConnectInput => ({
  agent: undefined,
  yes: true,
  dryRun: false,
  remove: false,
  write: true,
  version: '0.2.0',
  preface: (plan) => plan.map((p) => `${p.id}:${p.file ?? ''}\n${p.diff.join('\n')}`).join('\n'),
  ...over,
});

/** A home folder in memory, one agent installed, and a clock that is fixed. */
function setup(installed: string[], files: Record<string, string> = {}, interactive = false) {
  const home = memoryFs(files, '/home/test');
  const base = makeDeps().deps;
  const asked: string[] = [];
  const deps = {
    agents: fakeAgents({ installed }),
    clock: { now: () => Date.UTC(2026, 11, 11, 10, 30, 0, 123) },
    system: { ...base.system, interactive: () => interactive },
    terminal: { confirm: (q: string) => (asked.push(q), Promise.resolve(true)) },
    userHome: home,
  };
  return { home, deps, asked };
}
const value = (r: Awaited<ReturnType<typeof connectService>>): ConnectOutput => {
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
};
const read = (home: ReturnType<typeof memoryFs>, path: string): string | undefined => {
  const bytes = home.files.get(path);
  return bytes === undefined ? undefined : new TextDecoder().decode(bytes);
};
const backups = (home: ReturnType<typeof memoryFs>): string[] =>
  [...home.files.keys()].filter((k) => k.includes('.bak-'));

describe('the targets of --write', () => {
  it('cover the three formats and name a file below the home folder', () => {
    expect(new Set(CONFIG_TARGETS.map((t) => t.format))).toEqual(new Set(['json', 'yaml', 'toml']));
    for (const t of CONFIG_TARGETS) expect(t.file.startsWith('/')).toBe(false);
  });
  it('write the entry that the snippet of `pnyx mcp config` shows', () => {
    for (const t of CONFIG_TARGETS) {
      const merged = mergeEntry(t, undefined, spec);
      if (isFailure(merged)) throw new Error(merged.detail);
      const snippet = clientConfig(t.agent)?.snippets.find((s) =>
        ['Config file', 'Settings'].includes(s.label),
      );
      expect(snippet, t.agent).toBeDefined();
      if (t.format === 'json')
        expect(JSON.parse(merged.after), t.agent).toEqual(JSON.parse(snippet?.text ?? ''));
      else if (t.format === 'yaml')
        expect(parseYaml(merged.after), t.agent).toEqual(parseYaml(snippet?.text ?? ''));
      else expect(merged.after.trim(), t.agent).toBe(snippet?.text.trim());
    }
  });
});

const FOREIGN: Record<string, { file: string; before: string; keeps: string[] }> = {
  gemini: {
    file: '.gemini/settings.json',
    before:
      '{\n    "theme": "dark",\n    "mcpServers": {\n        "other": { "command": "x" }\n    }\n}\n',
    keeps: ['"theme": "dark"', '"other"'],
  },
  qwen: {
    file: '.qwen/settings.json',
    before: '{"model": "m"}',
    keeps: ['"model": "m"'],
  },
  cursor: {
    file: '.cursor/mcp.json',
    before: '{\n  "mcpServers": {\n    "a": { "url": "https://example.org/mcp" }\n  }\n}\n',
    keeps: ['"a"', 'https://example.org/mcp'],
  },
  hermes: {
    file: '.hermes/config.yaml',
    before: '# my settings\nmodel: x\nmcp_servers:\n  other:\n    command: y # keep me\n',
    keeps: ['# my settings', 'model: x', 'command: y # keep me'],
  },
  codex: {
    file: '.codex/config.toml',
    before:
      '# Codex\nmodel = "m"\n\n[mcp_servers.other]\ncommand = "y"\nargs = [\n  "a",\n  "b",\n]\n\n[profiles.fast]\nmodel = "n"\n',
    keeps: ['# Codex', 'model = "m"', '[mcp_servers.other]', '  "b",', '[profiles.fast]'],
  },
};

describe.each(Object.entries(FOREIGN))('--write for %s', (agent, foreign) => {
  const bin = agent === 'cursor' ? 'cursor' : agent;
  it('creates the file when there is none, without a backup', async () => {
    const { home, deps } = setup([bin]);
    const out = value(await connectService(deps, input({ agent })));
    expect(out.outcomes[0]).toMatchObject({ status: 'written', backup: null });
    expect(read(home, foreign.file)).toContain('pnyx');
    expect(backups(home)).toEqual([]);
    expect(out.registered[0]?.file).toBe(`~/${foreign.file}`);
  });
  it('shows the diff, keeps a backup of the original and everything else in the file', async () => {
    const { home, deps } = setup([bin], { [foreign.file]: foreign.before });
    const out = value(await connectService(deps, input({ agent })));
    const o = out.outcomes[0];
    expect(o?.status).toBe('written');
    expect(o?.diff.some((l) => l.startsWith('+ ') && l.includes('pnyx'))).toBe(true);
    // YAML and TOML are edited in place. JSON is written again with the indentation of the file.
    if (agent === 'hermes' || agent === 'codex')
      expect(o?.diff.some((l) => l.startsWith('- '))).toBe(false);
    expect(o?.backup).toBe(`~/${foreign.file}.bak-20261211T103000123Z`);
    expect(read(home, `${foreign.file}.bak-20261211T103000123Z`)).toBe(foreign.before);
    const after = read(home, foreign.file) ?? '';
    for (const keep of foreign.keeps) expect(after, keep).toContain(keep);
  });
  it('changes nothing the second time and makes no second backup', async () => {
    const { home, deps } = setup([bin], { [foreign.file]: foreign.before });
    await connectService(deps, input({ agent }));
    const once = read(home, foreign.file);
    const out = value(await connectService(deps, input({ agent })));
    expect(out.outcomes[0]).toMatchObject({ status: 'already', backup: null, diff: [] });
    expect(read(home, foreign.file)).toBe(once);
    expect(backups(home)).toHaveLength(1);
  });
});

describe('a file that cannot be parsed', () => {
  it.each([
    ['gemini', '.gemini/settings.json', '{ // comment\n "mcpServers": {} }'],
    ['gemini', '.gemini/settings.json', '[1, 2]'],
    ['hermes', '.hermes/config.yaml', 'a: [unclosed\n'],
    ['hermes', '.hermes/config.yaml', '- just\n- a list\n'],
    ['codex', '.codex/config.toml', 'model = "unclosed\n'],
    ['codex', '.codex/config.toml', 'this is not toml\n'],
    ['codex', '.codex/config.toml', 'mcp_servers.other.command = "x"\n'],
  ])('is refused for %s (%s) and left as it is', async (agent, file, text) => {
    const { home, deps } = setup([agent], { [file]: text });
    const out = value(await connectService(deps, input({ agent })));
    expect(out.outcomes[0]?.status).toBe('failed');
    expect(out.outcomes[0]?.detail).toContain('was not changed');
    expect(read(home, file)).toBe(text);
    expect(backups(home)).toEqual([]);
  });
});

describe('when the file is written', () => {
  it('a dry run shows the diff and writes nothing', async () => {
    const { home, deps } = setup(['gemini'], { '.gemini/settings.json': '{}' });
    const out = value(await connectService(deps, input({ agent: 'gemini', dryRun: true })));
    expect(out.plan[0]?.diff.length).toBeGreaterThan(0);
    expect(read(home, '.gemini/settings.json')).toBe('{}');
    expect(backups(home)).toEqual([]);
  });
  it('--yes alone prints the snippet and does not touch a file', async () => {
    const { home, deps } = setup(['gemini'], { '.gemini/settings.json': '{}' });
    const out = value(await connectService(deps, input({ agent: 'gemini', write: false })));
    expect(out.outcomes[0]?.status).toBe('printed');
    expect(read(home, '.gemini/settings.json')).toBe('{}');
  });
  it('a yes in a terminal writes an agent that has no add command, after the diff was shown', async () => {
    const { home, deps, asked } = setup(['gemini'], { '.gemini/settings.json': '{}' }, true);
    const out = value(
      await connectService(deps, input({ agent: 'gemini', write: false, yes: false })),
    );
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain('+ ');
    expect(asked[0]).toContain('~/.gemini/settings.json');
    expect(out.outcomes[0]?.status).toBe('written');
    expect(read(home, '.gemini/settings.json')).toContain('pnyx');
  });
  it('a no in a terminal leaves the file alone', async () => {
    const { home, deps } = setup(['gemini'], { '.gemini/settings.json': '{}' }, true);
    deps.terminal.confirm = () => Promise.resolve(false);
    const r = await connectService(deps, input({ agent: 'gemini', write: false, yes: false }));
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_NOT_CONFIRMED');
    expect(read(home, '.gemini/settings.json')).toBe('{}');
  });
  it('--write replaces the add command of an agent that has a file, and never runs an add command that asks', async () => {
    const { deps } = setup(['codex', 'hermes']);
    const out = value(await connectService(deps, input()));
    expect(out.outcomes.map((o) => o.status)).toEqual(['written', 'written']);
    expect(deps.agents.calls.filter((c) => c.includes('add'))).toEqual([]);
  });
  it('fails clearly when there is no home folder', async () => {
    const { deps } = setup(['gemini']);
    const out = value(await connectService({ ...deps, userHome: undefined }, input()));
    expect(out.outcomes[0]).toMatchObject({ status: 'failed' });
    expect(out.outcomes[0]?.detail).toContain('no home folder');
  });
});

describe('the diff and the TOML check', () => {
  it('shows only changed lines with a little context and is empty for equal texts', () => {
    expect(lineDiff('a\nb\n', 'a\nb\n')).toEqual([]);
    const lines = lineDiff(
      ['1', '2', '3', '4', '5', '6', '7', '8', '9'].join('\n'),
      ['1', '2', '3', 'x', '5', '6', '7', '8', '9'].join('\n'),
    );
    expect(lines).toEqual(['  2', '  3', '- 4', '+ x', '  5', '  6']);
  });
  it('accepts multi-line values and comments, and names the first bad line', () => {
    expect(
      tomlProblem('a = [\n  1, # c\n  2,\n]\nb = """\nx = [\n"""\n[t]\nk = "v # not a comment"\n'),
    ).toBeUndefined();
    expect(tomlProblem('ok = 1\nbad line\n')).toBe('line 2 is not valid TOML');
    expect(tomlProblem('a = [1, 2\n')).toContain('not closed');
  });
  it('the agent table knows a target for the agents that only print', () => {
    for (const id of ['gemini', 'hermes', 'cursor', 'qwen']) expect(targetOf(id)).toBeDefined();
    expect(targetOf('claude-code')).toBeUndefined();
  });
});
