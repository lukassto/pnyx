// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IncomingMessage } from 'node:http';
import { APP_DEFAULTS } from '@pnyx/app';
import type { EditHandlers, EditReply } from '@pnyx/app';
import { readBody } from './command';
import { bearer, tokensEqual } from './security';

const P = APP_DEFAULTS.server.paths;

const reply = (status: number, error: string): EditReply => ({ status, body: { error } });

export interface EditRequest {
  readonly req: IncomingMessage;
  readonly path: string;
  readonly query: URLSearchParams;
  readonly method: string;
  readonly token: string;
  readonly handlers: EditHandlers;
}

/**
 * The editing endpoints of the dev server: `GET /__pnyx/edit`, `POST /__pnyx/edit` and
 * `POST /__pnyx/marks`. Each needs the bearer token. Other paths return undefined, so the caller
 * carries on with its own routes.
 */
export async function editRoute({
  req,
  path,
  query,
  method,
  token,
  handlers,
}: EditRequest): Promise<EditReply | undefined> {
  if (path !== P.edit && path !== P.marks) return undefined;
  const allowed = path === P.edit ? ['GET', 'POST'] : ['POST'];
  if (!allowed.includes(method)) return reply(405, 'method');
  if (!tokensEqual(bearer(req), token)) return reply(401, 'unauthorized');
  if (method === 'GET') return handlers.read(Object.fromEntries(query));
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
  return path === P.edit ? handlers.write(body) : handlers.marks(body);
}
