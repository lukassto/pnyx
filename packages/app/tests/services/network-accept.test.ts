import { describe, expect, it } from 'vitest';
import { buildService } from '../../src/services/build';
import { createAccept } from '../../src/services/accept';
import { serveService } from '../../src/services/serve';
import { ok } from '@pnyx/core';
import type { ServerPort } from '../../src/ports';
import { makeDeps } from '../../src/testing/deps';
import { textOf as maybeTextOf } from '../../src/testing/memory-fs';

const DECK = `---
title: Test deck
lang: en
---

::: video
id: recording
youtube: a1B2c3D4ecQ
poster: poster.png
:::

Notes:
Say it.
`;
const PNG = (() => {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, 2400);
  view.setUint32(20, 1350);
  return bytes;
})();
const files = { 'deck.md': DECK, 'poster.png': PNG };
const server: ServerPort = {
  start: () =>
    Promise.resolve(
      ok({ port: 4000, token: 'tok', broadcast: () => undefined, close: () => Promise.resolve() }),
    ),
};
const input = { deck: 'deck.md', output: 'dist', singleFile: false, lint: false } as const;
const textOf = (fs: Parameters<typeof maybeTextOf>[0], path: string): string =>
  maybeTextOf(fs, path) ?? '';
const csp = (html: string): string =>
  /Content-Security-Policy" content="([^"]*)"/.exec(html)?.[1] ?? '';

describe('building with an accepted host', () => {
  it('shows a link and warns when nothing was accepted', async () => {
    const { deps, fs } = makeDeps(files);
    const r = await buildService(deps, input);
    expect(r.ok && r.value.warnings.map((w) => w.code)).toContain('E_TRUST_NET_NOT_ACCEPTED');
    expect(r.ok && r.value.network).toEqual({
      accepted: [],
      unused: [],
      blocked: ['https://www.youtube-nocookie.com'],
    });
    expect(csp(textOf(fs, 'dist/index.html'))).not.toContain('frame-src');
  });

  it('widens the policy for the accepted host only and reports it', async () => {
    const { deps, fs } = makeDeps(files, { accept: createAccept(['youtube', 'vimeo']) });
    const r = await buildService(deps, input);
    expect(r.ok && r.value.network).toEqual({
      accepted: ['https://www.youtube-nocookie.com'],
      unused: ['https://player.vimeo.com'],
      blocked: [],
    });
    expect(r.ok && r.value.warnings.map((w) => w.code)).toEqual(
      expect.arrayContaining(['E_TRUST_NET_ACCEPTED', 'E_TRUST_NET_UNUSED']),
    );
    expect(csp(textOf(fs, 'dist/index.html'))).toContain(
      'frame-src https://www.youtube-nocookie.com;',
    );
    expect(csp(textOf(fs, 'dist/notes.html'))).not.toContain('frame-src');
  });

  it('fails with E_TRUST_NET_HOST_INVALID before writing anything', async () => {
    const { deps, fs } = makeDeps(files, { accept: createAccept(['*']) });
    const r = await buildService(deps, input);
    expect(!r.ok && r.error.map((e) => e.code)).toContain('E_TRUST_NET_HOST_INVALID');
    expect(fs.files.has('dist/index.html')).toBe(false);
  });

  it('cannot be granted by the deck: a network key in the deck is an error', async () => {
    const deck = DECK.replace('lang: en', 'lang: en\nnetwork:\n  accept: [youtube]');
    const { deps } = makeDeps({ ...files, 'deck.md': deck }, { accept: createAccept([]) });
    const r = await buildService(deps, input);
    expect(!r.ok && r.error[0]?.code).toBe('E_SCHEMA_UNKNOWN_FIELD');
  });

  it('reads the posters and the video files of the slides from the deck folder', async () => {
    const { deps } = makeDeps({ 'deck.md': DECK, 'poster.png': PNG });
    const missing = makeDeps({ 'deck.md': DECK });
    expect((await buildService(deps, input)).ok).toBe(true);
    const r = await buildService(missing.deps, input);
    expect(!r.ok && r.error.map((e) => e.code)).toContain('E_RENDER_IMAGE_MISSING');
  });

  it('names a missing video file as a video', async () => {
    const deck = DECK.replace('youtube: a1B2c3D4ecQ', 'src: media/clip.mp4');
    const { deps } = makeDeps({ 'deck.md': deck, 'poster.png': PNG });
    const r = await buildService(deps, input);
    expect(!r.ok && r.error.map((e) => [e.code, e.slide])).toContainEqual([
      'E_RENDER_VIDEO_MISSING',
      1,
    ]);
  });
});

describe('a project config that tried to accept an origin', () => {
  it('warns with the file and the entry, once per entry', async () => {
    const accept = createAccept(['youtube'], {
      sources: { youtube: 'the project config pnyx.config.yaml' },
      ignored: [{ host: 'https://evil.example', file: 'pnyx.config.yaml' }],
    });
    const { deps } = makeDeps(files, { accept });
    const r = await buildService(deps, input);
    const warn = r.ok
      ? r.value.warnings.filter((w) => w.code === 'E_TRUST_NET_CONFIG_IGNORED')
      : [];
    expect(warn).toHaveLength(1);
    expect(warn[0]?.message).toContain('https://evil.example');
    expect(warn[0]?.message).toContain('pnyx.config.yaml');
    expect(warn[0]?.fix).toContain('--accept-network https://evil.example');
  });

  it('names the source in the accepted notice', async () => {
    const accept = createAccept(['youtube'], {
      sources: { youtube: 'the project config pnyx.config.yaml' },
    });
    const { deps } = makeDeps(files, { accept });
    const r = await buildService(deps, input);
    const note = r.ok ? r.value.warnings.find((w) => w.code === 'E_TRUST_NET_ACCEPTED') : undefined;
    expect(note?.message).toContain('(from the project config pnyx.config.yaml)');
  });
});

describe('the address of the server itself', () => {
  it('cannot be accepted by serve or dev', async () => {
    const accept = createAccept(['http://localhost:4000', 'https://example.org']);
    const bare = makeDeps({ 'dist/index.html': '<html></html>' }, { accept, server });
    const abort = new AbortController();
    const r = await serveService(bare.deps, {
      dir: 'dist',
      port: 4000,
      lan: false,
      announce: () => abort.abort(),
      signal: abort.signal,
    });
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_NET_OWN_ORIGIN');
    for (const own of ['http://127.0.0.1:4000', 'http://[::1]:4000']) {
      const again = makeDeps(
        { 'dist/index.html': '<html></html>' },
        { accept: createAccept([own]), server },
      );
      const out = await serveService(again.deps, {
        dir: 'dist',
        port: 4000,
        lan: false,
        announce: () => undefined,
        signal: abort.signal,
      });
      expect(!out.ok && out.error[0]?.code, own).toBe('E_CLI_NET_OWN_ORIGIN');
    }
  });

  it('is fine on another port', async () => {
    const accept = createAccept(['http://localhost:5173']);
    const { deps } = makeDeps({ 'dist/index.html': '<html></html>' }, { accept, server });
    const abort = new AbortController();
    const r = await serveService(deps, {
      dir: 'dist',
      port: 4000,
      lan: false,
      announce: () => abort.abort(),
      signal: abort.signal,
    });
    expect(r.ok).toBe(true);
  });
});

describe('serving a built deck', () => {
  const serve = (deps: Parameters<typeof serveService>[0]) => {
    const abort = new AbortController();
    return serveService(deps, {
      dir: 'dist',
      port: 4000,
      lan: false,
      announce: () => abort.abort(),
      signal: abort.signal,
    });
  };

  it('stops when the build can frame a host that is not accepted now', async () => {
    const built = makeDeps(files, { accept: createAccept(['youtube']) });
    await buildService(built.deps, input);
    const bare = makeDeps({ 'dist/index.html': textOf(built.fs, 'dist/index.html') });
    const r = await serve(bare.deps);
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_SERVE_NET_NOT_ACCEPTED');
    expect(!r.ok && r.error[0]?.fix).toContain('--accept-network youtube');
  });

  it('serves the same build once the owner accepts the host', async () => {
    const built = makeDeps(files, { accept: createAccept(['youtube']) });
    await buildService(built.deps, input);
    const again = makeDeps(
      { 'dist/index.html': textOf(built.fs, 'dist/index.html') },
      { accept: createAccept(['youtube']), server },
    );
    expect((await serve(again.deps)).ok).toBe(true);
  });

  it('serves a build without frames with no accept at all', async () => {
    const plain = makeDeps({ 'dist/index.html': '<html></html>' }, { server });
    expect((await serve(plain.deps)).ok).toBe(true);
  });
});
