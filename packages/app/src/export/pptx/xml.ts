// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

export const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

export const NS = {
  a: 'http://schemas.openxmlformats.org/drawingml/2006/main',
  r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
  p: 'http://schemas.openxmlformats.org/presentationml/2006/main',
  rel: 'http://schemas.openxmlformats.org/package/2006/relationships',
  ct: 'http://schemas.openxmlformats.org/package/2006/content-types',
} as const;

/** The namespace attributes of the root of a presentation part. */
export const ROOT_NS = `xmlns:a="${NS.a}" xmlns:r="${NS.r}" xmlns:p="${NS.p}"`;

/** Characters that XML 1.0 does not allow at all are dropped, the rest is escaped. */
export function esc(text: string): string {
  return (
    text
      // eslint-disable-next-line no-control-regex -- XML forbids these control characters
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&apos;')
  );
}

export interface Relationship {
  readonly id: string;
  readonly type: string;
  readonly target: string;
}

const REL_TYPE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
export const relType = (name: string): string => `${REL_TYPE}${name}`;

export function relationships(items: readonly Relationship[]): string {
  const body = items
    .map((r) => `<Relationship Id="${r.id}" Type="${r.type}" Target="${esc(r.target)}"/>`)
    .join('');
  return `${XML_HEAD}<Relationships xmlns="${NS.rel}">${body}</Relationships>`;
}
