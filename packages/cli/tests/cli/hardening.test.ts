import { describe, expect, it } from 'vitest';
import { CLI_CATALOG, CLI_CODES } from '../../src/messages/catalog';
import { EXIT_BY_CODE, exitClassOf } from '../../src/cli/exit';
import { useColor } from '../../src/cli/color';
import { closest, editDistance } from '../../src/cli/suggest';
import { debugOn, isBrokenPipe, unexpectedText } from '../../src/cli/crash';
import { HELP_GROUPS } from '../../src/messages/help-groups';
import { COMMAND_TABLE } from '../../src/commands/table';
import { ISSUE_CODES } from '@pnyx/core';
import { runCli } from '../helpers/host';
import { VALID_DECK } from '@pnyx/app/testing';

const errors = (r: { out: string }): { code: string; fix?: string }[] =>
  (JSON.parse(r.out) as { errors: { code: string; fix?: string }[] }).errors;

describe('exit codes', () => {
  it('maps every code of the CLI catalog explicitly, and no code the catalog lacks', () => {
    for (const code of CLI_CODES) expect(exitClassOf(code).explicit, code).toBe(true);
    for (const code of Object.keys(EXIT_BY_CODE)) expect(code in CLI_CATALOG, code).toBe(true);
  });
  it('classifies every code of core by a named class', () => {
    for (const code of ISSUE_CODES) expect(exitClassOf(code).explicit, code).toBe(true);
  });
  it('sends an unknown code to 1, never to the invalid-deck class', () => {
    expect(exitClassOf('E_CLI_SOMETHING_NEW')).toEqual({ exit: 1, explicit: false });
  });
  it('gives the registry failure 1 and range errors 2', () => {
    expect(exitClassOf('E_CLI_UPDATE_FAILED').exit).toBe(1);
    expect(exitClassOf('E_CLI_RANGE_INVALID').exit).toBe(2);
  });
});

describe('unknown input', () => {
  it('fails on an unknown global option instead of printing help', async () => {
    for (const argv of [['--bogus'], ['-x'], ['--jsno', 'build']]) {
      const r = await runCli([...argv, '--json']);
      expect(r.code, argv.join(' ')).toBe(2);
      expect(errors(r)[0]?.code).toBe('E_CLI_USAGE_UNKNOWN_OPTION');
    }
  });
  it('suggests the nearest command, subcommand and option within two edits', async () => {
    const cmd = await runCli(['bild', '--json']);
    expect(errors(cmd)[0]?.fix).toContain('Did you mean "build"?');
    const sub = await runCli(['export', 'pdff', '--json']);
    expect(errors(sub)[0]).toMatchObject({ code: 'E_CLI_USAGE_UNKNOWN_SUBCOMMAND' });
    expect(errors(sub)[0]?.fix).toContain('Did you mean "pdf"?');
    const opt = await runCli(['build', '--singel-file', '--json']);
    expect(errors(opt)[0]?.fix).toContain('Did you mean "--single-file"?');
    const far = await runCli(['zzzzzzzz', '--json']);
    expect(errors(far)[0]?.fix).not.toContain('Did you mean');
    expect(far.code).toBe(2);
  });
  it('computes the edit distance', () => {
    expect(editDistance('bild', 'build')).toBe(1);
    expect(editDistance('', 'ab')).toBe(2);
    expect(closest('valdate', ['validate', 'build'])).toBe('validate');
    expect(closest('xyz', ['validate'])).toBeUndefined();
  });
});

describe('help', () => {
  it('works as a command and for groups', async () => {
    const one = await runCli(['help', 'build']);
    expect(one.code).toBe(0);
    expect(one.out).toContain('pnyx build [deck] [options]');
    expect((await runCli(['help', 'export'])).out).toContain('export pdf');
    expect((await runCli(['help', 'export', 'pdf'])).out).toContain('--output');
    expect((await runCli(['help', 'bild', '--json'])).code).toBe(2);
  });
  it('lists every command in exactly one group, with three examples at the top', async () => {
    const heads = COMMAND_TABLE.map((c) => c.name.split(' ')[0]);
    const listed = HELP_GROUPS.flatMap((g) => g.heads);
    expect(new Set(listed)).toEqual(new Set(heads));
    expect(listed).toHaveLength(new Set(listed).size);
    const out = (await runCli(['--help'])).out;
    expect(out).toContain('Examples\n  pnyx init\n  pnyx new my-talk\n  pnyx dev --open');
    expect(out.match(/^ {2}mcp /gm)).toHaveLength(1);
  });
});

describe('output', () => {
  it('prints compact JSON by default and indented JSON with --pretty', async () => {
    const compact = await runCli(['validate', '--json']);
    expect(compact.out.trim().split('\n')).toHaveLength(1);
    const pretty = await runCli(['validate', '--json', '--pretty']);
    expect(pretty.out.trim().split('\n').length).toBeGreaterThan(5);
    expect(JSON.parse(pretty.out)).toEqual(JSON.parse(compact.out));
  });
  it('answers --version --json with the version in data', async () => {
    const r = await runCli(['--version', '--json']);
    expect(JSON.parse(r.out)).toMatchObject({ ok: true, data: { version: '9.9.9' } });
  });
  it('never puts an escape sequence into JSON, even when colour is forced', async () => {
    const r = await runCli(['doctor', '--json', '--color']);
    expect(r.out).not.toContain('\u001b');
    const bad = await runCli(['validate', 'nope.md', '--json', '--color']);
    expect(bad.out).not.toContain('\u001b');
  });
  it('colours failures only when asked and strips them with --no-color', async () => {
    const forced = await runCli(['validate', 'nope.md', '--color']);
    expect(forced.err).toContain('\u001b[');
    const off = await runCli(['validate', 'nope.md', '--no-color']);
    expect(off.err).not.toContain('\u001b');
  });
  it('adds the first-run hint for a missing default deck only', async () => {
    const none = await runCli(['validate'], { files: { 'x.txt': '' } });
    expect(none.err).toContain('Run "pnyx new" to create a deck here.');
    const named = await runCli(['validate', 'nope.md'], { files: { 'x.txt': '' } });
    expect(named.err).not.toContain('pnyx new');
  });
  it('names a missing --cwd folder separately', async () => {
    const r = await runCli(['validate', '--cwd', 'nowhere', '--json'], { cwdExists: false });
    expect(errors(r)[0]?.code).toBe('E_CLI_CWD_NOT_FOUND');
    expect(r.code).toBe(2);
  });
  it('prints the run time and nothing else extra with --verbose', async () => {
    const r = await runCli(['validate', '--verbose']);
    expect(r.err).toContain('finished in 0 ms');
  });
});

describe('colour rules', () => {
  const env = (vars: Record<string, string>) => (n: string) => vars[n];
  it.each([
    [{}, true, true],
    [{}, false, false],
    [{ NO_COLOR: '1' }, true, false],
    [{ NO_COLOR: '' }, true, true],
    [{ TERM: 'dumb' }, true, false],
    [{ FORCE_COLOR: '1' }, false, true],
    [{ CLICOLOR_FORCE: '1' }, false, true],
    [{ FORCE_COLOR: '0' }, false, false],
    [{ NO_COLOR: '1', FORCE_COLOR: '1' }, true, false],
  ])('%j with tty %s gives %s', (vars, tty, expected) => {
    expect(useColor({ env: env(vars), tty })).toBe(expected);
  });
  it('lets the flags win', () => {
    expect(useColor({ env: env({ NO_COLOR: '1' }), tty: false, flag: true })).toBe(true);
    expect(useColor({ env: env({ FORCE_COLOR: '1' }), tty: true, flag: false })).toBe(false);
  });
});

describe('flags that were renamed', () => {
  it('accepts -o and --output on build', async () => {
    for (const flag of ['-o', '--output']) {
      const r = await runCli(['build', flag, 'o1', '--json', '--quiet']);
      expect(JSON.parse(r.out), flag).toMatchObject({ ok: true, data: { output: 'o1' } });
    }
  });
  it('skips the lint gate with --no-lint, which also reads the lint setting', async () => {
    const lint = { run: () => Promise.reject(new Error('the gate must not run')) };
    const flag = await runCli(['build', '--no-lint', '--quiet'], { deps: { lint } });
    expect(flag.code).toBe(0);
    const config = await runCli(['build', '--quiet'], { deps: { lint }, config: 'lint: false\n' });
    expect(config.code).toBe(0);
  });
  it('uses --pin for mcp config and leaves --version to the version flag', async () => {
    const pinned = await runCli(['mcp', 'config', 'claude-code', '--pin', '1.2.3', '--json']);
    expect(pinned.code).toBe(0);
    expect(pinned.out).toContain('1.2.3');
    expect((await runCli(['mcp', 'config', 'claude-code', '--version'])).out).toBe('9.9.9\n');
  });
});

describe('- for stdout and stdin', () => {
  const deck = { 'deck.md': VALID_DECK };
  it('writes notes and the script to stdout and creates no file', async () => {
    for (const cmd of ['notes', 'script']) {
      const r = await runCli(['export', cmd, '-o', '-'], { files: deck });
      expect(r.code, cmd).toBe(0);
      expect(r.out).toContain('# Test deck');
      expect(r.files.has('-')).toBe(false);
      expect(r.files.has('dist/notes.md')).toBe(false);
    }
  });
  it('refuses - together with --json and for commands that write many files', async () => {
    const json = await runCli(['export', 'notes', '-o', '-', '--json'], { files: deck });
    expect(errors(json)[0]?.code).toBe('E_CLI_USAGE_STDOUT_UNSUPPORTED');
    expect(json.code).toBe(2);
    const many = await runCli(['export', 'png', '-o', '-'], { files: deck });
    expect(many.code).toBe(2);
    expect(many.err).toContain('E_CLI_USAGE_STDOUT_UNSUPPORTED');
    expect(many.files.has('-')).toBe(false);
  });
  it('reads a batch from stdin with apply -', async () => {
    const batch = JSON.stringify({ operations: [{ op: 'setMeta', meta: { duration: 7 } }] });
    const system = {
      readStdin: () => Promise.resolve(batch),
    };
    const base = await runCli(['validate'], { files: deck });
    const r = await runCli(['apply', '-', '--json'], {
      files: deck,
      deps: { system: { ...base.deps.system, ...system } },
    });
    expect(JSON.parse(r.out)).toMatchObject({ ok: true, data: { applied: true } });
    expect(new TextDecoder().decode(r.files.get('deck.md'))).toContain('duration: 7');
  });
});

describe('questions', () => {
  it('never asks with --no-input, even on a terminal, and fails with the --yes hint', async () => {
    const base = await runCli(['validate']);
    const asked: string[] = [];
    const deps = {
      system: { ...base.deps.system, interactive: () => true },
      terminal: { confirm: (q: string) => (asked.push(q), Promise.resolve(true)) },
    };
    const r = await runCli(
      ['mcp', 'config', 'claude-code', '--output', '.mcp.json', '--no-input'],
      {
        deps,
      },
    );
    expect(asked).toEqual([]);
    expect(r.code).toBe(2);
    expect(r.err).toContain('E_CLI_NEEDS_TERMINAL');
    expect(r.err).toContain('--yes');
  });

  it('never asks with PNYX_INPUT=false, and still asks with PNYX_INPUT=true', async () => {
    const base = await runCli(['validate']);
    const args = ['mcp', 'config', 'claude-code', '--output', '.mcp.json'];
    const withTerminal = (asked: string[]) => ({
      system: { ...base.deps.system, interactive: () => true },
      terminal: { confirm: (q: string) => (asked.push(q), Promise.resolve(false)) },
    });
    const off: string[] = [];
    const refused = await runCli(args, { deps: withTerminal(off), env: { PNYX_INPUT: 'false' } });
    expect(off).toEqual([]);
    expect(refused.err).toContain('E_CLI_NEEDS_TERMINAL');
    const on: string[] = [];
    await runCli(args, { deps: withTerminal(on), env: { PNYX_INPUT: 'true' } });
    expect(on).not.toEqual([]);
  });
});

describe('unexpected errors', () => {
  it('prints one line and a report hint, the stack only when debugging', () => {
    const error = new Error('boom');
    const quiet = unexpectedText(error, false);
    expect(quiet.trim().split('\n')).toHaveLength(2);
    expect(quiet).toContain('boom');
    expect(quiet).toContain('github.com/lukassto/pnyx/issues');
    expect(quiet).not.toMatch(/\n\s+at /);
    expect(unexpectedText(error, true)).toMatch(/\n\s+at /);
  });
  it('recognises debug switches and a broken pipe', () => {
    expect(debugOn(['--verbose'], () => undefined)).toBe(true);
    expect(debugOn([], (n) => (n === 'PNYX_VERBOSE' ? '1' : undefined))).toBe(true);
    expect(debugOn([], (n) => (n === 'PNYX_VERBOSE' ? '0' : undefined))).toBe(false);
    expect(isBrokenPipe({ code: 'EPIPE' })).toBe(true);
    expect(isBrokenPipe(new Error('x'))).toBe(false);
  });
});

describe('agent session guard', () => {
  it('does not tell the agent how to switch the guard off', async () => {
    const base = await runCli(['validate']);
    const system = {
      ...base.deps.system,
      env: (n: string) => (n === 'CLAUDECODE' ? '1' : undefined),
    };
    const r = await runCli(['update'], { deps: { system } });
    expect(r.err).toContain('E_CLI_AGENT_SESSION');
    expect(r.err).not.toContain('PNYX_ALLOW_IN_AGENT_SESSION');
  });
});
