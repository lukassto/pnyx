// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { isPresetName } from '@pnyx/core';
import { acceptedHosts } from './env';

/** What one command accepts: the hosts, where each came from and what a project file tried. */
export interface AcceptedNetwork {
  readonly hosts: readonly string[];
  readonly sources: Readonly<Record<string, string>>;
  readonly ignored: readonly { readonly host: string; readonly file: string }[];
}

/** The ways an accept list gets into a command, from the strongest to the weakest. */
const SOURCES = {
  flag: 'the flag --accept-network',
  env: 'PNYX_ACCEPT_NETWORK',
} as const;

const label = (file: string): string => `the project config ${file}`;

/** Splits the list of a project config file: presets stay, exact origins are left out. */
function fromProjectConfig(
  entries: readonly string[],
  file: string,
): Pick<AcceptedNetwork, 'ignored'> & { readonly presets: string[] } {
  return {
    presets: entries.filter((entry) => isPresetName(entry)),
    ignored: entries.filter((entry) => !isPresetName(entry)).map((host) => ({ host, file })),
  };
}

/**
 * The accepted hosts of a command. The flag beats the environment, which beats the project file.
 * A file next to or above a deck can come from a stranger, so it can accept the two presets only,
 * and an exact origin needs the flag or the environment.
 */
export function resolveAccepted(
  flag: unknown,
  env: readonly string[],
  project: { readonly entries: readonly string[]; readonly file: string | undefined },
): AcceptedNetwork {
  const flagged = acceptedHosts(flag, []);
  const tag = (hosts: readonly string[], source: string): Record<string, string> =>
    Object.fromEntries(hosts.map((host) => [host, source]));
  if (flagged.length > 0)
    return { hosts: flagged, sources: tag(flagged, SOURCES.flag), ignored: [] };
  if (env.length > 0) return { hosts: env, sources: tag(env, SOURCES.env), ignored: [] };
  const file = project.file ?? '';
  const split = fromProjectConfig(project.entries, file);
  return { hosts: split.presets, sources: tag(split.presets, label(file)), ignored: split.ignored };
}
