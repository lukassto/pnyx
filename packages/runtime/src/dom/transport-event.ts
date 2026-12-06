// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { PageSession } from '../logic/session-types';
import type { Transport } from '../logic/transport';
import type { Env } from './env';

const isTransport = (x: unknown): x is Transport =>
  (x as Transport | null)?.name === 'server' && typeof (x as Transport).subscribe === 'function';

/**
 * The server transport is a separate script that only the pnyx servers add to a page. It hands its
 * transport over as the detail of a `pnyx:transport` event, so the static bundles carry no
 * network code. Only a transport of the right shape is taken, and only one.
 */
export function acceptServerTransport(env: Env, session: PageSession): void {
  let taken = false;
  env.doc.addEventListener(DEFAULTS.transportEvent, (e) => {
    const detail = (e as CustomEvent<unknown>).detail;
    if (taken || !isTransport(detail)) return;
    taken = true;
    session.attach(detail);
  });
}
