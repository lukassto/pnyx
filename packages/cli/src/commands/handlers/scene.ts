// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { listRecipes, recipeOf, sceneCheckService } from '@pnyx/app';
import { ok } from '@pnyx/core';
import { deckPath, richOf, say } from '../common';
import type { Handler } from '../types';

export const recipesCmd: Handler = (ctx) => {
  const name = ctx.arg(0);
  if (name === undefined) {
    const recipes = listRecipes();
    const width = Math.max(...recipes.map((r) => r.name.length));
    return Promise.resolve(
      ok({
        data: { recipes },
        lines: recipes.map((r) => `${r.name.padEnd(width)}  ${r.summary}`),
      }),
    );
  }
  const found = recipeOf(name);
  return Promise.resolve(
    found.ok
      ? ok({ data: { recipes: [found.value] }, lines: found.value.source.trimEnd().split('\n') })
      : found,
  );
};

export const sceneCheckCmd: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  if (!deck.ok) return deck;
  const result = await sceneCheckService(ctx.deps, { deck: deck.value, slide: ctx.str('slide') });
  if (!result.ok) return result;
  const scenes = result.value;
  const warnings = scenes.flatMap((s) => s.findings);
  return ok({
    data: { scenes },
    warnings,
    lines: [say('sceneCheck', { scenes: scenes.length, warnings: warnings.length })],
    rich: richOf(say('sceneCheck', { scenes: scenes.length, warnings: warnings.length }), {
      status: warnings.length > 0 ? 'warn' : 'ok',
      allWarnings: true,
    }),
  });
};
