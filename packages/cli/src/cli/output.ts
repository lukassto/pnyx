// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Output } from '../commands/types';
import type { Problem } from '@pnyx/app';
import { ui } from '../messages/ui';
import { fill } from '@pnyx/app';

function where(p: Problem): string {
  const parts: string[] = [];
  if (p.file !== undefined) parts.push(p.file);
  if (p.slide !== undefined) parts.push(fill(ui('problemSlide'), { n: p.slide }));
  if (p.path !== '') parts.push(p.path);
  if (p.line !== undefined) parts.push(fill(ui('problemLine'), { n: p.line }));
  return parts.length === 0 ? '' : ` (${parts.join(', ')})`;
}

export function formatProblem(p: Problem, color: boolean): string {
  const paint = (code: number, text: string) => (color ? `\u001b[${code}m${text}\u001b[0m` : text);
  const head = `${paint(p.severity === 'error' ? 31 : 33, p.severity)} ${p.code}${where(p)}: ${p.message}`;
  return p.fix === undefined ? head : `${head}\n  ${ui('fixLabel')}: ${p.fix}`;
}

const dump = (value: unknown, pretty: boolean): string =>
  `${JSON.stringify(value, null, pretty ? 2 : undefined)}\n`;

/** The stable JSON contract: always `ok`, `command`, `warnings`, then `data` or `errors`. Compact unless `pretty`. */
export function jsonSuccess(command: string, out: Output, pretty = false): string {
  return dump({ ok: true, command, data: out.data, warnings: out.warnings ?? [] }, pretty);
}

export function jsonFailure(command: string, errors: readonly Problem[], pretty = false): string {
  const split = (s: Problem['severity']) => errors.filter((p) => p.severity === s);
  return dump({ ok: false, command, errors: split('error'), warnings: split('warning') }, pretty);
}
