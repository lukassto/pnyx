import { FORBIDDEN_DASHES } from '../helpers/dashes';
import { describe, expect, it } from 'vitest';
import { HANDLERS } from '../../src/commands/index';
import { COMMAND_TABLE, GLOBAL_OPTIONS, resolveCommand } from '../../src/commands/table';
import { runCli } from '../helpers/host';
import { VALID_DECK } from '@pnyx/app/testing';

const golden = (name: string) => `../golden/${name}`;

describe('command table', () => {
  it('has a handler for every command and no handler without a command', () => {
    expect(Object.keys(HANDLERS).sort()).toEqual(COMMAND_TABLE.map((c) => c.name).sort());
  });
  it('has unique names, unique option names and texts without forbidden dashes', () => {
    expect(new Set(COMMAND_TABLE.map((c) => c.name)).size).toBe(COMMAND_TABLE.length);
    for (const c of COMMAND_TABLE) {
      // A command may use the name of a global option for its own (mcp config --version).
      const names = [
        ...c.options,
        ...GLOBAL_OPTIONS.filter((g) => !c.options.some((o) => o.name === g.name)),
      ].map((o) => o.name);
      expect(new Set(names).size, c.name).toBe(names.length);
      const text = JSON.stringify(c);
      expect(text).not.toMatch(FORBIDDEN_DASHES);
      expect(c.examples.length, c.name).toBeGreaterThan(0);
    }
  });
  it('resolves the longest command', () => {
    expect(resolveCommand(['export', 'pdf', 'deck.md'])?.def.name).toBe('export pdf');
    expect(resolveCommand(['export'])).toBeUndefined();
    expect(resolveCommand(['build', 'x'])?.rest).toEqual(['x']);
  });
});

describe('help', () => {
  it('root help', async () => {
    await expect((await runCli([])).out).toMatchFileSnapshot(golden('help-root.txt'));
  });
  it.each(['build', 'export pdf', 'template save', 'serve'])('help for %s', async (name) => {
    const r = await runCli([...name.split(' '), '--help']);
    expect(r.code).toBe(0);
    await expect(r.out).toMatchFileSnapshot(golden(`help-${name.replace(' ', '-')}.txt`));
  });
  it('group help and version', async () => {
    expect((await runCli(['export'])).out).toContain('export pdf');
    expect((await runCli(['--version'])).out).toBe('9.9.9\n');
  });
});

describe('usage errors', () => {
  it.each([
    [['nope'], 'E_CLI_USAGE_UNKNOWN_COMMAND'],
    [['build', '--nope'], 'E_CLI_USAGE_UNKNOWN_OPTION'],
    [['template', 'show'], 'E_CLI_USAGE_MISSING_ARGUMENT'],
    [['validate', 'a', 'b'], 'E_CLI_USAGE_EXTRA_ARGUMENT'],
    [['serve', '--port', 'x'], 'E_CLI_USAGE_BAD_VALUE'],
    [['schema', 'bogus'], 'E_CLI_USAGE_BAD_VALUE'],
  ])('%j gives %s with exit 2', async (argv, code) => {
    const r = await runCli([...argv, '--json']);
    const json = JSON.parse(r.out) as { ok: boolean; errors: { code: string; fix?: string }[] };
    expect(r.code).toBe(2);
    expect(json.ok).toBe(false);
    expect(json.errors[0]?.code).toBe(code);
    expect(json.errors[0]?.fix).toBeTruthy();
  });
  it('rejects a bad config file', async () => {
    const r = await runCli(['validate'], { config: 'bogus: 1' });
    expect(r.code).toBe(2);
    expect(r.err).toContain('E_CLI_CONFIG_INVALID');
  });
  it('rejects a bad environment variable', async () => {
    expect((await runCli(['validate'], { env: { PNYX_PORT: 'x' } })).code).toBe(2);
  });
});

describe('--json golden outputs', () => {
  it('validate success', async () => {
    const r = await runCli(['validate', '--json']);
    expect(r.code).toBe(0);
    await expect(r.out).toMatchFileSnapshot(golden('validate-ok.json'));
  });
  it('validate failure has exit 3 and the issue fields', async () => {
    const r = await runCli(['validate', '--json'], {
      files: {
        'deck.md': VALID_DECK.replace('text: One point only.', 'text: One point only.\nbogus: 1'),
      },
    });
    expect(r.code).toBe(3);
    await expect(r.out).toMatchFileSnapshot(golden('validate-error.json'));
  });
  it('missing deck', async () => {
    const r = await runCli(['validate', 'nope.md', '--json']);
    expect(r.code).toBe(1);
    expect(JSON.parse(r.out)).toMatchObject({ ok: false, errors: [{ code: 'E_FS_NOT_FOUND' }] });
  });
  it('path outside the project is a security error', async () => {
    const r = await runCli(['validate', '../x.md', '--json']);
    expect(r.code).toBe(5);
  });
  it('template list', async () => {
    await expect((await runCli(['template', 'list', '--json'])).out).toMatchFileSnapshot(
      golden('template-list.json'),
    );
  });
  it('theme list', async () => {
    await expect((await runCli(['theme', 'list', '--json'])).out).toMatchFileSnapshot(
      golden('theme-list.json'),
    );
  });
  it('doctor without optional tools is healthy', async () => {
    const r = await runCli(['doctor', '--json']);
    expect(r.code).toBe(0);
    await expect(r.out).toMatchFileSnapshot(golden('doctor.json'));
  });
  it('build writes files and reports them', async () => {
    const r = await runCli(['build', '--json', '--no-lint', '--quiet']);
    const json = JSON.parse(r.out) as { data: { files: { path: string }[] } };
    expect(r.code).toBe(0);
    expect(json.data.files.map((f) => f.path).sort()).toContain('index.html');
    expect(r.err).toBe('');
  });
  it('missing browser tools exit 4', async () => {
    const r = await runCli(['render', '--json']);
    expect(r.code).toBe(4);
    expect(JSON.parse(r.out)).toMatchObject({ errors: [{ code: 'E_CLI_DEP_PLAYWRIGHT' }] });
  });
});

describe('human output', () => {
  it('prints problems on stderr with code, slide and fix', async () => {
    const r = await runCli(['validate'], {
      files: {
        'deck.md': VALID_DECK.replace('text: One point only.', 'text: One point only.\nbogus: 1'),
      },
    });
    expect(r.out).toBe('');
    expect(r.err).toMatch(
      /error E_SCHEMA_UNKNOWN_FIELD \(deck\.md, slide 2, bogus, line 19\): .+\n {2}fix: /,
    );
  });
  it('uses no colour codes when colour is off', async () => {
    expect((await runCli(['validate'], { files: { 'deck.md': 'x' } })).err).not.toContain('\u001b');
  });
  it('flags override config which overrides defaults', async () => {
    const r = await runCli(['build', '--no-lint', '--json', '-o', 'flag-out'], {
      config: 'output: config-out\n',
    });
    expect(JSON.parse(r.out)).toMatchObject({ data: { output: 'flag-out' } });
    const c = await runCli(['build', '--no-lint', '--json'], { config: 'output: config-out\n' });
    expect(JSON.parse(c.out)).toMatchObject({ data: { output: 'config-out' } });
    const e = await runCli(['build', '--no-lint', '--json'], {
      config: 'output: config-out\n',
      env: { PNYX_OUTPUT: 'env-out' },
    });
    expect(JSON.parse(e.out)).toMatchObject({ data: { output: 'env-out' } });
  });
});
