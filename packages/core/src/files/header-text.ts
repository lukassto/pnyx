// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { parseBody } from './body';

/** True when the text declares a `pnyx` key at the top level. */
export function hasPnyxHeader(text: string): boolean {
  const body = parseBody(text);
  return (
    body.ok &&
    typeof body.value === 'object' &&
    body.value !== null &&
    !Array.isArray(body.value) &&
    'pnyx' in body.value
  );
}

/**
 * Puts the header on top of a header-less design file and changes nothing else, so comments and
 * layout of a hand-written file stay. A leading `---` document marker stays first.
 */
export function addPnyxHeader(kind: string, text: string, version = 1): string {
  const flow = /^\s*\{/.test(text) ? parseBody(text) : undefined;
  if (flow?.ok === true && typeof flow.value === 'object' && flow.value !== null)
    return `${JSON.stringify({ pnyx: kind, v: version, ...flow.value }, null, 2)}\n`;
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const header = `pnyx: ${kind}${eol}v: ${version}${eol}`;
  const marker = /^---[ \t]*\r?\n/.exec(text);
  return marker === null
    ? `${header}${text}`
    : `${marker[0]}${header}${text.slice(marker[0].length)}`;
}
