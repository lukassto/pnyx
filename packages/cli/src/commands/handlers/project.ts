// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok } from '@pnyx/core';
import { buildService, validateService } from '@pnyx/app';
import { deckPath, outputDir, pathFlag, richOf, say, stageFlags } from '../common';
import type { Handler } from '../types';

export const validate: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  if (!deck.ok) return deck;
  const result = await validateService(ctx.deps, { deck: deck.value, strict: ctx.flag('strict') });
  if (!result.ok) return fail(result.error);
  const v = result.value;
  return ok({
    data: { ...v },
    warnings: v.warnings,
    lines: [
      say('validateOk', { file: v.file, slides: v.slides.length, warnings: v.warnings.length }),
    ],
    rich: richOf(
      say('validateOk', { file: v.file, slides: v.slides.length, warnings: v.warnings.length }),
      { status: v.warnings.length > 0 ? 'warn' : 'ok' },
    ),
  });
};

export const build: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  if (!deck.ok) return deck;
  const output = pathFlag(ctx, 'output', outputDir(ctx, deck.value));
  if (!output.ok) return output;
  const stage = stageFlags(ctx);
  if (!stage.ok) return stage;
  const result = await buildService(ctx.deps, {
    deck: deck.value,
    output: output.value,
    theme: ctx.str('theme') ?? ctx.settings.theme,
    ...stage.value,
    singleFile: ctx.flag('single-file') || ctx.settings.singleFile,
    lint: !ctx.flag('no-lint') && ctx.settings.lint,
  });
  if (!result.ok) return result;
  const v = result.value;
  return ok({
    data: {
      output: v.output,
      files: v.files,
      lint: v.lint,
      slideCount: v.deck.slides.length,
      network: v.network,
    },
    warnings: v.warnings,
    lines: [
      say('buildDone', { count: v.files.length, output: v.output }),
      say('buildOpen', { file: `${v.output}/index.html` }),
    ],
    rich: richOf(say('buildDone', { count: v.files.length, output: v.output }), {
      next: [say('buildOpen', { file: `${v.output}/index.html` }), say('richDev')],
    }),
  });
};
