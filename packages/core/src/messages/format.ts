// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CATALOG } from './catalog';
import type { MessageKey } from './codes';

/** Values for the `{name}` placeholders of a message. */
export type MessageParams = Record<string, string | number>;

/** Replaces `{name}` placeholders. A placeholder without a value stays visible, so gaps show up in tests. */
export function interpolate(template: string, params: MessageParams): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    return value === undefined ? whole : String(value);
  });
}

/** The message text of a key with its placeholders filled. */
export function messageFor(key: MessageKey, params: MessageParams = {}): string {
  return interpolate(CATALOG[key].message, params);
}

/** The suggested fix of a key with its placeholders filled, if the key has one. */
export function fixFor(key: MessageKey, params: MessageParams = {}): string | undefined {
  const fix = CATALOG[key].fix;
  return fix === undefined ? undefined : interpolate(fix, params);
}
