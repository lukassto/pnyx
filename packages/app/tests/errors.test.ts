import { describe, expect, it } from 'vitest';
import {
  dedupeProblems,
  failWith,
  hasProblemErrors,
  isMissingTool,
  makeProblem,
  problem,
} from '../src/errors';

describe('problems', () => {
  it('fills the message and the fix from the catalog entry', () => {
    const p = problem('E_FS_NOT_FOUND', { path: 'a.md' }, 'warning', 'deck');
    expect(p).toMatchObject({ severity: 'warning', code: 'E_FS_NOT_FOUND', path: 'deck' });
    expect(p.message).toContain('"a.md"');
    expect(p.fix).toContain('Check the path');
  });

  it('builds a problem for any catalog, leaving out a missing fix', () => {
    const p = makeProblem('E_X', { message: 'Plain {a}' }, { a: 1 });
    expect(p).toEqual({ severity: 'error', code: 'E_X', message: 'Plain 1', path: '' });
  });

  it('wraps one error into a failed result', () => {
    const r = failWith('E_CLI_DEP_PLAYWRIGHT');
    expect(!r.ok && r.error).toHaveLength(1);
  });

  it('tells errors from warnings and missing tools from failures', () => {
    expect(hasProblemErrors([problem('E_FS_IO', {}, 'warning')])).toBe(false);
    expect(hasProblemErrors([problem('E_FS_IO')])).toBe(true);
    expect(isMissingTool(problem('E_CLI_DEP_LINT'))).toBe(true);
    expect(isMissingTool(problem('E_FS_IO'))).toBe(false);
  });
});

describe('dedupeProblems', () => {
  const made = (file?: string) => ({
    ...problem('E_FS_NOT_FOUND', { path: 'a' }, 'warning', 'html'),
    slide: 1,
    ...(file === undefined ? {} : { file }),
  });

  it('keeps the first of two reports of the same problem, with its file', () => {
    const out = dedupeProblems([made('deck.md'), made(), problem('E_FS_NOT_FOUND', { path: 'b' })]);
    expect(out).toHaveLength(2);
    expect(out[0]?.file).toBe('deck.md');
  });
});
