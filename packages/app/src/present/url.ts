// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';

const HOSTS: readonly string[] = APP_DEFAULTS.server.allowedHostNames;
// The deck page, as the server prints it: a file name, and the token in the fragment.
const PATH = /^\/[\w.-]*$/;
const HASH = /^#token=[\w-]+$/;

/**
 * Whether the URL is a page of the local dev server, exactly as the server prints it. A browser
 * is started only with such a URL: no other host, no login part, no query, nothing that the
 * parser would rewrite.
 */
export function isLocalDeckUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  return (
    parsed.href === url &&
    parsed.protocol === 'http:' &&
    HOSTS.includes(parsed.hostname) &&
    parsed.port !== '' &&
    PATH.test(parsed.pathname) &&
    (parsed.hash === '' || HASH.test(parsed.hash))
  );
}
