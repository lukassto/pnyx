// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ServerResponse } from 'node:http';

export interface HubEvent {
  readonly name: string;
  readonly data: string;
}

/** Fan-out of server-sent events. A closed client removes itself. */
export function createHub() {
  const clients = new Set<ServerResponse>();
  return {
    size: () => clients.size,
    add(res: ServerResponse): void {
      clients.add(res);
      res.on('close', () => clients.delete(res));
    },
    send(event: HubEvent): void {
      const frame = `event: ${event.name}\ndata: ${event.data.replace(/\n/g, '\ndata: ')}\n\n`;
      for (const res of clients) res.write(frame);
    },
    heartbeat(): void {
      for (const res of clients) res.write(': ping\n\n');
    },
    closeAll(): void {
      for (const res of clients) res.end();
      clients.clear();
    },
  };
}

export type Hub = ReturnType<typeof createHub>;

export function openStream(res: ServerResponse, headers: Readonly<Record<string, string>>): void {
  res.writeHead(200, {
    ...headers,
    'Content-Type': 'text/event-stream; charset=utf-8',
    Connection: 'keep-alive',
  });
  res.write('retry: 2000\n\n');
}
