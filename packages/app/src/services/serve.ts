// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { acceptedOrigin, ok } from '@pnyx/core';
import { SYNC_RUNTIME_JS, frameSourcesOf } from '@pnyx/render';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Res } from '../errors';
import { join } from '../paths';
import type { ServeDeps } from '../ports';
import { removeSession, writeSession } from './session-file';
import { refuseOwnOrigin } from './own-origin';
import { qrLines } from './qr-text';

const P = APP_DEFAULTS.server.paths;
/** The preset name of an origin, for the fix hint. */
const PRESET_OF: Readonly<Record<string, string>> = {
  [acceptedOrigin('youtube') ?? '']: 'youtube',
  [acceptedOrigin('vimeo') ?? '']: 'vimeo',
};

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

/**
 * A built deck carries the hosts it may frame in its policy, fixed at build time. Serving it with
 * hosts the owner does not accept now would widen the page beyond what was decided, so it stops.
 */
async function checkAccepted(deps: ServeDeps, dir: string): Promise<Res<true>> {
  const page = await deps.fs.readText(join(dir, APP_DEFAULTS.files.page));
  if (!page.ok) return page;
  const accepted = (deps.accept?.resolve().hosts ?? []).map(acceptedOrigin);
  const missing = frameSourcesOf(page.value).filter((origin) => !accepted.includes(origin));
  if (missing.length === 0) return ok(true);
  const presets = missing.map((origin) => PRESET_OF[origin] ?? origin).join(',');
  return failWith('E_CLI_SERVE_NET_NOT_ACCEPTED', {
    path: dir,
    hosts: missing.join(', '),
    presets,
  });
}

/** Serves a built folder until the signal aborts. The presenter and the phone clicker share one token. */
export async function serveService(
  deps: ServeDeps,
  input: ServeInput,
): Promise<Res<{ stopped: true }>> {
  if (!(await deps.fs.exists(join(input.dir, APP_DEFAULTS.files.page))))
    return failWith('E_CLI_SERVE_NO_BUILD', { path: input.dir });
  const own = refuseOwnOrigin(deps.accept, input.port);
  if (!own.ok) return own;
  const allowed = await checkAccepted(deps, input.dir);
  if (!allowed.ok) return allowed;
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
