// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok } from '@pnyx/core';
import { failWith, problem } from '../errors';
import type { Problem, Res } from '../errors';
import type { ServeDeps } from '../ports';
import { lineDiff } from './diff';
import { formatOf, upgradeText, versionOf } from './formats';
import { scanProject } from './scan';

export type MigrateMode = 'check' | 'dry-run' | 'write';

export interface MigrateInput {
  readonly mode: MigrateMode;
  /** Files to look at. Empty: every file with a format version in the project. */
  readonly paths: readonly string[];
  readonly yes: boolean;
}

interface MigrateItem {
  readonly file: string;
  readonly format: string;
  readonly from: number;
  readonly to: number;
  readonly diff: readonly string[];
  readonly backup?: string;
}

export interface MigrateOutput {
  readonly mode: MigrateMode;
  readonly checkedCount: number;
  readonly items: readonly MigrateItem[];
  readonly written: boolean;
}

type Deps = Pick<ServeDeps, 'fs' | 'clock' | 'terminal' | 'system' | 'formats'>;

/** `20261202T153000Z`, the UTC time in a file name. */
export const stamp = (ms: number): string =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');

type Upgrade = MigrateItem & { text: string };
type Target = Awaited<ReturnType<typeof scanProject>>[number];

const strip = (item: Upgrade): MigrateItem => ({
  file: item.file,
  format: item.format,
  from: item.from,
  to: item.to,
  diff: item.diff,
});

/** The files that are on an older format, with their upgraded text. Every unreadable or newer file is a problem. */
async function findUpgrades(deps: Deps, targets: readonly Target[]): Promise<Res<Upgrade[]>> {
  const items: Upgrade[] = [];
  const problems: Problem[] = [];
  for (const { path, format } of targets) {
    const read = await deps.fs.readText(path);
    if (!read.ok) {
      problems.push(...read.error);
      continue;
    }
    const version = versionOf(read.value, format);
    const upgraded = upgradeText(read.value, format, path);
    if (!version.ok || !upgraded.ok) {
      problems.push(...(version.ok ? [] : version.error), ...(upgraded.ok ? [] : upgraded.error));
      continue;
    }
    if (upgraded.value !== read.value)
      items.push({
        file: path,
        format: format.label,
        from: version.value,
        to: format.current,
        diff: lineDiff(read.value, upgraded.value),
        text: upgraded.value,
      });
  }
  return problems.length > 0 ? fail(problems) : ok(items);
}

/** Asks before files are rewritten. Returns the failure when it cannot ask or the answer is no. */
async function confirmUpgrade(deps: Deps, items: readonly Upgrade[]) {
  if (!deps.system.interactive())
    return failWith('E_CLI_NEEDS_TERMINAL', { command: 'migrate --write' });
  const names = items.map((i) => i.file).join(', ');
  if (!(await deps.terminal.confirm(`Upgrade ${items.length} file(s): ${names}?`)))
    return failWith('E_CLI_NOT_CONFIRMED');
  return undefined;
}

/**
 * Looks for files on an older format and, with `write`, upgrades them: shows the diff, keeps a
 * backup `<file>.bak-<UTC>` next to the file, replaces the file atomically and asks first.
 * A file with a newer format is an error, nothing is written then.
 */
export async function migrateService(deps: Deps, input: MigrateInput): Promise<Res<MigrateOutput>> {
  const targets =
    input.paths.length > 0
      ? input.paths.flatMap((path) => {
          const format = formatOf(path, deps.formats);
          return format === undefined ? [] : [{ path, format }];
        })
      : await scanProject(deps.fs, '.', deps.formats);
  const found = await findUpgrades(deps, targets);
  if (!found.ok) return found;
  const items = found.value;
  if (input.mode === 'check' && items.length > 0)
    return fail([problem('E_CLI_MIGRATE_NEEDED', { count: items.length })]);
  if (input.mode !== 'write' || items.length === 0)
    return ok({
      mode: input.mode,
      checkedCount: targets.length,
      items: items.map(strip),
      written: false,
    });
  if (!input.yes) {
    const refused = await confirmUpgrade(deps, items);
    if (refused !== undefined) return refused;
  }
  const when = stamp(deps.clock.now());
  const done: MigrateItem[] = [];
  for (const item of items) {
    const original = await deps.fs.readText(item.file);
    if (!original.ok) return original;
    // The backup is written before the file, so a failed write never loses the original.
    const backup = `${item.file}.bak-${when}`;
    const kept = await deps.fs.writeText(backup, original.value);
    if (!kept.ok) return kept;
    const written = await deps.fs.writeText(item.file, item.text);
    if (!written.ok) return written;
    done.push({ ...strip(item), backup });
  }
  return ok({ mode: 'write', checkedCount: targets.length, items: done, written: true });
}
