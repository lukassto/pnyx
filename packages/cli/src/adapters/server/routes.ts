// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IncomingMessage, ServerResponse } from 'node:http';
import { APP_DEFAULTS } from '@pnyx/app';
import type { FsPort, ServeOptions } from '@pnyx/app';
import type { Hub } from './hub';
import { openStream } from './hub';
import { LIVE_JS } from './pages';
import {
  BASE_HEADERS,
  bearer,
  hostAllowed,
  isLoopback,
  originAllowed,
  tokensEqual,
} from './security';
import type { Policy } from './security';
import { readBody, validCommand } from './command';
import { editRoute } from './edit-routes';
import { layoutRoute } from './layout-routes';
import { clickerData } from './clicker-data';
import { injectScripts, serveStatic } from './static';

const S = APP_DEFAULTS.server;
const P = S.paths;
const TEXT = 'text/plain; charset=utf-8';
const INTERNAL = '/__pnyx/';
const JSON_TYPE = 'application/json; charset=utf-8';

export interface RouteState {
  readonly files: FsPort;
  readonly token: string;
  readonly hub: Hub;
  readonly reload: Hub;
  readonly policy: Policy;
  readonly options: ServeOptions;
  readonly clicker: { html: string; csp: string };
}

/** The script served at a path, or undefined when the path is none of the script paths. */
function scriptFor(path: string, options: ServeOptions): string | undefined {
  if (path === P.live) return options.live ? LIVE_JS : '';
  if (path === P.sync) return options.scripts.sync;
  if (path === P.editScript && options.edit !== undefined) return options.scripts.edit;
  return undefined;
}

export function send(
  res: ServerResponse,
  status: number,
  type: string,
  body: string | Uint8Array,
  extra: Record<string, string> = {},
): void {
  res.writeHead(status, { ...BASE_HEADERS, 'Content-Type': type, ...extra });
  res.end(body);
}

interface Call {
  readonly req: IncomingMessage;
  readonly res: ServerResponse;
  readonly url: URL;
  readonly path: string;
  readonly method: string;
  readonly state: RouteState;
}

/** A route family answers and returns true, or returns false to let the next family look. */
type Family = (call: Call) => boolean | Promise<boolean>;

const reject = (
  res: ServerResponse,
  status: number,
  text: string,
  extra?: Record<string, string>,
) => {
  send(res, status, TEXT, text, extra);
  return true;
};

/** Host and Origin come first, so a rebinding or cross-site page learns nothing else about the server. */
const gate: Family = ({ req, res, state }) => {
  if (!hostAllowed(req.headers.host, state.policy)) return reject(res, 421, 'Misdirected request');
  if (!originAllowed(req.headers.origin, state.policy)) return reject(res, 403, 'Forbidden origin');
  return false;
};

const commandRoute: Family = async ({ req, res, path, method, state }) => {
  if (path !== P.command) return false;
  if (method !== 'POST') return reject(res, 405, 'Method not allowed', { Allow: 'POST' });
  if (!tokensEqual(bearer(req), state.token)) return reject(res, 401, 'Unauthorized');
  if (!(req.headers['content-type'] ?? '').startsWith('application/json'))
    return reject(res, 415, 'JSON only');
  const body = await readBody(req);
  if (body === undefined) return reject(res, 413, 'Too large');
  const command = validCommand(body);
  if (command === undefined) return reject(res, 400, 'Invalid command');
  state.hub.send({ name: 'message', data: command });
  res.writeHead(204, BASE_HEADERS);
  res.end();
  return true;
};

const capabilitiesRoute: Family = ({ res, path, method, state }) => {
  if (path !== P.capabilities || method !== 'GET') return false;
  // Capability booleans only. The token is never sent over HTTP: it reaches a page through the
  // URL fragment that the terminal printed, which a browser does not send to any server.
  const edit = state.options.edit !== undefined;
  const layouts = state.options.layouts !== undefined ? P.layouts : null;
  const body = { edit: edit ? P.edit : null, marks: edit ? P.marks : null, layouts };
  send(res, 200, JSON_TYPE, JSON.stringify(body));
  return true;
};

const editRoutes: Family = async ({ req, res, url, path, method, state }) => {
  if (state.options.edit === undefined) return false;
  const reply = await editRoute({
    req,
    path,
    query: url.searchParams,
    method,
    token: state.token,
    handlers: state.options.edit,
  });
  if (reply === undefined) return false;
  send(res, reply.status, JSON_TYPE, reply.body === null ? '' : JSON.stringify(reply.body));
  return true;
};

const layoutRoutes: Family = async ({ req, res, path, method, state }) => {
  if (state.options.layouts === undefined) return false;
  const reply = await layoutRoute({
    req,
    path,
    method,
    token: state.token,
    handlers: state.options.layouts,
  });
  if (reply === undefined) return false;
  send(res, reply.status, JSON_TYPE, JSON.stringify(reply.body));
  return true;
};

/** Only GET and HEAD reach the pages below. */
const methodGate: Family = ({ res, path, method }) => {
  if (method === 'GET' || method === 'HEAD') return false;
  // Internal paths that are not served here do not exist, whatever the method.
  if (path.startsWith(INTERNAL)) return reject(res, 404, 'Not found');
  return reject(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
};

const streamRoutes: Family = ({ req, res, url, path, state }) => {
  if (path === P.events) {
    if (!tokensEqual(url.searchParams.get('token') ?? bearer(req), state.token))
      return reject(res, 401, 'Unauthorized');
    openStream(res, BASE_HEADERS);
    state.hub.add(res);
    return true;
  }
  if (path !== P.reload) return false;
  if (!state.options.live) return reject(res, 404, 'Not found');
  openStream(res, BASE_HEADERS);
  state.reload.add(res);
  return true;
};

const scriptRoute: Family = ({ res, path, state }) => {
  const script = scriptFor(path, state.options);
  if (script === undefined) return false;
  send(res, 200, 'text/javascript; charset=utf-8', script);
  return true;
};

const clickerRoutes: Family = async ({ req, res, path, state }) => {
  if (path === P.clickerData) {
    if (!tokensEqual(bearer(req), state.token)) return reject(res, 401, 'Unauthorized');
    const reply = await clickerData(state.files);
    send(res, reply.status, JSON_TYPE, JSON.stringify(reply.body));
    return true;
  }
  if (path !== P.clicker) return false;
  send(res, 200, 'text/html; charset=utf-8', state.clicker.html, {
    'Content-Security-Policy': state.clicker.csp,
  });
  return true;
};

const staticRoute: Family = async ({ req, res, path, state }) => {
  if (path.startsWith(INTERNAL)) return reject(res, 404, 'Not found');
  if (path.endsWith(APP_DEFAULTS.files.notesPage) && !isLoopback(req.socket.remoteAddress))
    return reject(res, 403, 'Speaker notes are served to this machine only');
  const served = await serveStatic(state.files, path);
  const page = served.status === 200 && served.type.startsWith('text/html');
  const tags = state.options.live ? [P.live] : [];
  const body = page ? injectScripts(served.body, tags, [P.sync]) : served.body;
  send(res, served.status, served.type, body);
  return true;
};

/** Order matters: the gate first, the catch-all static files last. */
const FAMILIES: readonly Family[] = [
  gate,
  commandRoute,
  capabilitiesRoute,
  editRoutes,
  layoutRoutes,
  methodGate,
  streamRoutes,
  scriptRoute,
  clickerRoutes,
  staticRoute,
];

/** The request handler: the first route family that answers wins. */
export function createRoutes(state: RouteState) {
  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', S.parseBase);
    const call: Call = { req, res, url, path: url.pathname, method: req.method ?? 'GET', state };
    for (const family of FAMILIES) if (await family(call)) return;
  };
}
