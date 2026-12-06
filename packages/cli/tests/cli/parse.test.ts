import { describe, expect, it } from 'vitest';
import { parseCommandLine } from '../../src/cli/parse';
import type { Parsed } from '../../src/cli/parse';

const run = (...argv: string[]) => {
  const r = parseCommandLine(argv);
  if (!r.ok) throw new Error(`expected ok: ${r.error[0]?.code}`);
  return r.value;
};
const error = (...argv: string[]) => {
  const r = parseCommandLine(argv);
  if (r.ok) throw new Error('expected an error');
  return r.error[0]!;
};
const asRun = (p: Parsed) => {
  if (p.kind !== 'run') throw new Error(`not a run: ${p.kind}`);
  return p;
};

describe('version, help and home', () => {
  it('answers --version and -v before anything else', () => {
    expect(run('--version').kind).toBe('version');
    expect(run('build', '-v').kind).toBe('version');
  });
  it('shows the home screen for no command and root help for --help', () => {
    expect(run().kind).toBe('home');
    expect(run('--no-banner').kind).toBe('home');
    expect(run('--help')).toEqual({ kind: 'help', command: undefined });
    expect(run('-h')).toEqual({ kind: 'help', command: undefined });
  });
  it('rejects an unknown global option when there is no command', () => {
    expect(error('--bogus').code).toBe('E_CLI_USAGE_UNKNOWN_OPTION');
  });
  it('gives help for a command, a group and via the help word', () => {
    expect(run('build', '--help')).toEqual({ kind: 'help', command: 'build' });
    expect(run('export', 'pdf', '-h')).toEqual({ kind: 'help', command: 'export pdf' });
    expect(run('help')).toEqual({ kind: 'help', command: undefined });
    expect(run('help', 'build')).toEqual({ kind: 'help', command: 'build' });
    expect(run('help', 'export', 'pdf')).toEqual({ kind: 'help', command: 'export pdf' });
    expect(run('help', 'export')).toEqual({ kind: 'help', command: 'export' });
    expect(run('export')).toEqual({ kind: 'help', command: 'export' });
    expect(run('export', '--help')).toEqual({ kind: 'help', command: 'export' });
  });
  it('rejects help for something that does not exist, with a suggestion', () => {
    const e = error('help', 'biuld');
    expect(e.code).toBe('E_CLI_USAGE_UNKNOWN_COMMAND');
    expect(e.fix).toContain('build');
  });
});

describe('finding the command', () => {
  it('skips global flags and global values before the command', () => {
    expect(asRun(run('--json', 'validate')).def.name).toBe('validate');
    expect(asRun(run('--no-color', '-q', 'validate')).def.name).toBe('validate');
    expect(asRun(run('--cwd', 'some/dir', 'validate')).def.name).toBe('validate');
    expect(asRun(run('--cwd=some/dir', 'validate')).def.name).toBe('validate');
    expect(asRun(run('--config', 'c.yaml', 'build')).args.values.config).toBe('c.yaml');
  });
  it('does not take an option of the command as a global one', () => {
    const p = asRun(run('build', '--single-file', 'talk.md'));
    expect(p.args.positionals).toEqual(['talk.md']);
    expect(p.args.values['single-file']).toBe(true);
  });
  it('stops reading command words at the first unknown option', () => {
    expect(error('--bogus', 'validate').code).toBe('E_CLI_USAGE_UNKNOWN_OPTION');
  });
  it('suggests the closest command for a typo', () => {
    const e = error('validte');
    expect(e.code).toBe('E_CLI_USAGE_UNKNOWN_COMMAND');
    expect(e.fix).toContain('validate');
  });
  it('suggests the closest subcommand of a group', () => {
    const e = error('export', 'pff');
    expect(e.code).toBe('E_CLI_USAGE_UNKNOWN_SUBCOMMAND');
    expect(e.fix).toContain('pdf');
  });
  it('names an unknown command without a suggestion when nothing is close', () => {
    const e = error('zzzzzzzzzzzz');
    expect(e.code).toBe('E_CLI_USAGE_UNKNOWN_COMMAND');
    expect(e.message).toContain('zzzzzzzzzzzz');
  });
  it('shows help for an unknown word with --help instead of failing', () => {
    expect(run('zzzz', '--help')).toEqual({ kind: 'help', command: 'zzzz' });
  });
  it('still fails for unknown multi word commands with --help', () => {
    expect(error('zzzz', 'yyyy', '--help').code).toBe('E_CLI_USAGE_UNKNOWN_COMMAND');
  });
});

describe('options', () => {
  it('reads values after a space, after = and as short options', () => {
    expect(asRun(run('build', '--output', 'a')).args.values.output).toBe('a');
    expect(asRun(run('build', '--output=b')).args.values.output).toBe('b');
    expect(asRun(run('build', '-o', 'c')).args.values.output).toBe('c');
  });
  it('does not know the old alias names', () => {
    expect(error('build', '--out', 'x').code).toBe('E_CLI_USAGE_UNKNOWN_OPTION');
    expect(error('render', '--dir', 'shots2').code).toBe('E_CLI_USAGE_UNKNOWN_OPTION');
  });
  it('reads --no-x for an option that is named no-x', () => {
    const p = asRun(run('dev', '--no-lint'));
    expect(p.args.values['no-lint']).toBe(true);
    expect(p.args.values.lint).toBeUndefined();
  });
  it('reads --no-color as a negated global option', () => {
    expect(asRun(run('validate', '--no-color')).args.values.color).toBe(false);
  });
  it('rejects an unknown option with the command, a hint and a suggestion', () => {
    const e = error('build', '--singel-file');
    expect(e.code).toBe('E_CLI_USAGE_UNKNOWN_OPTION');
    expect(e.fix).toContain('--single-file');
  });
  it('rejects a missing value and a value for a flag', () => {
    expect(error('build', '--output').code).toBe('E_CLI_USAGE_UNKNOWN_OPTION');
    expect(error('build', '--single-file=yes').code).toBe('E_CLI_USAGE_UNKNOWN_OPTION');
  });
  it('treats everything after -- as positional', () => {
    const p = asRun(run('validate', '--', '--odd.md'));
    expect(p.args.positionals).toEqual(['--odd.md']);
  });
});

describe('arguments', () => {
  it('rejects a missing required argument', () => {
    expect(error('mcp', 'config').code).toBe('E_CLI_USAGE_MISSING_ARGUMENT');
  });
  it('rejects one argument too many', () => {
    const e = error('validate', 'a.md', 'b.md');
    expect(e.code).toBe('E_CLI_USAGE_EXTRA_ARGUMENT');
    expect(e.message).toContain('b.md');
  });
  it('keeps the arguments after the command words', () => {
    expect(asRun(run('export', 'pdf', 'talk.md')).args.positionals).toEqual(['talk.md']);
  });
});
