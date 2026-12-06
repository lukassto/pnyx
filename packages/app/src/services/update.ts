// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { compareVersions } from './semver';
import { fail, ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Res } from '../errors';
import type { ServeDeps } from '../ports';
import { detectInstall, upgradeCommands } from './install-method';
import type { Install } from './install-method';

const U = APP_DEFAULTS.update;

export interface UpdateInput {
  readonly version: string;
  /** Also fetch the changelog and show the part between the two versions. */
  readonly changelog: boolean;
}

export interface UpdateOutput {
  readonly installed: string;
  readonly latest: string;
  readonly newer: boolean;
  readonly tags: Readonly<Record<string, string>>;
  readonly install: Install;
  readonly commands: readonly string[];
  readonly changelog: readonly { version: string; lines: readonly string[]; security: boolean }[];
}

const SECTION = /^##\s+\[?v?(\d+\.\d+\.\d+[^\]\s]*)\]?/;

/** The sections of a changelog with a version above `from` and up to `to`, with a security flag. */
export function changelogBetween(
  text: string,
  from: string,
  to: string,
): UpdateOutput['changelog'] {
  const out: { version: string; lines: string[]; security: boolean }[] = [];
  let current: { version: string; lines: string[]; security: boolean } | undefined;
  for (const line of text.split('\n')) {
    const head = SECTION.exec(line);
    if (head?.[1] !== undefined) {
      const version = head[1];
      const inRange = compareVersions(version, from) > 0 && compareVersions(version, to) <= 0;
      current = inRange ? { version, lines: [], security: false } : undefined;
      if (current !== undefined) out.push(current);
    } else if (current !== undefined && line.trim() !== '') {
      current.lines.push(line);
      if (U.securityWords.some((w) => line.toLowerCase().includes(w.toLowerCase())))
        current.security = true;
    }
  }
  return out;
}

/**
 * Asks the npm registry once for the newest version and says how to get it for the way pnyx was
 * installed. Nothing is replaced, started or written. The request carries no identifier.
 */
export async function updateService(
  deps: ServeDeps,
  input: UpdateInput,
): Promise<Res<UpdateOutput>> {
  const locks = await deps.fs.list('.');
  const lockNames = locks.ok ? locks.value.map((e) => e.name) : [];
  const install = detectInstall(deps.system.scriptPath(), deps.fs.root, lockNames);
  const meta = await deps.registry.package(U.package);
  if (!meta.ok) return meta;
  const latest = meta.value.tags.latest;
  if (latest === undefined)
    return failWith('E_CLI_UPDATE_FAILED', { detail: 'the registry has no "latest" tag' });
  const newer = compareVersions(latest, input.version) > 0;
  let changelog: UpdateOutput['changelog'] = [];
  if (input.changelog && newer) {
    const text = await deps.registry.text(U.changelog);
    if (!text.ok) return fail(text.error);
    changelog = changelogBetween(text.value, input.version, latest);
  }
  return ok({
    installed: input.version,
    latest,
    newer,
    tags: meta.value.tags,
    install,
    commands: newer ? upgradeCommands(install, latest) : [],
    changelog,
  });
}
