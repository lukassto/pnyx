import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHttpServer } from '../../src/adapters/server/app';
import type { EditHandlers, EditReply, RunningServer } from '@pnyx/app';

// A real HTTP client against the real server. The edit handlers are a recording stub: what they do
// with a request is tested in @pnyx/app, here only the routing, the checks and the status mapping.
interface Reply {
  status: number;
  text: string;
}
let dev: RunningServer;
let plain: RunningServer;
let root = '';
const seen: { call: string; input: unknown }[] = [];
let reply: EditReply = { status: 200, body: {} };
const edit: EditHandlers = {
  read: (query) => (seen.push({ call: 'read', input: query }), Promise.resolve(reply)),
  write: (body) => (seen.push({ call: 'write', input: body }), Promise.resolve(reply)),
  marks: (body) => (seen.push({ call: 'marks', input: body }), Promise.resolve(reply)),
};
const CSP =
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'sha256-abc'; connect-src 'none'\">";

function call(
  server: RunningServer,
  o: { path: string; method?: string; token?: string | null; body?: unknown; origin?: string },
): Promise<Reply> {
  const headers: Record<string, string> = { Host: `127.0.0.1:${server.port}` };
  if (o.token !== null) headers.Authorization = `Bearer ${o.token ?? server.token}`;
  if (o.body !== undefined) headers['Content-Type'] = 'application/json';
  if (o.origin !== undefined) headers.Origin = o.origin;
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port: server.port,
        path: o.path,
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
    req.end(o.body === undefined ? undefined : JSON.stringify(o.body));
  });
}
const post = (body: unknown, over: Partial<Parameters<typeof call>[1]> = {}) =>
  call(dev, { path: '/__pnyx/edit', method: 'POST', body, ...over });

beforeAll(async () => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-edit-')));
  mkdirSync(path.join(root, 'dist'));
  writeFileSync(
    path.join(root, 'dist', 'index.html'),
    `<html><head>${CSP}</head><body></body></html>`,
  );
  const scripts = { sync: 'SYNC_JS', edit: 'EDIT_JS' };
  const base = { dir: path.join(root, 'dist'), port: 0, lan: false, lanHosts: [], scripts };
  const a = await createHttpServer().start({ ...base, live: true, edit });
  const b = await createHttpServer().start({ ...base, live: false });
  if (!a.ok || !b.ok) throw new Error('no server');
  dev = a.value;
  plain = b.value;
});
afterAll(async () => {
  await dev.close();
  await plain.close();
});

describe('capabilities', () => {
  it('answers without a token and never returns the token', async () => {
    const r = await call(dev, { path: '/__pnyx/capabilities', token: null });
    expect(JSON.parse(r.text)).toEqual({
      edit: '/__pnyx/edit',
      marks: '/__pnyx/marks',
      layouts: null,
    });
    expect(r.text).not.toContain(dev.token);
  });
  it('tells the serve server has no editing', async () => {
    const r = await call(plain, { path: '/__pnyx/capabilities', token: null });
    expect(JSON.parse(r.text)).toMatchObject({ edit: null, marks: null });
    expect((await call(plain, { path: '/__pnyx/edit.js' })).status).toBe(404);
  });
});

describe('live script', () => {
  it('waits for the dirty attribute the speaker page sets, and offers a reload button', async () => {
    const js = (await call(dev, { path: '/__pnyx/live.js', token: null })).text;
    expect(js).toContain('data-pnx-dirty');
    expect(js).toContain('Updated from disk');
    expect(js).toContain('MutationObserver');
  });
});

describe('scripts and pages', () => {
  it('serves edit.js and sync.js, and adds the scripts to pages with a CSP that allows them', async () => {
    expect((await call(dev, { path: '/__pnyx/edit.js', token: null })).text).toBe('EDIT_JS');
    expect((await call(plain, { path: '/__pnyx/sync.js', token: null })).text).toBe('SYNC_JS');
    const page = (await call(dev, { path: '/index.html', token: null })).text;
    expect(page).toContain('<script src="/__pnyx/live.js"></script>');
    expect(page.indexOf('/__pnyx/sync.js')).toBeLessThan(page.indexOf('</head>'));
    expect(page).toContain(
      'script-src &#39;sha256-abc&#39; &#39;self&#39;; connect-src &#39;self&#39;',
    );
    const serve = (await call(plain, { path: '/index.html', token: null })).text;
    expect(serve).toContain('sync.js');
    expect(serve).not.toContain('live.js');
    expect(readFileSync(path.join(root, 'dist', 'index.html'), 'utf8')).toContain(
      "connect-src 'none'",
    );
  });
});

describe('edit endpoint', () => {
  it('needs the token, the origin of the server and JSON', async () => {
    expect((await post({}, { token: null })).status).toBe(401);
    expect((await post({}, { token: 'wrong' })).status).toBe(401);
    expect((await post({}, { origin: 'http://evil.test' })).status).toBe(403);
    const plainText = await new Promise<number>((resolve) => {
      const req = request(
        {
          host: '127.0.0.1',
          port: dev.port,
          path: '/__pnyx/edit',
          method: 'POST',
          headers: { Authorization: `Bearer ${dev.token}`, 'Content-Type': 'text/plain' },
        },
        (res) => resolve(res.statusCode ?? 0),
      );
      req.end('x');
    });
    expect(plainText).toBe(415);
  });
  it('passes the query of a read and the body of a write to the handlers', async () => {
    reply = { status: 200, body: { text: 'Say hello.', baseHash: 'h1' } };
    const read = await call(dev, { path: '/__pnyx/edit?slideId=opening&field=notes' });
    expect(JSON.parse(read.text)).toEqual({ text: 'Say hello.', baseHash: 'h1' });
    expect(seen.at(-1)).toEqual({ call: 'read', input: { slideId: 'opening', field: 'notes' } });
    const body = { slideId: 'opening', field: 'notes', baseHash: 'h1', patch: { text: 'Hi.' } };
    reply = { status: 200, body: { baseHash: 'h2' } };
    expect(JSON.parse((await post(body)).text)).toEqual({ baseHash: 'h2' });
    expect(seen.at(-1)).toEqual({ call: 'write', input: body });
  });
  it('sends the status and the errors of the handlers on unchanged', async () => {
    for (const status of [404, 409, 422]) {
      reply = { status, body: { errors: [{ code: 'E_TEST' }] } };
      const r = await post({ slideId: 'opening', field: 'notes', baseHash: null, patch: {} });
      expect(r.status).toBe(status);
      expect(JSON.parse(r.text)).toEqual({ errors: [{ code: 'E_TEST' }] });
    }
  });
});

describe('marks endpoint', () => {
  it('hands the posted file to the marks handler', async () => {
    reply = { status: 200, body: {} };
    const file = { v: 1, deck: 'abc', marks: [] };
    const r = await call(dev, { path: '/__pnyx/marks', method: 'POST', body: file });
    expect(r.status).toBe(200);
    expect(seen.at(-1)).toEqual({ call: 'marks', input: file });
    reply = { status: 400, body: { errors: [] } };
    expect(
      (await call(dev, { path: '/__pnyx/marks', method: 'POST', body: { v: 2 } })).status,
    ).toBe(400);
  });
});
