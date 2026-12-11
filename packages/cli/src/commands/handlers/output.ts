// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok } from '@pnyx/core';
import type { Res } from '@pnyx/app';
import {
  APP_DEFAULTS,
  captureStdout,
  exportPdfService,
  exportTextService,
  failWith,
  join,
  lintService,
  parseViewport,
  shotsService,
  STDOUT_PATH,
} from '@pnyx/app';
import {
  deckPath,
  intFlag,
  outputDir,
  pathFlag,
  richOf,
  say,
  stageFlags,
  wantsStdout,
} from '../common';
import type { CommandContext, Handler } from '../types';

const deckOf = (ctx: CommandContext): string => {
  const deck = deckPath(ctx);
  return deck.ok ? deck.value : ctx.settings.deck;
};

export const lint: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  if (!deck.ok) return deck;
  const stage = stageFlags(ctx);
  if (!stage.ok) return stage;
  const result = await lintService(ctx.deps, {
    deck: deck.value,
    output: outputDir(ctx, deck.value),
    theme: ctx.str('theme') ?? ctx.settings.theme,
    ...stage.value,
  });
  if (!result.ok) return fail(result.error);
  const v = result.value;
  return ok({
    data: { ...v },
    warnings: v.problems,
    lines: [say(v.browserLint ? 'lintDone' : 'lintNoBrowser', { count: v.problems.length })],
    rich: richOf(say(v.browserLint ? 'lintDone' : 'lintNoBrowser', { count: v.problems.length }), {
      status: v.problems.length > 0 ? 'warn' : 'ok',
      allWarnings: true,
    }),
  });
};

/** `--step <n|last>`: a build step number, `last`, or undefined for step 0. */
function stepFlag(ctx: CommandContext): Res<number | 'last' | undefined> {
  const raw = ctx.str('step');
  if (raw === 'last') return ok('last');
  const n = intFlag(ctx, 'step', { min: 0, max: 99 }, undefined);
  return n.ok
    ? n
    : failWith('E_CLI_USAGE_BAD_VALUE', {
        value: raw ?? '',
        option: '--step',
        expected: 'Use a whole number from 0 to 99, or last.',
      });
}

export const render: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  const dir = pathFlag(ctx, 'output', APP_DEFAULTS.files.shotsDir);
  const viewport = parseViewport({
    size: ctx.str('size'),
    width: ctx.str('width'),
    height: ctx.str('height'),
  });
  if (!deck.ok) return deck;
  if (!dir.ok) return dir;
  const step = stepFlag(ctx);
  if (!step.ok) return step;
  if (!viewport.ok) return viewport;
  // `--size` of `render` is the browser window of each image, so it is not the stage flag.
  const stage = stageFlags(ctx, false);
  if (!stage.ok) return stage;
  const result = await shotsService(ctx.deps, {
    deck: deck.value,
    output: outputDir(ctx, deck.value),
    theme: ctx.str('theme') ?? ctx.settings.theme,
    ...stage.value,
    slide: ctx.str('slide'),
    slides: ctx.str('slides'),
    viewport: viewport.value,
    contactSheet: ctx.flag('contact-sheet'),
    dir: dir.value,
    step: step.value,
  });
  if (!result.ok) return result;
  const v = result.value;
  return ok({
    data: { files: v.files, contactSheet: v.contactSheet ?? null },
    warnings: v.warnings,
    lines: [
      say('renderDone', { count: v.files.length, dir: dir.value }),
      ...(v.contactSheet === undefined ? [] : [v.contactSheet]),
    ],
    rich: richOf(say('renderDone', { count: v.files.length, dir: dir.value }), {
      ...(v.contactSheet === undefined ? {} : { rows: [[say('richSheet'), v.contactSheet]] }),
    }),
  });
};

export const exportPdf: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  const toStdout = wantsStdout(ctx, 'output');
  if (!toStdout.ok) return toStdout;
  const file = toStdout.value
    ? ok(STDOUT_PATH)
    : pathFlag(ctx, 'output', join(outputDir(ctx, deckOf(ctx)), APP_DEFAULTS.files.pdf));
  if (!deck.ok) return deck;
  if (!file.ok) return file;
  const stage = stageFlags(ctx);
  if (!stage.ok) return stage;
  // With `--output -` the PDF is captured from the file port, so stdout stays free of progress text.
  const capture = captureStdout(ctx.deps.fs);
  const result = await exportPdfService(
    toStdout.value ? { ...ctx.deps, fs: capture.fs } : ctx.deps,
    {
      deck: deck.value,
      output: outputDir(ctx, deck.value),
      theme: ctx.str('theme') ?? ctx.settings.theme,
      ...stage.value,
      file: file.value,
      withSteps: ctx.flag('with-steps') || ctx.settings.withSteps,
      range: ctx.str('range'),
      notes: ctx.flag('notes') || ctx.settings.notes,
      outline: ctx.flag('outline') || ctx.settings.outline,
      author: ctx.settings.author,
      keywords: ctx.settings.keywords,
    },
  );
  if (!result.ok) return result;
  const v = result.value;
  const bytes = capture.taken();
  if (toStdout.value && bytes !== undefined) {
    ctx.writeStdout(bytes);
    ctx.deps.log.step(say('pdfDone', { file: 'stdout', pages: v.pages }));
    return ok({
      data: { file: STDOUT_PATH, pageCount: v.pages, bytes: v.bytes },
      warnings: v.warnings,
      lines: [],
    });
  }
  return ok({
    data: { file: v.file, pageCount: v.pages, bytes: v.bytes },
    warnings: v.warnings,
    lines: [say('pdfDone', { file: v.file, pages: v.pages })],
    rich: richOf(say('pdfDone', { file: v.file, pages: v.pages })),
  });
};

export const exportPng: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  const dir = pathFlag(ctx, 'output', join(outputDir(ctx, deckOf(ctx)), 'png'));
  if (!deck.ok) return deck;
  if (!dir.ok) return dir;
  const stage = stageFlags(ctx);
  if (!stage.ok) return stage;
  const result = await shotsService(ctx.deps, {
    deck: deck.value,
    output: outputDir(ctx, deck.value),
    theme: ctx.str('theme') ?? ctx.settings.theme,
    ...stage.value,
    slide: ctx.str('slide'),
    contactSheet: false,
    dir: dir.value,
  });
  if (!result.ok) return result;
  return ok({
    data: { files: result.value.files },
    warnings: result.value.warnings,
    lines: [say('renderDone', { count: result.value.files.length, dir: dir.value })],
    rich: richOf(say('renderDone', { count: result.value.files.length, dir: dir.value })),
  });
};

const textExport =
  (full: boolean, name: string): Handler =>
  async (ctx) => {
    const deck = deckPath(ctx);
    const toStdout = wantsStdout(ctx, 'output');
    if (!toStdout.ok) return toStdout;
    const file = toStdout.value
      ? ok(STDOUT_PATH)
      : pathFlag(ctx, 'output', join(outputDir(ctx, deckOf(ctx)), name));
    if (!deck.ok) return deck;
    if (!file.ok) return file;
    const capture = captureStdout(ctx.deps.fs);
    const result = await exportTextService(toStdout.value ? { fs: capture.fs } : ctx.deps, {
      deck: deck.value,
      file: file.value,
      full,
    });
    if (!result.ok) return result;
    const v = result.value;
    const text = capture.taken();
    if (toStdout.value && text !== undefined) {
      ctx.writeStdout(text);
      return ok({
        data: { file: STDOUT_PATH, slideCount: v.slides, wordCount: v.words },
        warnings: v.warnings,
        lines: [],
      });
    }
    return ok({
      data: { file: v.file, slideCount: v.slides, wordCount: v.words },
      warnings: v.warnings,
      lines: [say('textDone', { file: v.file, words: v.words })],
      rich: richOf(say('textDone', { file: v.file, words: v.words })),
    });
  };

export const exportNotes = textExport(false, 'notes.md');
export const exportScript = textExport(true, APP_DEFAULTS.files.script);
