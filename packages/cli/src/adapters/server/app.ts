// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fail, ok } from '@pnyx/core';
import { APP_DEFAULTS, failWith, problem } from '@pnyx/app';
import type { FsPort, Res, RunningServer, ServeOptions, ServerPort } from '@pnyx/app';
import { createNodeFs } from '@pnyx/app/node';
import { createHub } from './hub';
import { clickerPage } from './clicker';
import { createRoutes, send } from './routes';
import { newToken } from './security';
import type { Policy } from './security';

const S = APP_DEFAULTS.server;
const TEXT = 'text/plain; charset=utf-8';

/** Starts the preview server over a folder. See docs/explanation/threat-model.md for the checks. */
export function createHttpServer(): ServerPort {
  return {
    async start(options: ServeOptions): Promise<Res<RunningServer>> {
      const files: FsPort = createNodeFs(options.dir);
      const token = newToken();
      const hub = createHub();
      const reload = createHub();
      let listening = 0;
      const policy: Policy = {
        port: () => listening,
        extraHosts: options.lan ? options.lanHosts : [],
      };
      const clicker = clickerPage();

      const handle = createRoutes({ files, token, hub, reload, policy, options, clicker });

      const server = createServer({ maxHeaderSize: S.maxHeaderBytes }, (req, res) => {
        handle(req, res).catch(() => {
          if (!res.headersSent) send(res, 500, TEXT, 'Server error');
          else res.end();
        });
      });
      server.requestTimeout = 30_000;
      server.headersTimeout = 10_000;
      const beat = setInterval(() => {
        hub.heartbeat();
        reload.heartbeat();
      }, S.heartbeatMs);
      beat.unref();
      const listen = await new Promise<Res<number>>((resolve) => {
        server.once('error', (error: NodeJS.ErrnoException) => {
          resolve(
            error.code === 'EADDRINUSE'
              ? failWith('E_CLI_SERVE_PORT_IN_USE', { port: options.port })
              : fail([problem('E_FS_IO', { path: String(options.port), detail: error.message })]),
          );
        });
        server.listen(options.port, options.lan ? S.lanHost : S.host, () => {
          resolve(ok((server.address() as AddressInfo).port));
        });
      });
      if (!listen.ok) {
        clearInterval(beat);
        return listen;
      }
      listening = listen.value;
      return ok({
        port: listening,
        token,
        broadcast: (event) => {
          reload.send({ name: event.name, data: JSON.stringify(event.payload) });
        },
        close: () =>
          new Promise<void>((resolve) => {
            clearInterval(beat);
            hub.closeAll();
            reload.closeAll();
            server.close(() => {
              resolve();
            });
            server.closeAllConnections();
          }),
      });
    },
  };
}
