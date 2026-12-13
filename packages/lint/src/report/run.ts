// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue, warningIssue } from '@pnyx/core';
import { RULES } from '../rules/index';
import type { Finding, LintFinding, LintReport, Measurements, Rule } from '../types';

/** The values a rule's message template can use. */
function messageParams(found: Finding): Record<string, string | number> {
  return {
    slide: found.slide ?? '',
    selector: found.selector,
    measured: found.measured ?? '',
    limit: found.limit ?? '',
    file: found.file ?? '',
    // Rules about text name the field by selector and the offending phrase by `measured`.
    field: found.selector,
    phrase: found.measured ?? '',
  };
}

function toFinding(rule: Rule, found: Finding, slideIds: readonly string[]): LintFinding {
  const params = messageParams(found);
  const where = {
    path: found.selector,
    ...(found.slide === undefined ? {} : { slide: found.slide }),
  };
  const severity = found.severity ?? rule.severity;
  const made = (severity === 'error' ? errorIssue : warningIssue)(rule.code, params, where);
  const variantFix = found.variant === undefined ? undefined : rule.variants?.[found.variant];
  const issue = variantFix === undefined ? made : { ...made, fix: variantFix };
  const slideId = found.slide === undefined ? undefined : slideIds[found.slide - 1];
  return {
    ...issue,
    rule: rule.id,
    selector: found.selector,
    ...(slideId === undefined ? {} : { slideId }),
    ...(found.measured === undefined ? {} : { measured: found.measured }),
    ...(found.limit === undefined ? {} : { limit: found.limit }),
  };
}

/** Runs the rules on measurements. Pure and deterministic: the order is slide, then rule order. */
export function runRules(
  m: Measurements,
  rules: readonly Rule[] = RULES,
  skip: readonly string[] = [],
): LintReport {
  const ids = m.slides.map((s) => s.id);
  const findings = rules
    .filter((rule) => !skip.includes(rule.id))
    .flatMap((rule, order) =>
      rule.check(m).map((found) => ({ order, item: toFinding(rule, found, ids) })),
    )
    .sort((a, b) => (a.item.slide ?? 0) - (b.item.slide ?? 0) || a.order - b.order)
    .map(({ item }) => item);
  return {
    findings,
    errors: findings.filter((f) => f.severity === 'error').length,
    warnings: findings.filter((f) => f.severity === 'warning').length,
    slides: m.slides.length,
  };
}
