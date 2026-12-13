import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHttpServer } from '../../src/adapters/server/app';
import type { EditReply, LayoutHandlers, RunningServer } from '@pnyx/app';

// A real HTTP client against the real server. The layout handlers are a recording stub: what they
// do with a request is tested in @pnyx/app, here only the routing, the checks and the status.
let dev: RunningServer;
const seen: { call: string; input: unknown }[] = [];
const reply: EditReply = { status: 200, body: { ok: 1 } };
const layouts: LayoutHandlers = {
  list: () => (seen.push({ call: 'list', input: null }), Promise.resolve(reply)),
  change: (body) => (seen.push({ call: 'change', input: body }), Promise.resolve(reply)),
};

interface Call {
  path?: string;
  method?: string;
  token?: string | null;
  body?: string;
  type?: string;
  origin?: string;
  host?: string;
}

function call(o: Call): Promise<{ status: number; text: string }> {
  const headers: Record<string, string> = { Host: o.host ?? `127.0.0.1:${dev.port}` };
  if (o.token !== null) headers.Authorization = `Bearer ${o.token ?? dev.token}`;
  if (o.body !== undefined) headers['Content-Type'] = o.type ?? 'application/json';
  if (o.origin !== undefined) headers.Origin = o.origin;
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port: dev.port,
        path: o.path ?? '/__pnyx/layouts',
        method: o.method ?? 'GET',
        headers,
      },
      (res) => {
        let text = '';
        res.on('data', (c: Buffer) => (text += c.toString()));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, text }));
      },
    );
    req.on('error', reject);
    req.end(o.body);
  });
}

beforeAll(async () => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-layouts-')));
  mkdirSync(path.join(root, 'dist'));
  writeFileSync(path.join(root, 'dist', 'index.html'), '<html><body></body></html>');
  const started = await createHttpServer().start({
    dir: path.join(root, 'dist'),
    port: 0,
    lan: false,
    lanHosts: [],
    live: true,
    scripts: { sync: 'S', edit: 'E' },
    layouts,
  });
  if (!started.ok) throw new Error('no server');
  dev = started.value;
});
afterAll(async () => {
  await dev.close();
});

describe('presenter layout endpoint', () => {
  it('is announced in the capabilities', async () => {
    const r = await call({ path: '/__pnyx/capabilities', token: null });
    expect(JSON.parse(r.text)).toMatchObject({ layouts: '/__pnyx/layouts' });
  });
  it('lists and changes with the token', async () => {
    seen.length = 0;
    expect((await call({})).status).toBe(200);
    const body = JSON.stringify({ op: 'delete', scope: 'user', file: 'a.pnyx' });
    expect((await call({ method: 'POST', body })).status).toBe(200);
    expect(seen).toEqual([
      { call: 'list', input: null },
      { call: 'change', input: { op: 'delete', scope: 'user', file: 'a.pnyx' } },
    ]);
  });
  it('refuses a missing token, another site, another host, other methods and bad bodies', async () => {
    seen.length = 0;
    expect((await call({ token: null })).status).toBe(401);
    expect((await call({ token: 'wrong' })).status).toBe(401);
    expect((await call({ origin: 'http://evil.example' })).status).toBe(403);
    expect((await call({ host: 'evil.example' })).status).toBe(421);
    expect((await call({ method: 'DELETE' })).status).toBe(405);
    expect((await call({ method: 'POST', body: '{', type: 'application/json' })).status).toBe(400);
    expect((await call({ method: 'POST', body: '{}', type: 'text/plain' })).status).toBe(415);
    const big = JSON.stringify({ pad: 'x'.repeat(70_000) });
    expect((await call({ method: 'POST', body: big })).status).toBe(413);
    expect(seen).toEqual([]);
  });
});
