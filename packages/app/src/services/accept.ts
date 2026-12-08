// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { AcceptPort } from '../ports';

/**
 * The accepted hosts of one command. They come from the flag, the environment or the config file
 * of the owner. The deck cannot add to them, so a received deck never widens its own policy.
 */
export function createAccept(
  hosts: readonly string[],
  origin: {
    readonly sources?: Readonly<Record<string, string>>;
    readonly ignored?: readonly { readonly host: string; readonly file: string }[];
  } = {},
): AcceptPort {
  const accepted = {
    hosts: [...hosts],
    sources: origin.sources ?? {},
    ignored: origin.ignored ?? [],
  };
  return { resolve: () => accepted };
}
