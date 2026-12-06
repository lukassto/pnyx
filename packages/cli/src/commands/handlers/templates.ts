// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { FileEntry } from '@pnyx/app';
import { templateApply, templateList, templateSave, templateShow } from '@pnyx/app';
import { deckPath, pairs, say } from '../common';
import type { Handler } from '../types';

export const templateListCmd: Handler = async (ctx) => {
  const templates = await templateList(ctx.deps, ctx.settings.templatesDir);
  return ok({
    data: { templates },
    lines: templates.map((t) => `${t.name}  (${t.origin})  ${t.title}`),
  });
};

export const templateShowCmd: Handler = async (ctx) => {
  const result = await templateShow(ctx.deps, ctx.settings.templatesDir, ctx.req(0));
  if (!result.ok) return result;
  const { template, origin } = result.value;
  const files: FileEntry[] = [];
  for (const path of result.value.files) {
    const bytes = await result.value.read(path);
    if (!bytes.ok) return bytes;
    files.push({ path, bytes: bytes.value.length });
  }
  return ok({
    data: {
      name: template.name,
      title: template.title,
      origin,
      variables: template.variables,
      files,
    },
    lines: [
      `${template.name}  (${origin})  ${template.title}`,
      ...template.variables.map((v) => `  ${v.key}: ${v.label}`),
    ],
  });
};

export const templateSaveCmd: Handler = async (ctx) => {
  const deck = deckPath(ctx, 1);
  if (!deck.ok) return deck;
  const result = await templateSave(ctx.deps, {
    name: ctx.req(0),
    deck: deck.value,
    user: ctx.flag('user'),
    title: ctx.str('title'),
    description: ctx.str('description'),
    variables: ctx.list('variable'),
    templatesDir: ctx.settings.templatesDir,
    force: ctx.flag('force'),
  });
  if (!result.ok) return result;
  return ok({
    data: { ...result.value },
    lines: [say('templateSaved', { dir: result.value.dir })],
  });
};

export const templateApplyCmd: Handler = async (ctx) => {
  const dir = ctx.rel(ctx.arg(1));
  const values = pairs(ctx.list('set'), 'set');
  if (!dir.ok) return dir;
  if (!values.ok) return values;
  const result = await templateApply(ctx.deps, {
    name: ctx.req(0),
    dir: dir.value ?? '.',
    values: values.value,
    templatesDir: ctx.settings.templatesDir,
    force: ctx.flag('force'),
  });
  if (!result.ok) return result;
  return ok({
    data: { files: result.value.files },
    warnings: result.value.warnings,
    lines: result.value.files.map((f) => `  ${f.path}`),
  });
};
