import { describe, expect, it } from 'vitest';
import { mergeViewports } from '../../src/report/viewports';
import type { LintFinding, LintReport } from '../../src/types';

const finding = (rule: string, slide: number, severity: 'error' | 'warning'): LintFinding =>
  ({
    code: `E_LINT_${rule.toUpperCase()}`,
    severity,
    message: rule,
    path: `#s-${slide} p`,
    slide,
    rule,
    selector: `#s-${slide} p`,
  }) as LintFinding;

const report = (findings: LintFinding[]): LintReport => ({
  findings,
  errors: findings.filter((f) => f.severity === 'error').length,
  warnings: findings.filter((f) => f.severity === 'warning').length,
  slides: 3,
});

describe('mergeViewports', () => {
  const overflow = finding('overflow', 2, 'error');
  const grid = finding('grid', 1, 'warning');
  const merged = mergeViewports([
    { viewport: '1920x1080', report: report([overflow]) },
    { viewport: '1440x900', report: report([grid, overflow]) },
    { viewport: '2560x1080', report: report([overflow]) },
  ]);

  it('lists a finding once with every window it came up at', () => {
    expect(merged.findings).toHaveLength(2);
    const [first, second] = merged.findings;
    expect(first?.rule).toBe('grid');
    expect(first?.viewports).toEqual(['1440x900']);
    expect(second?.viewports).toEqual(['1920x1080', '1440x900', '2560x1080']);
  });

  it('names the windows in the path only when the finding is not at every window', () => {
    expect(merged.findings[0]?.path).toBe('#s-1 p (1440x900)');
    expect(merged.findings[1]?.path).toBe('#s-2 p');
  });

  it('counts errors and warnings once', () => {
    expect(merged).toMatchObject({ errors: 1, warnings: 1, slides: 3 });
  });

  it('gives an empty report for no runs', () => {
    expect(mergeViewports([])).toEqual({ findings: [], errors: 0, warnings: 0, slides: 0 });
  });
});
