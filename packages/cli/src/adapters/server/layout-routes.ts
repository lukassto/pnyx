// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IncomingMessage } from 'node:http';
import { APP_DEFAULTS } from '@pnyx/app';
import type { EditReply, LayoutHandlers } from '@pnyx/app';
import { readBody } from './command';
import { bearer, isLoopback, tokensEqual } from './security';

const P = APP_DEFAULTS.server.paths;

const reply = (status: number, error: string): EditReply => ({ status, body: { error } });

export interface LayoutRequest {
  readonly req: IncomingMessage;
  readonly path: string;
  readonly method: string;
  readonly token: string;
  readonly handlers: LayoutHandlers;
}

/**
 * The presenter layout endpoint of the dev server: `GET /__pnyx/layouts` lists the files and
 * `POST /__pnyx/layouts` changes one. It needs the bearer token and, like the speaker page itself,
 * a client on this machine. The gate before it has checked the Host and the Origin. Other paths
 * return undefined, so the caller carries on with its own routes.
 */
export async function layoutRoute({
  req,
  path,
  method,
  token,
  handlers,
}: LayoutRequest): Promise<EditReply | undefined> {
  if (path !== P.layouts) return undefined;
  if (method !== 'GET' && method !== 'POST') return reply(405, 'method');
  if (!isLoopback(req.socket.remoteAddress)) return reply(403, 'this machine only');
  if (!tokensEqual(bearer(req), token)) return reply(401, 'unauthorized');
  if (method === 'GET') return handlers.list();
  if (!(req.headers['content-type'] ?? '').startsWith('application/json'))
    return reply(415, 'json only');
  const text = await readBody(req);
  if (text === undefined) return reply(413, 'too large');
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return reply(400, 'invalid json');
  }
  return handlers.change(body);
}
