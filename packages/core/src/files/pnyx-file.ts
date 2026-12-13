// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import type { ZodError } from 'zod';
import { fail, ok } from '../result';
import type { Result } from '../result';
import { parseBody, stringifyYaml } from './body';
import { FILE_KINDS, KINDS, isKind } from './kinds';
import type { FileKind } from './kinds';

export { FILE_KINDS, KINDS } from './kinds';
export type { FileKind } from './kinds';

type Payload = Record<string, unknown>;

/** What a payload error calls a file that has no name yet. */
const UNSAVED = '(unsaved)';

/** A `.pnyx` file after reading: its kind and a payload at the current version. */
export interface PnyxFile {
  readonly kind: FileKind;
  /** The payload at the current version, without the header. */
  readonly payload: Payload;
  /** The version the file declared. */
  readonly from: number;
  /** True when steps upgraded an older file in memory. */
  readonly migrated: boolean;
}

const bad = (
  code: Parameters<typeof errorIssue>[0],
  params: Record<string, string | number>,
  path = '',
) => fail([errorIssue(code, params, { path })]);

interface Header {
  readonly kind: string;
  readonly version: number;
  readonly rest: Payload;
}

/** Splits `{ pnyx, v, ...payload }`, or undefined when the header is missing or malformed. */
function readHeader(raw: unknown): Header | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const { pnyx, v, ...rest } = raw as Payload;
  if (typeof pnyx !== 'string' || typeof v !== 'number' || !Number.isInteger(v) || v < 0)
    return undefined;
  return { kind: pnyx, version: v, rest };
}

/** The first schema failure as an `E_FILE_PAYLOAD_INVALID` error. */
function payloadInvalid(kind: string, error: ZodError, withPath: boolean, file: string) {
  const first = error.issues[0];
  const field = first?.path.join('.') ?? '';
  return bad(
    'E_FILE_PAYLOAD_INVALID',
    { kind, file, field, detail: first?.message ?? '' },
    withPath ? field : '',
  );
}

/** The error for a kind other than expected, or a version from the future. */
function refuseKind(kind: FileKind, version: number, expected: FileKind | undefined) {
  if (expected !== undefined && kind !== expected)
    return bad('E_FILE_KIND_MISMATCH', { found: kind, expected }, 'pnyx');
  const supported = KINDS[kind].current;
  if (version > supported)
    return bad('E_FILE_VERSION_UNSUPPORTED', { kind, found: version, supported }, 'v');
  return undefined;
}

/**
 * Reads the text of a `.pnyx` file. Older versions are upgraded in memory, newer ones refused.
 * With `expected`, a missing header and a header of another kind get a specific error. `file` is the
 * name the payload error shows, so a failure points at the file and not only at a field.
 */
export function parsePnyxFile(
  text: string,
  expected?: FileKind,
  file = UNSAVED,
): Result<PnyxFile, Issue[]> {
  const body = parseBody(text);
  if (!body.ok)
    return bad(body.json ? 'E_FILE_NOT_JSON' : 'E_FILE_NOT_YAML', { detail: body.detail });
  const header = readHeader(body.value);
  if (header === undefined)
    return expected === undefined
      ? bad('E_FILE_HEADER_MISSING', {})
      : bad('E_FILE_HEADER_EXPECTED', { kind: expected });
  const { kind, version: v } = header;
  if (!isKind(kind))
    return bad('E_FILE_KIND_UNKNOWN', { kind, known: FILE_KINDS.join(', ') }, 'pnyx');
  const refused = refuseKind(kind, v, expected);
  if (refused !== undefined) return refused;
  const def = KINDS[kind];
  let payload: Payload = header.rest;
  for (let step = v; step < def.current; step += 1) payload = def.steps[step]?.(payload) ?? payload;
  const checked = def.schema.safeParse(payload);
  if (!checked.success) return payloadInvalid(kind, checked.error, true, file);
  return ok({ kind, payload: checked.data as Payload, from: v, migrated: v < def.current });
}

/** The canonical text of a file: header first, payload keys in the order of the kind, LF, final newline. */
export function serializePnyxFile(kind: FileKind, payload: Payload): Result<string, Issue[]> {
  const def = KINDS[kind];
  const checked = def.schema.safeParse(payload);
  if (!checked.success) return payloadInvalid(kind, checked.error, false, UNSAVED);
  const data = checked.data as Payload;
  const known = def.order.filter((k) => k in data);
  const rest = Object.keys(data)
    .filter((k) => !def.order.includes(k))
    .sort();
  const body = Object.fromEntries([...known, ...rest].map((k) => [k, data[k]]));
  const whole = { pnyx: kind, v: def.current, ...body };
  return ok(def.writes === 'yaml' ? stringifyYaml(whole) : `${JSON.stringify(whole, null, 2)}\n`);
}
