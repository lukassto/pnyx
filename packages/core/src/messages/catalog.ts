// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DESIGN_MESSAGES } from './catalog-design';
import { FILE_MESSAGES } from './catalog-file';
import { LINT_MESSAGES } from './catalog-lint';
import { EXTEND_MESSAGES } from './catalog-extend';
import { MEDIA_MESSAGES } from './catalog-media';
import { OPEN_MESSAGES } from './catalog-open';
import { OTHER_MESSAGES } from './catalog-other';
import { PARSE_MESSAGES } from './catalog-parse';
import { SCHEMA_MESSAGES } from './catalog-schema';
import { VISUAL_MESSAGES } from './catalog-visual';
import type { MessageKey } from './codes';

/** One catalog entry: the message and an optional fix. */
export interface MessageEntry {
  /** Text with `{name}` placeholders. */
  message: string;
  /** Suggested fix, same placeholders. Omitted when no generic advice helps. */
  fix?: string;
}

/** English message catalog. Every user-visible validation text lives in these files and nowhere else. */
export const CATALOG: Record<MessageKey, MessageEntry> = {
  ...PARSE_MESSAGES,
  ...SCHEMA_MESSAGES,
  ...OTHER_MESSAGES,
  ...EXTEND_MESSAGES,
  ...VISUAL_MESSAGES,
  ...LINT_MESSAGES,
  ...MEDIA_MESSAGES,
  ...FILE_MESSAGES,
  ...DESIGN_MESSAGES,
  ...OPEN_MESSAGES,
};
