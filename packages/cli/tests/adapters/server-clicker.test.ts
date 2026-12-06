import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHttpServer } from '../../src/adapters/server/app';
import type { RunningServer } from '@pnyx/app';

const DATA = {
  deckId: 'abc',
  title: 'T',
  durationSec: 60,
  slides: [
    {
      id: 's1',
      title: 'One',
      steps: 2,
      notesText: 'Say it.',
      timingSec: 30,
      notesHtml: '<p>x</p>',
    },
  ],
};
let server: RunningServer;
beforeAll(async () => {
  const dir = path.join(mkdtempSync(path.join(tmpdir(), 'pnyx-clk-')), 'dist');
  mkdirSync(dir);
  writeFileSync(
    path.join(dir, 'index.html'),
    `<body><script type="application/json" id="pnx-data">${JSON.stringify(DATA)}</script></body>`,
  );
  const r = await createHttpServer().start({
    dir,
    port: 0,
    lan: false,
    lanHosts: [],
    live: false,
    scripts: { sync: '', edit: '' },
  });
  if (!r.ok) throw new Error('no server');
  server = r.value;
});
afterAll(() => server.close());

const get = (p: string, token?: string): Promise<{ status: number; text: string; csp: string }> =>
  new Promise((resolve, reject) => {
    const headers: Record<string, string> = { Host: `127.0.0.1:${server.port}` };
    if (token !== undefined) headers.Authorization = `Bearer ${token}`;
    request({ host: '127.0.0.1', port: server.port, path: p, headers }, (res) => {
      let text = '';
      res.on('data', (c: Buffer) => (text += c.toString()));
      res.on('end', () =>
        resolve({
          status: res.statusCode ?? 0,
          text,
          csp: String(res.headers['content-security-policy']),
        }),
      );
    })
      .on('error', reject)
      .end();
  });

describe('phone clicker', () => {
  it('is a page with a CSP by hash, big buttons, notes and no inline handlers', async () => {
    const r = await get('/__pnyx/clicker');
    expect(r.status).toBe(200);
    expect(r.csp).toMatch(
      /script-src 'sha256-[^']+'; style-src 'sha256-[^']+'; connect-src 'self'/,
    );
    for (const id of ['prev', 'next', 'black', 'notes', 'toast', 'info', 'next-title', 'pace'])
      expect(r.text).toContain(`id="${id}"`);
    expect(r.text).toContain('wakeLock');
    expect(r.text).not.toMatch(/ on[a-z]+=/);
  });
  it('gets the notes and steps of the deck only with the token', async () => {
    expect((await get('/__pnyx/clicker-data')).status).toBe(401);
    const r = await get('/__pnyx/clicker-data', server.token);
    expect(JSON.parse(r.text)).toEqual({
      deckId: 'abc',
      title: 'T',
      durationSec: 60,
      slides: [{ id: 's1', title: 'One', steps: 2, notesText: 'Say it.', timingSec: 30 }],
    });
  });
});
