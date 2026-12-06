// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}])(${DEFAULTS.placeholders.map(escape).join('|')})(?![\\p{L}\\p{N}])`,
  'iu',
);

/** The placeholder phrase that a text still contains, or undefined. */
export function findPlaceholder(text: string): string | undefined {
  return PATTERN.exec(text)?.[1]?.toLowerCase();
}
