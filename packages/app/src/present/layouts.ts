// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** The values of `--layout`: the arrangements of the speaker page that a deck may suggest too. */
export const PRESENT_LAYOUTS = [
  'notes-first',
  'mark',
  'balanced',
  'stage',
  'notes',
  'preview',
  'next',
  'notes-only',
] as const;

/** The speaker page address with `?layout=` put in front of the fragment, which carries the token. */
export function withLayout(url: string, layout: string | undefined): string {
  if (layout === undefined) return url;
  const at = url.indexOf('#');
  const base = at === -1 ? url : url.slice(0, at);
  const hash = at === -1 ? '' : url.slice(at);
  return `${base}${base.includes('?') ? '&' : '?'}layout=${encodeURIComponent(layout)}${hash}`;
}
