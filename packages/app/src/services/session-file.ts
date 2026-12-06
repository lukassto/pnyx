// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok, parsePnyxFile, serializePnyxFile } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import type { Res } from '../errors';
import type { ServiceDeps } from '../ports';

export interface SessionInfo {
  readonly port: number;
  readonly token: string;
  readonly pid: number;
  readonly lan: boolean;
}

type Deps = Pick<ServiceDeps, 'fs' | 'system'>;

/**
 * Tells other tools on this machine where the running server is: `.pnyx/session.pnyx` with port,
 * token and process id, readable by the current user only. The MCP server uses it to move the live deck.
 * `serve` and `dev` write it after the start and remove it when they stop.
 */
export async function writeSession(deps: Deps, info: Omit<SessionInfo, 'pid'>): Promise<Res<void>> {
  const text = serializePnyxFile('session', { pid: deps.system.pid(), ...info });
  if (!text.ok) return fail(text.error);
  return deps.fs.writeText(APP_DEFAULTS.files.session, text.value, {
    mode: APP_DEFAULTS.sessionMode,
  });
}

export async function removeSession(deps: Pick<ServiceDeps, 'fs'>): Promise<void> {
  await deps.fs.remove(APP_DEFAULTS.files.session);
}

/** The recorded session when its process still runs, otherwise undefined (a leftover file). */
export async function readSession(deps: Deps): Promise<Res<SessionInfo | undefined>> {
  const text = await deps.fs.readText(APP_DEFAULTS.files.session);
  if (!text.ok) return ok(undefined);
  const parsed = parsePnyxFile(text.value);
  if (!parsed.ok || parsed.value.kind !== 'session') return ok(undefined);
  const info = parsed.value.payload as unknown as SessionInfo;
  return ok(deps.system.alive(info.pid) ? info : undefined);
}
