// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { de } from './de';
import { type UiKey, en } from './en';
import { ru } from './ru';

export type { UiKey };

const CATALOGS: Readonly<Record<string, Readonly<Record<UiKey, string>>>> = { en, de, ru };

/** All runtime strings for a language code, falling back to English. `de-AT` resolves to `de`. */
export function uiMessages(lang: string): Record<UiKey, string> {
  const base = lang.toLowerCase().split(/[-_]/)[0] ?? 'en';
  return { ...(CATALOGS[base] ?? en) };
}

/** Fill `{name}` placeholders. Unknown placeholders stay as written. */
export function fill(
  template: string,
  values: Readonly<Record<string, string | number>> = {},
): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}
