// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { parsePnyxFile, serializePnyxFile } from '@pnyx/core';
import { z } from 'zod';
import type { EditReply, LayoutFilesPort, LayoutHandlers, LayoutScope } from '../ports';
import { LAYOUT_FILE } from './layout-files';

const KIND = 'presenter-layout';
/** A presenter layout is a few hundred bytes; anything far larger is not one. */
const MAX_FILE_BYTES = 32_768;
/** Files read per scope, so a folder full of files cannot stall the page. */
const MAX_FILES = 100;
const SCOPES: readonly LayoutScope[] = ['user', 'project'];

const Scope = z.enum(['user', 'project']);
const File = z.string().regex(LAYOUT_FILE);
const Change = z.discriminatedUnion('op', [
  z.strictObject({
    op: z.literal('write'),
    scope: Scope,
    file: File,
    layout: z.record(z.string(), z.unknown()),
    replace: z.boolean().optional(),
  }),
  z.strictObject({ op: z.literal('rename'), scope: Scope, file: File, to: File }),
  z.strictObject({ op: z.literal('move'), scope: Scope, file: File, to: Scope }),
  z.strictObject({ op: z.literal('delete'), scope: Scope, file: File }),
]);
type ChangeBody = z.infer<typeof Change>;

const fail = (status: number, error: string, extra: Record<string, unknown> = {}): EditReply => ({
  status,
  body: { error, ...extra },
});
const done = (scope: LayoutScope, file: string): EditReply => ({
  status: 200,
  body: { scope, file },
});
const bytes = (text: string): number => new TextEncoder().encode(text).length;

interface Listed {
  readonly items: { scope: LayoutScope; file: string; layout: Record<string, unknown> }[];
  readonly invalid: { scope: LayoutScope; file: string; code: string }[];
}

/** Reads one file into the list, or notes why it was left out. */
async function readOne(
  files: LayoutFilesPort,
  scope: LayoutScope,
  file: string,
  out: Listed,
): Promise<void> {
  const text = await files.read(scope, file);
  if (!text.ok) return void out.invalid.push({ scope, file, code: text.error[0]?.code ?? '' });
  if (bytes(text.value) > MAX_FILE_BYTES)
    return void out.invalid.push({ scope, file, code: 'E_FS_TOO_LARGE' });
  const parsed = parsePnyxFile(text.value, KIND, file);
  if (!parsed.ok) return void out.invalid.push({ scope, file, code: parsed.error[0]?.code ?? '' });
  out.items.push({ scope, file, layout: parsed.value.payload });
}

/** Copies a file to another name or scope, then removes the original. The copy keeps the text as written. */
async function relocate(
  files: LayoutFilesPort,
  from: { scope: LayoutScope; file: string },
  to: { scope: LayoutScope; file: string },
): Promise<EditReply> {
  if (!files.has(to.scope)) return fail(404, 'no-folder');
  if (await files.exists(to.scope, to.file)) return fail(409, 'exists');
  const text = await files.read(from.scope, from.file);
  if (!text.ok) return fail(404, 'not-found');
  const wrote = await files.write(to.scope, to.file, text.value);
  if (!wrote.ok) return fail(500, 'io');
  const removed = await files.remove(from.scope, from.file);
  return removed.ok ? done(to.scope, to.file) : fail(500, 'io');
}

async function write(
  files: LayoutFilesPort,
  c: Extract<ChangeBody, { op: 'write' }>,
): Promise<EditReply> {
  const text = serializePnyxFile(KIND, c.layout);
  if (!text.ok) return fail(422, 'invalid', { errors: text.error });
  if (bytes(text.value) > MAX_FILE_BYTES) return fail(413, 'too-large');
  if (c.replace !== true && (await files.exists(c.scope, c.file))) return fail(409, 'exists');
  const wrote = await files.write(c.scope, c.file, text.value);
  return wrote.ok ? done(c.scope, c.file) : fail(500, 'io');
}

async function apply(files: LayoutFilesPort, c: ChangeBody): Promise<EditReply> {
  if (!files.has(c.scope)) return fail(404, 'no-folder');
  if (c.op === 'write') return write(files, c);
  if (!(await files.exists(c.scope, c.file))) return fail(404, 'not-found');
  if (c.op === 'delete') {
    const removed = await files.remove(c.scope, c.file);
    return removed.ok ? done(c.scope, c.file) : fail(500, 'io');
  }
  if (c.op === 'rename')
    return c.to === c.file
      ? done(c.scope, c.file)
      : relocate(files, c, { scope: c.scope, file: c.to });
  return c.to === c.scope
    ? done(c.scope, c.file)
    : relocate(files, c, { scope: c.to, file: c.file });
}

/**
 * The presenter layout endpoint over the layout folders. Every file is read and written as a
 * `.pnyx` file of kind `presenter-layout`, so the schema of `@pnyx/core` checks each one. Only
 * the per-user folder and the folder of this project are reachable: other projects are not.
 */
export function createLayoutHandlers(files: LayoutFilesPort): LayoutHandlers {
  return {
    async list() {
      const out: Listed = { items: [], invalid: [] };
      for (const scope of SCOPES) {
        const names = await files.list(scope);
        if (!names.ok) return fail(500, 'io');
        const own = names.value.filter((n) => LAYOUT_FILE.test(n)).slice(0, MAX_FILES);
        for (const file of own) await readOne(files, scope, file, out);
      }
      const dirs = {
        user: files.has('user') ? files.where('user') : null,
        project: files.where('project'),
      };
      return { status: 200, body: { dirs, ...out } };
    },
    async change(body) {
      const c = Change.safeParse(body);
      if (!c.success) return fail(400, 'body', { detail: c.error.issues[0]?.message ?? '' });
      return apply(files, c.data);
    },
  };
}
