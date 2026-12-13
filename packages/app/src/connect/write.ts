// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { ServerSpec } from '../clients/types';
import { failWith } from '../errors';
import type { Res } from '../errors';
import type { ClockPort, FsPort } from '../ports';
import type { ConfigTarget } from './config-targets';
import { mergeEntry } from './merge';
import { isFailure } from './merge-types';
import type { Merged } from './merge-types';
import { lineDiff } from './text-diff';
import type { AgentDef } from './types';

type Home = Pick<FsPort, 'exists' | 'readText' | 'writeText'>;

/** What an edit of an agent's config file would do, worked out without writing anything. */
export interface WritePlan {
  readonly agent: AgentDef;
  readonly target: ConfigTarget;
  /** The file as the person knows it, below `~`. */
  readonly file: string;
  readonly existed: boolean;
  readonly merged: Merged;
  readonly diff: readonly string[];
}

/** Files are 0600 when pnyx rewrites them: they may hold tokens of other servers. */
const PRIVATE = 0o600;

const shown = (target: ConfigTarget): string => `~/${target.file}`;

/** Reads the file, merges the entry in memory and works out the diff. Nothing is written. */
export async function previewWrite(
  home: Home | undefined,
  agent: AgentDef,
  target: ConfigTarget,
  spec: ServerSpec,
): Promise<Res<WritePlan>> {
  if (home === undefined)
    return failWith('E_CONNECT_WRITE_DENIED', {
      label: agent.label,
      id: agent.id,
      detail: 'there is no home folder',
    });
  const existed = await home.exists(target.file);
  let text: string | undefined;
  if (existed) {
    const read = await home.readText(target.file);
    if (!read.ok) return read;
    text = read.value;
  }
  const merged = mergeEntry(target, text, spec);
  if (isFailure(merged))
    return failWith('E_CONNECT_WRITE_PARSE', {
      file: shown(target),
      detail: merged.detail,
      id: agent.id,
    });
  return ok({
    agent,
    target,
    file: shown(target),
    existed,
    merged,
    diff: lineDiff(merged.before, merged.after),
  });
}

/** The name of the copy kept beside a file: `.bak-` and the UTC time to the millisecond. */
const backupName = (file: string, now: number): string =>
  `${file}.bak-${new Date(now).toISOString().replace(/[-:.]/g, '')}`;

/**
 * Writes the merged file. An existing file is copied first, byte for byte, and the new text goes
 * in by a rename, so the file is whole or untouched. Afterwards the file is read back and merged
 * again: it must hold the entry and need no further change. Returns the name of the copy.
 */
export async function applyWrite(
  home: Home,
  clock: Pick<ClockPort, 'now'>,
  plan: WritePlan,
  spec: ServerSpec,
): Promise<Res<string | null>> {
  const file = plan.target.file;
  const backup = plan.existed ? backupName(file, clock.now()) : null;
  if (backup !== null) {
    const copy = await home.writeText(backup, plan.merged.before, { mode: PRIVATE });
    if (!copy.ok) return copy;
  }
  const written = await home.writeText(
    file,
    plan.merged.after,
    plan.existed ? { mode: PRIVATE } : {},
  );
  if (!written.ok) return written;
  const back = await home.readText(file);
  const again = back.ok ? mergeEntry(plan.target, back.value, spec) : undefined;
  if (again === undefined || isFailure(again) || again.changed)
    return failWith('E_CONNECT_WRITE_DENIED', {
      label: plan.agent.label,
      id: plan.agent.id,
      detail: `the file did not read back as expected, the copy ${backup ?? 'is not needed'} holds the original`,
    });
  return ok(backup === null ? null : `~/${backup}`);
}
