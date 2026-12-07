import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import type { IncomingHttpHeaders } from 'node:http';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHttpServer } from '../../src/adapters/server/app';
import { newToken, tokensEqual } from '../../src/adapters/server/security';
import type { RunningServer } from '@pnyx/app';

interface Reply {
  status: number;
  body: string;
  headers: IncomingHttpHeaders;
}

function http(
  port: number,
  o: {
    path: string;
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    host?: string;
  },
): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port,
        path: o.path,
        method: o.method ?? 'GET',
        headers: { Host: o.host ?? `127.0.0.1:${port}`, ...o.headers },
      },
      (res) => {
        let body = '';
        res.on('data', (c: Buffer) => (body += c.toString()));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body, headers: res.headers }));
      },
    );
    req.on('error', reject);
    req.end(o.body);
  });
}

const SCRIPTS = { sync: 'SYNC_JS', edit: 'EDIT_JS' };
let dir = '';
let live: RunningServer;
let plain: RunningServer;
let port = 0;

async function boot(opts: { live: boolean; lan?: boolean }): Promise<RunningServer> {
  const r = await createHttpServer().start({
    dir,
    port: 0,
    lan: opts.lan ?? false,
    lanHosts: [],
    live: opts.live,
    scripts: SCRIPTS,
  });
  if (!r.ok) throw new Error('server did not start');
  return r.value;
}

let linked = true;
beforeAll(async () => {
  const base = mkdtempSync(path.join(tmpdir(), 'pnyx-srv-'));
  dir = path.join(base, 'dist');
  mkdirSync(dir);
  writeFileSync(path.join(dir, 'index.html'), '<html><body>deck</body></html>');
  writeFileSync(path.join(dir, 'notes.html'), '<html><body>notes</body></html>');
  writeFileSync(path.join(base, 'secret.html'), 'secret');
  try {
    symlinkSync(path.join(base, 'secret.html'), path.join(dir, 'leak.html'));
  } catch (error) {
    // Windows without developer mode or admin rights refuses to create a symlink.
    if ((error as NodeJS.ErrnoException).code !== 'EPERM') throw error;
    linked = false;
  }
  live = await boot({ live: true });
  plain = await boot({ live: false });
  port = plain.port;
});
afterAll(async () => {
  await live.close();
  await plain.close();
});

describe('static files', () => {
  it('serves the deck with safe headers and no CORS header', async () => {
    const r = await http(plain.port, { path: '/' });
    expect(r.status).toBe(200);
    expect(r.body).toContain('deck');
    expect(r.headers['x-content-type-options']).toBe('nosniff');
    expect(r.headers['access-control-allow-origin']).toBeUndefined();
  });
  it('injects the live script only in dev', async () => {
    expect((await http(live.port, { path: '/' })).body).toContain('/__pnyx/live.js');
    expect((await http(plain.port, { path: '/' })).body).not.toContain('/__pnyx/live.js');
  });
  it.each([
    '/../secret.html',
    '/%2e%2e/secret.html',
    '/%2e%2e%2fsecret.html',
    '/a/../../secret.html',
    '/..%5csecret.html',
    '/%00.html',
    '/%zz',
  ])('refuses traversal %s', async (p) => {
    const r = await http(plain.port, { path: p });
    expect([400, 403, 404]).toContain(r.status);
    expect(r.body).not.toContain('secret');
  });
  it('refuses a symlink that leaves the folder', async (ctx) => {
    if (!linked) ctx.skip();
    const r = await http(plain.port, { path: '/leak.html' });
    expect(r.status).toBe(403);
    expect(r.body).not.toContain('secret');
  });
  it('only serves known file types', async () => {
    expect((await http(plain.port, { path: '/index.html.bak' })).status).toBe(404);
  });
  it('allows GET and HEAD only', async () => {
    expect((await http(plain.port, { path: '/', method: 'DELETE' })).status).toBe(405);
    expect((await http(plain.port, { path: '/', method: 'PUT', body: 'x' })).status).toBe(405);
  });
});

describe('host and origin checks', () => {
  it.each([
    'evil.example:80',
    `evil.example:0`,
    'localhost',
    '127.0.0.1',
    '127.0.0.1:1',
    '0.0.0.0:4173',
  ])('refuses Host %s', async (host) => {
    const r = await http(plain.port, { path: '/', host });
    expect(r.status).toBe(421);
  });
  it('accepts localhost and 127.0.0.1 with the real port', async () => {
    expect((await http(plain.port, { path: '/', host: `localhost:${plain.port}` })).status).toBe(
      200,
    );
    expect((await http(plain.port, { path: '/', host: `[::1]:${plain.port}` })).status).toBe(200);
  });
  it('refuses a foreign or null Origin', async () => {
    for (const origin of ['http://evil.example', 'null', `http://evil.example:${port}`]) {
      const r = await http(plain.port, { path: '/', headers: { Origin: origin } });
      expect(r.status).toBe(403);
    }
    const same = await http(plain.port, {
      path: '/',
      headers: { Origin: `http://127.0.0.1:${plain.port}` },
    });
    expect(same.status).toBe(200);
  });
});

describe('command endpoint', () => {
  const post = (
    s: RunningServer,
    o: { token?: string; type?: string; body?: string; origin?: string },
  ) =>
    http(s.port, {
      path: '/__pnyx/command',
      method: 'POST',
      headers: {
        'Content-Type': o.type ?? 'application/json',
        ...(o.token === undefined ? {} : { Authorization: `Bearer ${o.token}` }),
        ...(o.origin === undefined ? {} : { Origin: o.origin }),
      },
      body: o.body ?? '{"cmd":"next"}',
    });

  it('needs the token', async () => {
    expect((await post(plain, {})).status).toBe(401);
    expect((await post(plain, { token: 'wrong' })).status).toBe(401);
    expect((await post(plain, { token: plain.token.slice(0, -1) })).status).toBe(401);
    expect((await post(plain, { token: live.token })).status).toBe(401);
  });
  it('accepts a valid command and rejects bad ones', async () => {
    expect((await post(plain, { token: plain.token })).status).toBe(204);
    expect((await post(plain, { token: plain.token, type: 'text/plain' })).status).toBe(415);
    expect((await post(plain, { token: plain.token, body: 'not json' })).status).toBe(400);
    expect((await post(plain, { token: plain.token, body: '[1]' })).status).toBe(400);
    expect((await post(plain, { token: plain.token, body: '{"cmd":"Bad Name!"}' })).status).toBe(
      400,
    );
  });
  it('caps the body size', async () => {
    const big = JSON.stringify({ cmd: 'next', pad: 'x'.repeat(70_000) });
    expect((await post(plain, { token: plain.token, body: big })).status).toBe(413);
  });
  it('refuses a cross-origin page even with the token', async () => {
    expect((await post(plain, { token: plain.token, origin: 'http://evil.example' })).status).toBe(
      403,
    );
  });
  it('only takes POST and keeps the token out of the query', async () => {
    expect((await http(plain.port, { path: '/__pnyx/command' })).status).toBe(405);
    expect((await http(plain.port, { path: `/__pnyx/events?token=nope` })).status).toBe(401);
    expect((await http(plain.port, { path: '/__pnyx/events' })).status).toBe(401);
  });
});

describe('pages and streams', () => {
  it('serves the clicker with a CSP that hashes its script', async () => {
    const r = await http(plain.port, { path: '/__pnyx/clicker' });
    expect(r.status).toBe(200);
    expect(r.headers['content-security-policy']).toMatch(/script-src 'sha256-[A-Za-z0-9+/=]+'/);
    expect(r.headers['content-security-policy']).not.toContain('unsafe-inline');
    expect(r.body).not.toContain('onclick');
  });
  it('has no reload stream outside dev', async () => {
    expect((await http(plain.port, { path: '/__pnyx/reload' })).status).toBe(404);
  });
  it('does not serve unknown internal paths', async () => {
    expect((await http(plain.port, { path: '/__pnyx/other' })).status).toBe(404);
  });
});

describe('tokens', () => {
  it('compares in constant time over hashed values', () => {
    const t = newToken();
    expect(tokensEqual(t, t)).toBe(true);
    expect(tokensEqual(`${t}x`, t)).toBe(false);
    expect(tokensEqual(undefined, t)).toBe(false);
    expect(newToken()).not.toBe(t);
    expect(t.length).toBeGreaterThanOrEqual(32);
  });
});

describe('port in use', () => {
  it('returns an error value', async () => {
    const r = await createHttpServer().start({
      dir,
      port: plain.port,
      lan: false,
      lanHosts: [],
      live: false,
      scripts: SCRIPTS,
    });
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_SERVE_PORT_IN_USE');
  });
});
