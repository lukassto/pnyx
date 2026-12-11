// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ExtendCode } from '../messages/codes';

/** One thing the sanitizer removed. The caller turns it into an issue with a location. */
export interface SanitizeProblem {
  readonly code: Extract<
    ExtendCode,
    'E_TRUST_HTML_TAG' | 'E_TRUST_HTML_ATTR' | 'E_TRUST_HTML_STYLE' | 'E_TRUST_HTML_LIMIT'
  >;
  readonly params: Readonly<Record<string, string>>;
}

/** Sanitized markup with what was removed. */
export interface SanitizeResult {
  /** Markup that only holds allowlisted tags and attributes, with balanced tags. */
  readonly html: string;
  readonly problems: readonly SanitizeProblem[];
}
