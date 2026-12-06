// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { APP_DEFAULTS, diffLines, diffService, isEmptyDiff, join, splitGitSpec } from '@pnyx/app';
import type { Res } from '@pnyx/app';
import { outputDir, pathFlag, say } from '../common';
import type { CommandContext, Handler } from '../types';

/** A side is a path, or `ref:path` with the path made relative to the project. */
function side(ctx: CommandContext, spec: string): Res<string> {
  const git = splitGitSpec(spec);
  if (git === undefined) {
    const rel = ctx.rel(spec);
    return rel.ok ? ok(rel.value ?? spec) : rel;
  }
  const rel = ctx.rel(git.path);
  return rel.ok ? ok(`${git.ref}:${rel.value ?? git.path}`) : rel;
}

export const diff: Handler = async (ctx) => {
  const a = side(ctx, ctx.req(0));
  const b = side(ctx, ctx.req(1));
  const output = outputDir(ctx, ctx.settings.deck);
  const file = pathFlag(ctx, 'output', join(output, APP_DEFAULTS.files.diffImage));
  if (!a.ok) return a;
  if (!b.ok) return b;
  if (!file.ok) return file;
  const result = await diffService(ctx.deps, {
    a: a.value,
    b: b.value,
    ...(ctx.flag('visual')
      ? { visual: { file: file.value, output, theme: ctx.str('theme') ?? ctx.settings.theme } }
      : {}),
  });
  if (!result.ok) return result;
  const v = result.value;
  const lines = isEmptyDiff(v) ? [say('diffNone')] : diffLines(v, ctx.color);
  if (v.visual !== null)
    lines.push(
      say('diffVisualDone', {
        file: v.visual,
        count: v.changed.length + v.added.length + v.removed.length,
      }),
    );
  return ok({ data: { ...v }, lines });
};
