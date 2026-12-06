// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** What decides the content security policy of a page. */
export interface CspInput {
  /** Hash sources (`'sha256-...'`) of the scripts on the page. */
  readonly scriptHashes: readonly string[];
  /** Whether scripts and fonts may come from files next to the page. */
  readonly external: boolean;
  /** Allow the dev server connection for live reload. */
  readonly liveReload: boolean;
  /** Allow background videos from the page itself or from data URIs. */
  readonly media?: boolean;
}

/**
 * The Content-Security-Policy for a page. Nothing may load from a network. Scripts run only when
 * their hash is listed. Styles allow inline attributes and elements because the stage size and a
 * few layout values are set through `style`, which cannot load anything: images and fonts only
 * come from the page itself or from data URIs. `frame-ancestors` is not allowed in a meta tag, so
 * it is left out and `base-uri` and `form-action` are closed instead.
 */
export function buildCsp({ scriptHashes, external, liveReload, media = false }: CspInput): string {
  const self = external ? " 'self'" : '';
  const rules = [
    "default-src 'none'",
    ['script-src', ...scriptHashes, ...(external ? ["'self'"] : [])].join(' '),
    `style-src 'unsafe-inline'${self}`,
    `img-src data:${self}`,
    `font-src data:${self}`,
    ...(media ? [`media-src data:${self}`] : []),
    `connect-src ${liveReload ? "'self'" : "'none'"}`,
    "base-uri 'none'",
    "form-action 'none'",
  ];
  return rules.join('; ');
}
