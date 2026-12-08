// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { AcceptPort } from '../ports';

/**
 * The accepted hosts of one command. They come from the flag, the environment or the config file
 * of the owner. The deck cannot add to them, so a received deck never widens its own policy.
 */
export function createAccept(hosts: readonly string[]): AcceptPort {
  const accepted = { hosts: [...hosts] };
  return { resolve: () => accepted };
}
