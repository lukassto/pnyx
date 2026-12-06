// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { hasHiddenChars } from './chars';

const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
// No userinfo (phishing), no whitespace, quotes or angle brackets anywhere.
const HTTPS =
  /^https:\/\/[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?(?::\d{1,5})?(?:[/?#][^\s<>"'\\]*)?$/;
const MAILTO = /^mailto:[^\s<>"'\\?#]+(?:\?[^\s<>"'\\]*)?$/;
const RELATIVE = /^[^\s<>"'\\]+$/;
const LOCAL_REF = /^[A-Za-z0-9_][A-Za-z0-9._ -]*(?:\/[A-Za-z0-9_][A-Za-z0-9._ -]*)*$/;

/** Links may point to https, mailto or a relative path. Everything else, javascript: and data: included, is refused. */
export function isSafeUrl(url: string): boolean {
  if (url === '' || hasHiddenChars(url) || url.includes('\t')) return false;
  if (SCHEME.test(url)) return HTTPS.test(url) || MAILTO.test(url);
  if (url.startsWith('//')) return false;
  return RELATIVE.test(url);
}

/**
 * A file inside the deck folder: relative, forward slashes, no `..`, no scheme, no query or fragment.
 * The check is textual; the CLI still resolves and confines the real path before reading.
 */
export function isLocalRef(path: string): boolean {
  if (hasHiddenChars(path)) return false;
  if (!LOCAL_REF.test(path)) return false;
  return !path
    .split('/')
    .some((segment) => segment === '..' || segment === '.' || segment.startsWith('.'));
}
