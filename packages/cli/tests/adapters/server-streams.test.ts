import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHttpServer } from '../../src/adapters/server/app';
import type { RunningServer } from '@pnyx/app';

const SCRIPTS = { sync: 'SYNC_JS', edit: 'EDIT_JS' };
let server: RunningServer;
beforeAll(async () => {
  const dir = path.join(mkdtempSync(path.join(tmpdir(), 'pnyx-sse-')), 'dist');
  mkdirSync(dir);
  writeFileSync(path.join(dir, 'index.html'), '<body></body>');
  const r = await createHttpServer().start({
    dir,
    port: 0,
    lan: false,
    lanHosts: [],
    live: true,
    scripts: SCRIPTS,
  });
  if (!r.ok) throw new Error('no server');
  server = r.value;
});
afterAll(() => server.close());

interface Stream {
  /** Resolves when the text received so far contains `until`. */
  until(until: string): Promise<string>;
  close(): void;
}

function open(pathname: string, headers: Record<string, string> = {}): Promise<Stream> {
  return new Promise((resolve, reject) => {
    let text = '';
    const waiters: { until: string; done: (t: string) => void }[] = [];
    const flush = (): void => {
      for (const w of waiters.filter((x) => text.includes(x.until))) {
        waiters.splice(waiters.indexOf(w), 1);
        w.done(text);
      }
    };
    const req = request(
      {
        host: '127.0.0.1',
        port: server.port,
        path: pathname,
        headers: { Host: `127.0.0.1:${server.port}`, ...headers },
      },
      (res) => {
        res.on('data', (c: Buffer) => {
          text += c.toString();
          flush();
        });
        resolve({
          until: (until) =>
            new Promise((done) => {
              waiters.push({ until, done });
              flush();
            }),
          close: () => req.destroy(),
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
}

function post(body: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port: server.port,
        path: '/__pnyx/command',
        method: 'POST',
        headers: {
          Host: `127.0.0.1:${server.port}`,
          'Content-Type': 'application/json',
          Authorization: `Bearer ${server.token}`,
        },
      },
      (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      },
    );
    req.on('error', reject);
    req.end(body);
  });
}

describe('server-sent events', () => {
  it('relays a command to a subscriber with the token', async () => {
    const stream = await open('/__pnyx/events', { Authorization: `Bearer ${server.token}` });
    await stream.until('retry: 2000');
    expect(await post('{"cmd":"next"}')).toBe(204);
    expect(await stream.until('data: {"cmd":"next"}')).toContain('event: message');
    stream.close();
  });

  it('accepts the token in the query for EventSource clients', async () => {
    const stream = await open(`/__pnyx/events?token=${server.token}`);
    await stream.until('retry: 2000');
    stream.close();
  });

  it('pushes reload and toast events to dev pages without a token', async () => {
    const stream = await open('/__pnyx/reload');
    await stream.until('retry: 2000');
    server.broadcast({ name: 'toast', payload: { text: 'Build failed', bad: true } });
    const text = await stream.until('Build failed');
    expect(text).toContain('event: toast');
    expect(text).toContain('"bad":true');
    stream.close();
  });
});
