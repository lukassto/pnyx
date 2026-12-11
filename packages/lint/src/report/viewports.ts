// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { LintFinding, LintReport } from '../types';

/** One lint run at one window size, labelled like `1920x1080`. */
export interface ViewportReport {
  readonly viewport: string;
  readonly report: LintReport;
}

const keyOf = (f: LintFinding): string =>
  [f.rule, f.slide ?? '', f.selector, f.code].join('\u0000');

/**
 * Joins the runs of a `fill` deck at several window sizes into one report. A finding that comes up
 * at more than one size is listed once, with every size in `viewports`. When it does not come up
 * at every size, its path names the sizes, so the reader sees where to look.
 */
export function mergeViewports(runs: readonly ViewportReport[]): LintReport {
  const all = runs.map((run) => run.viewport);
  const seen = new Map<string, { finding: LintFinding; viewports: string[] }>();
  for (const run of runs) {
    for (const finding of run.report.findings) {
      const key = keyOf(finding);
      const hit = seen.get(key);
      if (hit === undefined) seen.set(key, { finding, viewports: [run.viewport] });
      else hit.viewports.push(run.viewport);
    }
  }
  const findings = [...seen.values()]
    .map(({ finding, viewports }) => ({
      ...finding,
      viewports,
      ...(viewports.length === all.length
        ? {}
        : { path: `${finding.path} (${viewports.join(', ')})` }),
    }))
    .sort((a, b) => (a.slide ?? 0) - (b.slide ?? 0));
  return {
    findings,
    errors: findings.filter((f) => f.severity === 'error').length,
    warnings: findings.filter((f) => f.severity === 'warning').length,
    slides: runs[0]?.report.slides ?? 0,
  };
}
