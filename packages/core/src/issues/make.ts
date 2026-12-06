// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IssueCode } from '../messages/codes';
import { fixFor, messageFor } from '../messages/format';
import type { MessageParams } from '../messages/format';
import type { Issue, Located, Severity } from './types';

/** Builds an issue from the catalog. Optional location fields are only set when given. */
function makeIssue(
  severity: Severity,
  code: IssueCode,
  params: MessageParams,
  where: Partial<Located> = {},
): Issue {
  const issue: Issue = {
    severity,
    code,
    message: messageFor(code, params),
    path: where.path ?? '',
  };
  const fix = fixFor(code, params);
  if (fix !== undefined && fix !== '') issue.fix = fix;
  if (where.slide !== undefined) issue.slide = where.slide;
  if (where.line !== undefined) issue.line = where.line;
  return issue;
}

/** An issue with severity `error`, text and fix taken from the catalog. */
export const errorIssue = (
  code: IssueCode,
  params: MessageParams,
  where?: Partial<Located>,
): Issue => makeIssue('error', code, params, where);

/** An issue with severity `warning`, text and fix taken from the catalog. */
export const warningIssue = (
  code: IssueCode,
  params: MessageParams,
  where?: Partial<Located>,
): Issue => makeIssue('warning', code, params, where);

/** True when at least one issue is an error. */
export const hasErrors = (issues: readonly Issue[]): boolean =>
  issues.some((i) => i.severity === 'error');
