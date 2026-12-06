// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Problem } from '../errors';
import { appUi } from '../messages/ui';

/**
 * One compact line per finding: the slide id, the code, the message and the fix.
 * `slideIds` maps the slide number of a problem to the id the author sees in deck.md.
 */
export function findingLine(p: Problem, slideIds: readonly string[]): string {
  const slide = p.slide === undefined ? undefined : (slideIds[p.slide - 1] ?? String(p.slide));
  return appUi('devFinding', {
    level: p.severity === 'error' ? appUi('devLevelError') : '',
    where: slide === undefined ? '' : appUi('devWhere', { slide }),
    code: p.code,
    message: p.message,
    fix: p.fix === undefined || p.fix === '' ? '' : appUi('devFix', { fix: p.fix }),
  });
}

/** Findings without duplicates, in the order they were found. */
export function uniqueFindings(list: readonly Problem[]): Problem[] {
  const seen = new Set<string>();
  return list.filter((p) => {
    const key = `${p.code}|${p.slide ?? ''}|${p.path}|${p.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
