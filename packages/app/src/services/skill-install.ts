// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { CLIENT_META } from '../clients/meta';
import { skillClients, skillDir } from '../clients/skill-dirs';
import type { SkillScope } from '../clients/skill-dirs';
import { findAgentDef } from '../connect/agent-table';
import { SKILL_DEFAULTS } from '../config/connect-defaults';
import { failWith } from '../errors';
import type { Res } from '../errors';
import { join } from '../paths';
import type { FsPort, ServiceDeps } from '../ports';
import { walk } from './fs-util';
import { hashOf } from './hash';

export interface SkillInstallInput {
  /** A client id of `pnyx mcp config`, or the command name of an agent. */
  readonly agent: string;
  readonly scope: SkillScope;
  /** Replace a skill folder that pnyx did not install or that was edited since. */
  readonly force: boolean;
  readonly dryRun: boolean;
  /** The version that is running, recorded next to the files. */
  readonly version: string;
}

export interface SkillInstallOutput {
  readonly agent: string;
  readonly label: string;
  readonly scope: SkillScope;
  /** The folder of the skill, below `~` for the user scope and below the project for the project scope. */
  readonly path: string;
  readonly fileCount: number;
  /** `installed`, `updated`, `current` (the same files were there) or `dry-run`. */
  readonly status: 'installed' | 'updated' | 'current' | 'dry-run';
  readonly hash: string;
}

type Deps = Pick<ServiceDeps, 'fs' | 'userHome' | 'skillSource'>;
type Files = readonly { readonly path: string; readonly bytes: Uint8Array }[];

const text = new TextDecoder();

/** A short digest of names and contents, in a fixed order, so the same files give the same hash. */
const digest = (files: Files): Promise<string> =>
  hashOf(
    [...files]
      .sort((a, b) => a.path.localeCompare(b.path))
      .map((f) => `${f.path}\n${text.decode(f.bytes)}`)
      .join('\0'),
  );

async function readAll(fs: Pick<FsPort, 'list' | 'readBytes'>, dir: string): Promise<Res<Files>> {
  const names = await walk(fs, dir);
  if (!names.ok) return names;
  const out: { path: string; bytes: Uint8Array }[] = [];
  for (const path of names.value) {
    const bytes = await fs.readBytes(join(dir, path));
    if (!bytes.ok) return bytes;
    out.push({ path, bytes: bytes.value });
  }
  return ok(out);
}

/** Whether the files of an existing folder are the ones pnyx installed, by the record next to them. */
async function untouched(fs: FsPort, dir: string): Promise<boolean> {
  const marker = SKILL_DEFAULTS.markerFile;
  const record = await fs.readText(join(dir, marker));
  if (!record.ok) return false;
  let hash: unknown;
  try {
    hash = (JSON.parse(record.value) as { hash?: unknown }).hash;
  } catch {
    return false;
  }
  const have = await readAll(fs, dir);
  if (!have.ok) return false;
  return (await digest(have.value.filter((f) => f.path !== marker))) === hash;
}

function unsupported(label: string, id: string, scope: SkillScope): Res<never> {
  const other = skillDir(id, scope === 'user' ? 'project' : 'user');
  return failWith('E_SKILL_UNSUPPORTED', {
    label,
    scope,
    fix:
      other === undefined
        ? 'Copy skills/pnyx by hand if the agent supports skills, see docs/how-to/use-with-agents.md.'
        : `Use --scope ${scope === 'user' ? 'project' : 'user'}.`,
  });
}

/** The client, its folder in a scope and the port that folder lives in, or the error that says why not. */
function placeFor(
  deps: Deps,
  input: SkillInstallInput,
): Res<{ id: string; label: string; base: string; target: FsPort }> {
  const id = findAgentDef(input.agent)?.id ?? input.agent;
  const meta = CLIENT_META.find((m) => m.id === id);
  if (meta === undefined || !skillClients().includes(id))
    return failWith('E_CLI_USAGE_BAD_VALUE', {
      value: input.agent,
      option: '--agent',
      expected: `Use one of: ${skillClients().join(', ')}.`,
    });
  const base = skillDir(id, input.scope);
  const target = input.scope === 'user' ? deps.userHome : deps.fs;
  if (base === undefined || target === undefined) return unsupported(meta.label, id, input.scope);
  return ok({ id, label: meta.label, base, target });
}

/** The files of the skill that ships with this installation, without a record file. */
async function packaged(deps: Deps): Promise<Res<Files>> {
  if (deps.skillSource === undefined)
    return failWith('E_SKILL_SOURCE', { detail: 'there is no skills folder next to the program' });
  const read = await readAll(deps.skillSource, '');
  if (!read.ok) return read;
  const files = read.value.filter((f) => f.path !== SKILL_DEFAULTS.markerFile);
  return files.some((f) => f.path === 'SKILL.md')
    ? ok(files)
    : failWith('E_SKILL_SOURCE', { detail: 'SKILL.md is missing' });
}

/**
 * Copies the skill that ships with this installation into the skill folder of one agent. The
 * folder is replaced only when pnyx put it there and nobody changed it since, or with `force`.
 * A record next to the files holds the version and a hash of what was written.
 */
export async function skillInstallService(
  deps: Deps,
  input: SkillInstallInput,
): Promise<Res<SkillInstallOutput>> {
  const place = placeFor(deps, input);
  if (!place.ok) return place;
  const { id, label, base, target } = place.value;
  const source = await packaged(deps);
  if (!source.ok) return source;
  const dir = join(base, SKILL_DEFAULTS.dirName);
  const path = input.scope === 'user' ? `~/${dir}` : dir;
  const hash = await digest(source.value);
  const summary = {
    agent: id,
    label,
    scope: input.scope,
    path,
    hash,
    fileCount: source.value.length,
  };
  const existed = await target.exists(join(dir, 'SKILL.md'));
  const mine = existed && (await untouched(target, dir));
  if (existed && !mine && !input.force) return failWith('E_SKILL_EXISTS', { path });
  if (mine && (await digest(await keptFiles(target, dir))) === hash)
    return ok({ ...summary, status: 'current' });
  if (input.dryRun) return ok({ ...summary, status: 'dry-run' });
  const written = await replaceFiles(target, dir, source.value, hash, input.version);
  if (!written.ok) return written;
  return ok({ ...summary, status: existed ? 'updated' : 'installed' });
}

/** The files of an installed skill folder without the record. */
async function keptFiles(fs: FsPort, dir: string): Promise<Files> {
  const have = await readAll(fs, dir);
  return have.ok ? have.value.filter((f) => f.path !== SKILL_DEFAULTS.markerFile) : [];
}

async function replaceFiles(
  fs: FsPort,
  dir: string,
  files: Files,
  hash: string,
  version: string,
): Promise<Res<void>> {
  const old = await walk(fs, dir);
  const names = new Set(files.map((f) => f.path));
  if (old.ok)
    for (const path of old.value) {
      if (names.has(path) || path === SKILL_DEFAULTS.markerFile) continue;
      const removed = await fs.remove(join(dir, path));
      if (!removed.ok) return removed;
    }
  for (const file of files) {
    const done = await fs.writeBytes(join(dir, file.path), file.bytes);
    if (!done.ok) return done;
  }
  const record = JSON.stringify({ name: SKILL_DEFAULTS.dirName, version, hash }, null, 2);
  return fs.writeText(join(dir, SKILL_DEFAULTS.markerFile), `${record}\n`);
}
