import { describe, expect, it } from 'vitest';
import { planSpawn, resolveProgram } from '../../src/adapters/program';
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
    expect(plan).toEqual({ ok: true, file: 'C:\\npm\\claude.EXE', args: ['mcp', 'add', 'a b'] });
    expect(planSpawn(['x'], win(), files('C:\\Windows\\x.COM'))).toMatchObject({
      ok: true,
      file: 'C:\\Windows\\x.COM',
    });
  });
  it('never starts a .cmd or .bat shim and names the command to run by hand', () => {
    const exists = files('C:\\npm\\claude.CMD');
    const plan = planSpawn(['claude', 'mcp', 'add', 'say "hi"', '%PATH%'], win(), exists);
    expect(plan).toEqual({
      ok: false,
      shim: true,
      reason:
        'claude is a Windows batch shim (.cmd) and pnyx does not start it. Run this in your own terminal: claude mcp add "say ""hi""" %PATH%',
    });
    const bat = planSpawn(['tool'], win({ pathExt: '.BAT' }), files('C:\\npm\\tool.BAT'));
    expect(bat).toMatchObject({ ok: false, shim: true });
  });
  it('recognises a shim by its name even when the file is not there to look at', () => {
    expect(planSpawn(['C:\\x\\code.cmd', '-w'], win(), files())).toMatchObject({
      ok: false,
      shim: true,
    });
  });
  it('prefers an .exe that comes first in PATHEXT over a shim of the same name', () => {
    const exists = files('C:\\npm\\a.CMD', 'C:\\npm\\a.EXE');
    expect(planSpawn(['a'], win({ pathExt: '.EXE;.CMD' }), exists)).toMatchObject({ ok: true });
    expect(planSpawn(['a'], win({ pathExt: '.CMD;.EXE' }), exists)).toMatchObject({ ok: false });
  });
  it('passes an unknown program through, so the system reports it', () => {
    expect(planSpawn(['nope', '1'], win(), files())).toEqual({
      ok: true,
      file: 'nope',
      args: ['1'],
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
    });
  });
});
