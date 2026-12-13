// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { importUi } from '../../messages/theme-import';
import type { Ignored, ReportItem, Status } from './report';

const ORDER: readonly Status[] = ['taken', 'approximated', 'unmapped'];

/** The printed report: one block per status, then what was ignored for safety. */
export function reportLines(items: readonly ReportItem[], ignored: Ignored): string[] {
  const lines: string[] = [];
  for (const status of ORDER) {
    const group = items.filter((i) => i.status === status);
    if (group.length === 0) continue;
    lines.push('', `${importUi(status)} (${group.length})`);
    for (const item of group) lines.push(`  ${item.field}: ${item.note}`);
  }
  if (Object.values(ignored).some((n) => n > 0))
    lines.push('', importUi('ignored', { ...ignored }));
  return lines;
}
