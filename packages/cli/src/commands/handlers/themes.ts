// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { themeApply, themeList, themeNew, themeShow } from '@pnyx/app';
import { deckPath, say } from '../common';
import type { Handler } from '../types';

export const themeListCmd: Handler = async (ctx) => {
  const themes = await themeList(ctx.deps);
  return ok({ data: { themes }, lines: themes.map((t) => `${t.name}  (${t.source}, ${t.mode})`) });
};

export const themeShowCmd: Handler = async (ctx) => {
  const result = await themeShow(ctx.deps, ctx.req(0));
  if (!result.ok) return result;
  const v = result.value;
  const bad = v.contrast.filter((c) => !c.passes).length;
  return ok({
    data: { ...v },
    lines: [
      `${v.name}  (${v.theme.mode})`,
      say('themeContrast', { bad, total: v.contrast.length }),
    ],
  });
};

export const themeApplyCmd: Handler = async (ctx) => {
  const deck = deckPath(ctx, 1);
  if (!deck.ok) return deck;
  const result = await themeApply(ctx.deps, { name: ctx.req(0), deck: deck.value });
  if (!result.ok) return result;
  return ok({
    data: { ...result.value },
    lines: [say('themeApplied', { file: result.value.file, theme: result.value.theme })],
  });
};

export const themeNewCmd: Handler = async (ctx) => {
  const result = await themeNew(ctx.deps, {
    name: ctx.req(0),
    from: ctx.str('from') ?? 'clean-light',
    dir: '.',
    force: ctx.flag('force'),
  });
  return result.ok ? ok({ data: { ...result.value }, lines: [result.value.file] }) : result;
};
