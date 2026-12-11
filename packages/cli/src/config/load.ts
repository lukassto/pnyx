// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok } from '@pnyx/core';
import { parse } from 'yaml';
import { cliProblem } from '../problems';
import type { Res } from '@pnyx/app';
import { ConfigSchema, DEFAULT_SETTINGS } from './schema';
import type { Config, Settings } from './schema';

/** Parses and validates the text of a config file. */
export function parseConfig(text: string, file: string): Res<Config> {
  let raw: unknown;
  try {
    raw = parse(text, { schema: 'core' });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return fail([cliProblem('E_CLI_CONFIG_PARSE', { file, detail })]);
  }
  const checked = ConfigSchema.safeParse(raw ?? {});
  if (checked.success) return ok(checked.data);
  return fail(
    checked.error.issues.map((issue) =>
      cliProblem(
        'E_CLI_CONFIG_INVALID',
        { file, detail: `${issue.path.join('.') || '(root)'}: ${issue.message}` },
        'error',
        issue.path.join('.'),
      ),
    ),
  );
}

/** Layers config files, then environment, over the defaults. The later layer wins per key. */
export function mergeSettings(...layers: readonly Config[]): Settings {
  const s: { -readonly [K in keyof Settings]: Settings[K] } = { ...DEFAULT_SETTINGS };
  for (const c of layers) {
    // A key a layer leaves out must not overwrite what an earlier layer set.
    const set: { [K in keyof Settings]?: Settings[K] | undefined } = {
      deck: c.deck,
      output: c.output,
      theme: c.theme,
      aspect: c.aspect,
      typeScale: c.typeScale,
      singleFile: c.singleFile,
      author: c.author,
      keywords: c.keywords,
      templatesDir: c.templatesDir,
      watermark: c.watermark,
      lint: c.lint,
      port: c.serve?.port,
      lan: c.serve?.lan,
      withSteps: c.export?.withSteps,
      notes: c.export?.notes,
      outline: c.export?.outline,
    };
    Object.assign(s, Object.fromEntries(Object.entries(set).filter(([, v]) => v !== undefined)));
  }
  return s;
}
