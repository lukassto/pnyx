// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/**
 * The `.pnyx` container: `{ "pnyx": "<kind>", "v": 1, ...payload }`, UTF-8, LF, final newline,
 * the container keys first. The runtime writes and checks it itself, it never imports core.
 */
export const PNYX_VERSION = 1;

export type Opened =
  | { ok: true; payload: Record<string, unknown> }
  | { ok: false; issue: 'json' | 'kind' | 'newer' | 'version' };

export const writePnyx = (kind: string, payload: Record<string, unknown>): string =>
  `${JSON.stringify({ pnyx: kind, v: PNYX_VERSION, ...payload }, null, 2)}\n`;

/** Open text as a container of one kind. Newer versions are refused so nothing is half read. */
export function readPnyx(text: string, kind: string): Opened {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, issue: 'json' };
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    return { ok: false, issue: 'json' };
  const { pnyx, v, ...payload } = raw as Record<string, unknown>;
  if (pnyx !== kind) return { ok: false, issue: 'kind' };
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1)
    return { ok: false, issue: 'version' };
  return v > PNYX_VERSION ? { ok: false, issue: 'newer' } : { ok: true, payload };
}
