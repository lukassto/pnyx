// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { SYNC_RUNTIME_JS } from '@pnyx/render';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Res } from '../errors';
import { join } from '../paths';
import type { ServeDeps } from '../ports';
import { removeSession, writeSession } from './session-file';
import { qrLines } from './qr-text';

const P = APP_DEFAULTS.server.paths;

export interface ServeInfo {
  readonly deckUrl: string;
  readonly presenterUrl: string;
  readonly clickerUrl: string | undefined;
  readonly qr: readonly string[];
  readonly lan: boolean;
  readonly port: number;
}

export interface ServeInput {
  /** Folder with the built deck. */
  readonly dir: string;
  readonly port: number;
  readonly lan: boolean;
  readonly announce: (info: ServeInfo) => void;
  readonly signal: AbortSignal;
}

export const untilAborted = (signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    if (signal.aborted) resolve();
    else
      signal.addEventListener(
        'abort',
        () => {
          resolve();
        },
        { once: true },
      );
  });

export function infoFor(
  deps: ServeDeps,
  port: number,
  token: string,
  lan: boolean,
  host: string = APP_DEFAULTS.server.host,
): ServeInfo {
  const local = `http://${host}:${port}`;
  const lanHost = lan ? deps.network.lanAddresses()[0] : undefined;
  const clickerUrl =
    lanHost === undefined ? undefined : `http://${lanHost}:${port}${P.clicker}#token=${token}`;
  // The token travels in the fragment: a browser never sends it to a server, and no HTTP answer holds it.
  const fragment = `#token=${token}`;
  return {
    deckUrl: `${local}/${APP_DEFAULTS.files.page}${fragment}`,
    presenterUrl: `${local}/${APP_DEFAULTS.files.notesPage}${fragment}`,
    clickerUrl,
    qr: clickerUrl === undefined ? [] : (qrLines(clickerUrl) ?? []),
    lan,
    port,
  };
}

/** Serves a built folder until the signal aborts. The presenter and the phone clicker share one token. */
export async function serveService(
  deps: ServeDeps,
  input: ServeInput,
): Promise<Res<{ stopped: true }>> {
  if (!(await deps.fs.exists(join(input.dir, APP_DEFAULTS.files.page))))
    return failWith('E_CLI_SERVE_NO_BUILD', { path: input.dir });
  const abs = await deps.fs.absolute(input.dir);
  if (!abs.ok) return abs;
  const started = await deps.server.start({
    dir: abs.value,
    port: input.port,
    lan: input.lan,
    lanHosts: input.lan ? deps.network.lanAddresses() : [],
    live: false,
    scripts: { sync: SYNC_RUNTIME_JS, edit: '' },
  });
  if (!started.ok) return started;
  input.announce(infoFor(deps, started.value.port, started.value.token, input.lan));
  await writeSession(deps, {
    port: started.value.port,
    token: started.value.token,
    lan: input.lan,
  });
  await untilAborted(input.signal);
  await removeSession(deps);
  await started.value.close();
  return ok({ stopped: true });
}
