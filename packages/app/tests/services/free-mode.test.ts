import { describe, expect, it } from 'vitest';
import { ok } from '@pnyx/core';
import type { LintPort } from '../../src/ports';
import { buildService } from '../../src/services/build';
import { lintService } from '../../src/services/lint';
import { createTrust, relaxForFreeMode } from '../../src/services/trust';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import type { Problem } from '../../src/errors';

const finding = (code: string): Problem => ({ code, severity: 'error', message: code, path: '' });

/** A lint that reports one overflow and one contrast error, as a real browser lint could. */
const lint: LintPort = {
  run: () =>
    Promise.resolve(
      ok({
        findings: [finding('E_LINT_OVERFLOW'), finding('E_LINT_LOW_CONTRAST')],
        errors: 2,
        warnings: 0,
      } as never),
    ),
};
const contrastOnly: LintPort = {
  run: () =>
    Promise.resolve(
      ok({ findings: [finding('E_LINT_OVERFLOW')], errors: 1, warnings: 0 } as never),
    ),
};
const input = { deck: 'deck.md', output: 'dist', singleFile: false, lint: true } as const;
const free = createTrust({ level: 'extended', source: 'PNYX_TRUST' });

describe('relaxForFreeMode', () => {
  it('turns fit and density errors into warnings and keeps the rest', () => {
    const out = relaxForFreeMode(
      [finding('E_LINT_OVERFLOW'), finding('E_LINT_LOW_CONTRAST')],
      true,
    );
    expect(out.map((p) => p.severity)).toEqual(['warning', 'error']);
  });
  it('changes nothing outside free mode', () => {
    expect(relaxForFreeMode([finding('E_LINT_OVERFLOW')], false)[0]?.severity).toBe('error');
  });
});

describe('the lint gate in free mode', () => {
  it('still stops a build on a contrast error', async () => {
    const { deps } = makeDeps({ 'deck.md': VALID_DECK }, { lint, trust: free });
    const r = await buildService(deps, input);
    expect(!r.ok && r.error.map((p) => p.code)).toEqual([
      'E_LINT_LOW_CONTRAST',
      'E_CLI_LINT_FAILED',
    ]);
  });
  it('lets a build pass with an overflow, which is a warning then', async () => {
    const { deps } = makeDeps({ 'deck.md': VALID_DECK }, { lint: contrastOnly, trust: free });
    const r = await buildService(deps, input);
    expect(r.ok && r.value.warnings.map((p) => [p.code, p.severity])).toContainEqual([
      'E_LINT_OVERFLOW',
      'warning',
    ]);
    const strict = makeDeps({ 'deck.md': VALID_DECK }, { lint: contrastOnly });
    expect((await buildService(strict.deps, input)).ok).toBe(false);
  });
  it('reports the same in the lint command', async () => {
    const { deps } = makeDeps({ 'deck.md': VALID_DECK }, { lint: contrastOnly, trust: free });
    const r = await lintService(deps, { deck: 'deck.md', output: 'dist' });
    expect(r.ok && r.value.problems.map((p) => p.code)).toContain('E_TRUST_FREE_MODE');
  });
});
