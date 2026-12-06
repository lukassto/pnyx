import { describe, expect, it } from 'vitest';
import { formatProblem, jsonFailure } from '../../src/cli/output';

describe('problem output', () => {
  it('formats location parts and colour', () => {
    const p = {
      severity: 'warning' as const,
      code: 'E_X',
      message: 'm',
      path: 'a.b',
      slide: 3,
      line: 7,
      file: 'deck.md',
      fix: 'do it',
    };
    expect(formatProblem(p, false)).toBe(
      'warning E_X (deck.md, slide 3, a.b, line 7): m\n  fix: do it',
    );
    expect(formatProblem({ ...p, severity: 'error' }, true)).toContain('\u001b[31m');
    expect(formatProblem({ severity: 'error', code: 'E_Y', message: 'n', path: '' }, false)).toBe(
      'error E_Y: n',
    );
  });
  it('splits errors and warnings in the JSON failure', () => {
    const doc = JSON.parse(
      jsonFailure('x', [
        { severity: 'error', code: 'E_A', message: '', path: '' },
        { severity: 'warning', code: 'E_B', message: '', path: '' },
      ]),
    ) as { errors: unknown[]; warnings: unknown[] };
    expect([doc.errors.length, doc.warnings.length]).toEqual([1, 1]);
  });
});
