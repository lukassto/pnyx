// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IssueCode } from '../messages/codes';

/** Errors stop a build, warnings do not. */
export type Severity = 'error' | 'warning';

/** One finding. `slide` is 1-based, `line` is 1-based in the source file when there is one. */
export interface Issue {
  severity: Severity;
  code: IssueCode;
  message: string;
  fix?: string;
  slide?: number;
  path: string;
  line?: number;
}

/** Where an issue happened. All parts are optional. */
export type Located = Pick<Issue, 'slide' | 'path' | 'line'>;
