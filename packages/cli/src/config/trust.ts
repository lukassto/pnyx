// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { OwnerTrust } from '@pnyx/core';

type Level = OwnerTrust['level'];

/** What one command uses as the owner's trust setting, and what a project file tried. */
export interface ResolvedTrust {
  readonly owner: OwnerTrust | undefined;
  readonly ignored: readonly { readonly level: string; readonly file: string }[];
}

const LEVELS: readonly Level[] = ['strict', 'extended', 'custom'];
/** A project config file can come with a received deck, so it may not grant local scripts. */
const PROJECT_LEVELS: readonly Level[] = ['strict', 'extended'];

/** The ways a trust setting gets into a command, from the strongest to the weakest. */
const SOURCES = { flag: 'the flag --trust', env: 'PNYX_TRUST' } as const;

/** Whether a text names a trust level. */
export const isTrustLevel = (value: unknown): value is Level =>
  typeof value === 'string' && (LEVELS as readonly string[]).includes(value);

/**
 * The owner's trust setting of a command. The flag beats the environment, which beats the project
 * file. A file next to or above a deck can come from a stranger, so it can set `strict` or
 * `extended` only, and `custom` needs the flag or the environment. The deck never sets it.
 */
export function resolveTrust(
  flag: Level | undefined,
  env: Level | undefined,
  project: { readonly level: Level | undefined; readonly file: string | undefined },
): ResolvedTrust {
  if (flag !== undefined) return { owner: { level: flag, source: SOURCES.flag }, ignored: [] };
  if (env !== undefined) return { owner: { level: env, source: SOURCES.env }, ignored: [] };
  const { level, file } = project;
  if (level === undefined) return { owner: undefined, ignored: [] };
  const where = `the project config ${file ?? ''}`.trim();
  if (!PROJECT_LEVELS.includes(level))
    return { owner: undefined, ignored: [{ level, file: file ?? '' }] };
  return { owner: { level, source: where }, ignored: [] };
}
