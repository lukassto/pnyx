import { describe, expect, it } from 'vitest';
import { planSpawn, quoteForCmd, resolveProgram } from '../../src/adapters/program';
import type { ProgramEnv } from '../../src/adapters/program';

const win = (over: Partial<ProgramEnv> = {}): ProgramEnv => ({
  platform: 'win32',
  path: 'C:\\npm;C:\\Windows',
  pathExt: '.COM;.EXE;.BAT;.CMD',
  ...over,
});
const files = (...names: string[]) => {
  const set = new Set(names);
  return (f: string) => set.has(f);
};

describe('resolveProgram', () => {
  it('tries every PATHEXT extension in a folder before the next folder', () => {
    const both = files('C:\\npm\\claude.CMD', 'C:\\Windows\\claude.EXE');
    expect(resolveProgram('claude', win(), both)).toBe('C:\\npm\\claude.CMD');
    const inOne = files('C:\\npm\\claude.CMD', 'C:\\npm\\claude.EXE');
    expect(resolveProgram('claude', win(), inOne)).toBe('C:\\npm\\claude.EXE');
  });
  it('follows the order of PATHEXT, not a fixed one', () => {
    const exists = files('C:\\npm\\x.CMD', 'C:\\npm\\x.EXE');
    expect(resolveProgram('x', win({ pathExt: '.CMD;.EXE' }), exists)).toBe('C:\\npm\\x.CMD');
  });
  it('uses the default extensions without PATHEXT and trims a trailing slash', () => {
    const exists = files('C:\\npm\\codex.COM');
    expect(resolveProgram('codex', win({ pathExt: undefined, path: 'C:\\npm\\' }), exists)).toBe(
      'C:\\npm\\codex.COM',
    );
  });
  it('takes a name that has an extension as it is, then with extensions', () => {
    expect(resolveProgram('tool.cmd', win(), files('C:\\npm\\tool.cmd'))).toBe('C:\\npm\\tool.cmd');
    expect(resolveProgram('C:\\a b\\node', win(), files('C:\\a b\\node.EXE'))).toBe(
      'C:\\a b\\node.EXE',
    );
  });
  it('finds nothing when nothing exists', () => {
    expect(resolveProgram('claude', win(), files())).toBeUndefined();
    expect(resolveProgram('claude', win({ path: undefined }), files())).toBeUndefined();
  });
  it('looks up plain names with a colon-separated PATH on POSIX', () => {
    const env: ProgramEnv = { platform: 'linux', path: '/a:/b', pathExt: '.EXE' };
    expect(resolveProgram('tool', env, files('/b/tool', '/b/tool.EXE'))).toBe('/b/tool');
  });
});

describe('planSpawn on Windows', () => {
  it('starts .exe and .com directly with the arguments unchanged', () => {
    const plan = planSpawn(['claude', 'mcp', 'add', 'a b'], win(), files('C:\\npm\\claude.EXE'));
    expect(plan).toEqual({
      ok: true,
      file: 'C:\\npm\\claude.EXE',
      args: ['mcp', 'add', 'a b'],
      verbatim: false,
    });
    const com = planSpawn(['x'], win(), files('C:\\Windows\\x.COM'));
    expect(com).toMatchObject({ ok: true, file: 'C:\\Windows\\x.COM', verbatim: false });
  });
  it('starts .cmd and .bat shims through cmd.exe with every word quoted', () => {
    const exists = files('C:\\npm\\claude.CMD');
    const plan = planSpawn(
      ['claude', 'mcp', 'add', '--scope', 'user', 'pnyx', '--', 'npx'],
      win(),
      exists,
    );
    expect(plan).toEqual({
      ok: true,
      file: 'cmd.exe',
      args: [
        '/d',
        '/s',
        '/c',
        '""C:\\npm\\claude.CMD" "mcp" "add" "--scope" "user" "pnyx" "--" "npx""',
      ],
      verbatim: true,
    });
    const bat = planSpawn(['tool'], win({ pathExt: '.BAT' }), files('C:\\npm\\tool.BAT'));
    expect(bat).toMatchObject({ ok: true, file: 'cmd.exe', verbatim: true });
  });
  it('uses ComSpec for the interpreter and keeps spaces and brackets inside the quotes', () => {
    const exists = files('C:\\Program Files (x86)\\n\\a.CMD');
    const env = win({
      path: 'C:\\Program Files (x86)\\n',
      comSpec: 'C:\\Windows\\System32\\cmd.exe',
    });
    const plan = planSpawn(['a', 'x & y'], env, exists);
    expect(plan).toMatchObject({ ok: true, file: 'C:\\Windows\\System32\\cmd.exe' });
    expect(plan.ok && plan.args[3]).toBe('""C:\\Program Files (x86)\\n\\a.CMD" "x & y""');
  });
  it.each(['say "hi"', '%PATH%', 'a^b', 'hello!', 'two\nlines', 'tab\there', 'back\\'])(
    'refuses the argument %j for a .cmd shim',
    (arg) => {
      const plan = planSpawn(['claude', arg], win(), files('C:\\npm\\claude.CMD'));
      expect(plan.ok).toBe(false);
      if (!plan.ok) expect(plan.reason).toContain('cmd.exe');
    },
  );
  it('does not touch the same arguments for an .exe', () => {
    const plan = planSpawn(['claude', 'say "hi"', '%PATH%'], win(), files('C:\\npm\\claude.EXE'));
    expect(plan).toMatchObject({ ok: true, args: ['say "hi"', '%PATH%'], verbatim: false });
  });
  it('refuses a shim whose own path needs more than quotes', () => {
    const plan = planSpawn(['a'], win({ path: 'C:\\100%' }), files('C:\\100%\\a.CMD'));
    expect(plan.ok).toBe(false);
  });
  it('passes an unknown program through, so the system reports it', () => {
    expect(planSpawn(['nope', '1'], win(), files())).toEqual({
      ok: true,
      file: 'nope',
      args: ['1'],
      verbatim: false,
    });
  });
});

describe('planSpawn on POSIX', () => {
  it.each(['linux', 'darwin'])('changes nothing on %s, whatever the arguments are', (platform) => {
    const env: ProgramEnv = { platform, path: '/bin', pathExt: '.CMD' };
    const argv = ['claude', 'say "hi"', '%PATH%', 'a^b', 'x\ny', 'back\\'];
    expect(planSpawn(argv, env, () => true)).toEqual({
      ok: true,
      file: 'claude',
      args: argv.slice(1),
      verbatim: false,
    });
  });
});

describe('quoteForCmd', () => {
  it('quotes plain words and the characters that are literal inside quotes', () => {
    expect(quoteForCmd('a b')).toBe('"a b"');
    expect(quoteForCmd('')).toBe('""');
    expect(quoteForCmd('(x)&|<>')).toBe('"(x)&|<>"');
  });
});
