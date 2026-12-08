// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { acceptedOrigin, ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Res } from '../errors';
import type { AcceptPort } from '../ports';

/**
 * A page that frames the origin it is served from can load its own files as a frame. The loopback
 * names of the port of `dev`, `present` and `serve` are therefore refused as accepted hosts.
 */
export function refuseOwnOrigin(accept: AcceptPort | undefined, port: number): Res<true> {
  const H = APP_DEFAULTS.server;
  const own = [H.host, H.hostName, `[${APP_DEFAULTS.server.hostV6}]`].map(
    (name) => `http://${name}:${String(port)}`,
  );
  for (const host of accept?.resolve().hosts ?? []) {
    const origin = acceptedOrigin(host);
    if (origin !== undefined && own.includes(origin))
      return failWith('E_CLI_NET_OWN_ORIGIN', { host, port });
  }
  return ok(true);
}
