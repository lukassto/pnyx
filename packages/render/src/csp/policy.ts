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
  /** Origins the page may show in a frame, after the owner accepted them. Absent: no frames. */
  readonly frameSrc?: readonly string[];
}

/**
 * The Content-Security-Policy for a page. Nothing may load from a network. Scripts run only when
 * their hash is listed. Styles allow inline attributes and elements because the stage size and a
 * few layout values are set through `style`, which cannot load anything: images and fonts only
 * come from the page itself or from data URIs. A frame is allowed only for the origins in
 * `frameSrc`, which the owner accepted, and without them frames fall back to `default-src`. `frame-ancestors` is not allowed in a meta tag, so
 * it is left out and `base-uri` and `form-action` are closed instead.
 */
export function buildCsp({
  scriptHashes,
  external,
  liveReload,
  media = false,
  frameSrc = [],
}: CspInput): string {
  const self = external ? " 'self'" : '';
  const rules = [
    "default-src 'none'",
    ['script-src', ...scriptHashes, ...(external ? ["'self'"] : [])].join(' '),
    `style-src 'unsafe-inline'${self}`,
    `img-src data:${self}`,
    `font-src data:${self}`,
    ...(media ? [`media-src data:${self}`] : []),
    ...(frameSrc.length > 0 ? [`frame-src ${frameSrc.join(' ')}`] : []),
    `connect-src ${liveReload ? "'self'" : "'none'"}`,
    "base-uri 'none'",
    "form-action 'none'",
  ];
  return rules.join('; ');
}

/**
 * The origins that a built page may frame, read from its policy. `pnyx serve` uses it to compare
 * a built deck with what the owner accepts now, because the policy was fixed at build time.
 */
export function frameSourcesOf(page: string): string[] {
  const meta = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(page);
  const policy = (meta?.[1] ?? '').replace(/&#39;/g, "'");
  const rule = policy.split(';').find((part) => part.trim().startsWith('frame-src '));
  return rule === undefined ? [] : rule.trim().split(/\s+/).slice(1);
}
