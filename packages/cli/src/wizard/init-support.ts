// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { agentFromFlag, lookFromFlag } from './flags';
import { folderFor } from './folder';
import type { InitRunInput } from './init-types';
import type { DirState, Preset } from './types';

const W = CLI_DEFAULTS.wizard;

/** States of the folder made from the title and its numbered neighbours, for a run without a terminal. */
export async function prefetchDirs(i: InitRunInput): Promise<Map<string, DirState>> {
  const out = new Map<string, DirState>();
  if (i.answers.dir !== undefined) return out;
  const base = folderFor(i.answers.title ?? '', undefined);
  for (const dir of [
    base,
    ...Array.from({ length: W.freeDirTries }, (_, n) => `${base}-${n + 2}`),
  ]) {
    const rel = i.rel(dir);
    const list = rel.ok ? await i.deps.fs.list(rel.value ?? dir) : undefined;
    out.set(dir, list?.ok !== true ? 'missing' : list.value.length > 0 ? 'nonempty' : 'empty');
    if (out.get(dir) === 'missing' && dir !== base) break;
  }
  return out;
}

export function presetOf(i: InitRunInput, saved: readonly string[]): Preset {
  const a = i.answers;
  const agent = a.agent === undefined ? undefined : agentFromFlag(a.agent);
  return {
    ...(a.dir === undefined ? {} : { dir: a.dir }),
    ...(a.title === undefined ? {} : { title: a.title }),
    ...(a.request === undefined ? {} : { request: a.request }),
    ...(a.look === undefined ? {} : { look: lookFromFlag(a.look, saved) }),
    ...(agent === undefined ? {} : { agent }),
    noLaunch: i.flags.noLaunch,
  };
}
