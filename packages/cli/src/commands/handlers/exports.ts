// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import {
  APP_DEFAULTS,
  exportBundleService,
  exportHandoutService,
  exportPptxService,
  join,
} from '@pnyx/app';
import type { HandoutLayout } from '@pnyx/app';
import { choiceFlag, deckPath, intFlag, outputDir, pathFlag, richOf, say } from '../common';
import type { CommandContext, Handler } from '../types';

const H = APP_DEFAULTS.handout;

const base = (ctx: CommandContext, deck: string) => ({
  deck,
  output: outputDir(ctx, deck),
  theme: ctx.str('theme') ?? ctx.settings.theme,
});

const fileOf = (ctx: CommandContext, deck: string, name: string) =>
  pathFlag(ctx, 'output', join(outputDir(ctx, deck), name));

export const exportHandout: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  if (!deck.ok) return deck;
  const file = fileOf(ctx, deck.value, APP_DEFAULTS.files.handout);
  const layout = choiceFlag<HandoutLayout>(ctx, 'layout', H.layouts, H.defaultLayout);
  const paper = choiceFlag(
    ctx,
    'paper',
    Object.keys(H.papers) as ('a4' | 'letter')[],
    H.defaultPaper,
  );
  if (!file.ok) return file;
  if (!layout.ok) return layout;
  if (!paper.ok) return paper;
  const fallback = H.defaultPerPage[layout.value] || H.defaultPerPage['slides-notes'];
  const perPage = choiceFlag(ctx, 'per-page', H.perPage.map(String), String(fallback));
  if (!perPage.ok) return perPage;
  const result = await exportHandoutService(ctx.deps, {
    ...base(ctx, deck.value),
    file: file.value,
    layout: layout.value,
    perPage: Number(perPage.value),
    paper: paper.value,
    date: ctx.str('date'),
    author: ctx.settings.author,
  });
  if (!result.ok) return result;
  const v = result.value;
  return ok({
    data: {
      file: v.file,
      pageCount: v.pages,
      slideCount: v.slides,
      layout: v.layout,
      bytes: v.bytes,
    },
    warnings: v.warnings,
    lines: [say('handoutDone', { file: v.file, pages: v.pages, slides: v.slides })],
    rich: richOf(say('handoutDone', { file: v.file, pages: v.pages, slides: v.slides })),
  });
};

export const exportPptx: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  if (!deck.ok) return deck;
  const file = fileOf(ctx, deck.value, APP_DEFAULTS.files.pptx);
  const quality = intFlag(ctx, 'quality', { min: 1, max: 100 }, undefined);
  if (!file.ok) return file;
  if (!quality.ok) return quality;
  const result = await exportPptxService(ctx.deps, {
    ...base(ctx, deck.value),
    file: file.value,
    quality: quality.value,
    author: ctx.settings.author,
  });
  if (!result.ok) return result;
  const v = result.value;
  return ok({
    data: { file: v.file, slideCount: v.slides, format: v.format, bytes: v.bytes },
    warnings: v.warnings,
    lines: [say('pptxDone', { file: v.file, slides: v.slides })],
    rich: richOf(say('pptxDone', { file: v.file, slides: v.slides })),
  });
};

export const exportBundle: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  if (!deck.ok) return deck;
  const file = fileOf(ctx, deck.value, APP_DEFAULTS.files.bundle);
  if (!file.ok) return file;
  const result = await exportBundleService(ctx.deps, {
    ...base(ctx, deck.value),
    file: file.value,
  });
  if (!result.ok) return result;
  const v = result.value;
  return ok({
    data: { file: v.file, files: v.files, bytes: v.bytes },
    warnings: v.warnings,
    lines: [say('bundleDone', { file: v.file, count: v.files.length })],
    rich: richOf(say('bundleDone', { file: v.file, count: v.files.length })),
  });
};
