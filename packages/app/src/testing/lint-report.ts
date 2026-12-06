// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { LintFinding, LintReport } from '@pnyx/lint';

export const finding = (severity: 'error' | 'warning', code = 'E_LINT_OVERFLOW'): LintFinding => ({
  severity,
  code: code as LintFinding['code'],
  message: 'm',
  path: '',
  rule: 'overflow',
  selector: '.x',
});

export const report = (...findings: LintFinding[]): LintReport => ({
  findings,
  errors: findings.filter((f) => f.severity === 'error').length,
  warnings: findings.filter((f) => f.severity === 'warning').length,
  slides: 2,
});
