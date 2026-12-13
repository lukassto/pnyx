// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { generateJsonSchemas, ok } from '@pnyx/core';
import { configJsonSchema } from '../../config/schema';
import {
  applyBatchService,
  failWith,
  iconsAdd,
  layoutList,
  layoutShow,
  scaffoldService,
  STDOUT_PATH,
} from '@pnyx/app';
import { deckPath, say } from '../common';
import type { Handler } from '../types';

export const layoutListCmd: Handler = async (ctx) => {
  const layouts = await layoutList(ctx.deps, '.');
  return ok({
    data: { layouts },
    lines: layouts.map((l) => `${l.type}  (${l.source})  ${l.fields.join(', ')}`),
  });
};

export const layoutShowCmd: Handler = (ctx) => {
  const shown = layoutShow(ctx.req(0));
  if (!shown.ok) return Promise.resolve(shown);
  const v = shown.value;
  const fields = v.fields.map((f) => `  ${f.name}${f.required ? '' : '?'}: ${f.shape}`);
  return Promise.resolve(
    ok({ data: { ...v }, lines: [say('layoutFields', { type: v.type }), ...fields, '', v.block] }),
  );
};

const scaffold =
  (kind: 'layout' | 'component'): Handler =>
  async (ctx) => {
    const result = await scaffoldService(ctx.deps, {
      kind,
      name: ctx.req(0),
      dir: '.',
      force: ctx.flag('force'),
    });
    return result.ok
      ? ok({
          data: { files: result.value.files },
          lines: result.value.files.map((f) => `  ${f.path}`),
        })
      : result;
  };
export const layoutNewCmd = scaffold('layout');
export const componentNewCmd = scaffold('component');

export const iconsAddCmd: Handler = async (ctx) => {
  const file = ctx.rel(ctx.arg(0));
  if (!file.ok) return file;
  const result = await iconsAdd(ctx.deps, {
    file: file.value ?? '',
    name: ctx.str('name'),
    dir: '.',
    force: ctx.flag('force'),
  });
  return result.ok ? ok({ data: { ...result.value }, lines: [result.value.file] }) : result;
};

export const schemaCmd: Handler = (ctx) => {
  const name = ctx.req(0);
  const all: Record<string, unknown> = { config: configJsonSchema(), ...generateJsonSchemas() };
  const schema = all[name];
  if (schema === undefined)
    return Promise.resolve(
      failWith('E_CLI_USAGE_BAD_VALUE', {
        value: name,
        option: '<name>',
        expected: `Use one of ${Object.keys(all).join(', ')}.`,
      }),
    );
  return Promise.resolve(ok({ data: { name, schema }, lines: [JSON.stringify(schema, null, 2)] }));
};

export const applyCmd: Handler = async (ctx) => {
  const deck = deckPath(ctx, 1);
  const fromStdin = ctx.req(0) === STDOUT_PATH;
  const batch = fromStdin ? ok(STDOUT_PATH) : ctx.rel(ctx.req(0));
  if (!deck.ok) return deck;
  if (!batch.ok) return batch;
  const result = await applyBatchService(ctx.deps, {
    batch: batch.value ?? '',
    text: fromStdin ? await ctx.deps.system.readStdin() : undefined,
    deck: deck.value,
    dryRun: ctx.flag('dry-run'),
    confirmTrust: ctx.flag('confirm-trust'),
  });
  if (!result.ok) return result;
  const v = result.value;
  return ok({
    data: { file: v.file, applied: v.applied, diff: v.diff },
    warnings: v.warnings,
    lines: [
      ...v.diff.map((d) => `  ${d.message}`),
      say(v.applied ? 'applyDone' : 'applyDry', { file: v.file, count: v.diff.length }),
    ],
  });
};
