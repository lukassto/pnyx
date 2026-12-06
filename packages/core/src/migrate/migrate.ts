// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { errorIssue } from '../issues/make';
import { fail, ok } from '../result';
import type { Result } from '../result';

type Frontmatter = Record<string, unknown>;

/** One step upgrades the frontmatter from version N to N + 1. Steps are pure and never mutate. */
export type Migration = (frontmatter: Frontmatter) => Frontmatter;

/** Keyed by the version a step starts from. Empty while the format is at version 1. */
const MIGRATIONS: Readonly<Record<number, Migration>> = {};

/** Frontmatter after migration, with the version it came from. */
export interface Migrated {
  frontmatter: Frontmatter;
  /** The version the file declared, the current one when it declared none. */
  from: number;
  migrated: boolean;
}

/**
 * Brings frontmatter to the current schema version. A missing version means the current one.
 * A version newer than this pnyx understands is an error, never a guess.
 */
export function migrateFrontmatter(
  raw: Frontmatter,
  current: number = DEFAULTS.deck.schemaVersion,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
): Result<Migrated> {
  const declared = raw.schemaVersion;
  const from = declared === undefined ? current : declared;
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 1) {
    return fail([errorIssue('E_SCHEMA_VERSION_INVALID', { current }, { path: 'schemaVersion' })]);
  }
  if (from > current) {
    return fail([
      errorIssue(
        'E_SCHEMA_VERSION_UNSUPPORTED',
        { found: from, current },
        { path: 'schemaVersion' },
      ),
    ]);
  }
  let frontmatter = raw;
  for (let version = from; version < current; version += 1) {
    const step = migrations[version];
    if (step !== undefined) frontmatter = step(frontmatter);
  }
  const result = from < current ? { ...frontmatter, schemaVersion: current } : frontmatter;
  return ok({ frontmatter: result, from, migrated: from < current });
}
