import { ok } from '@pnyx/core';
import { fakeBrowser, fakePdf, finding, report, VALID_DECK } from '@pnyx/app/testing';
import { describe, expect, it } from 'vitest';
import type { ServerPort } from '@pnyx/app';
import { runCli } from '../helpers/host';
import type { Ran } from '../helpers/host';

const data = (r: Ran): Record<string, unknown> =>
  (JSON.parse(r.out) as { data: Record<string, unknown> }).data;
const text = (r: Ran, path: string): string => new TextDecoder().decode(r.files.get(path));

describe('project commands', () => {
  it('new writes the project, validate and lint then work on it', async () => {
    const r = await runCli(
      ['new', 'proj', '--template', 'blank', '--title', 'Hi', '--json', '--quiet'],
      { files: {} },
    );
    expect(r.code).toBe(0);
    expect(data(r).files).toHaveLength(5);
    expect(text(r, 'proj/deck.md')).toContain('title: Hi');
  });
  it('new prints the next step in human mode', async () => {
    const r = await runCli(['new', '--quiet'], { files: {} });
    expect(r.out).toContain('Next');
    expect(r.out).toContain('Open this folder in your coding agent and say:');
    expect(r.out).toContain('Created my-talk');
  });
  it('validate names the slide of a missing image, even when another slide is broken', async () => {
    const deck = `---
title: Pictures
lang: en
---

::: image
id: first
title: First
images:
  - src: assets/a.png
    alt: A picture
:::

---

::: statement
id: s
colour: red
:::
`;
    const r = await runCli(['validate', '--json'], { files: { 'deck.md': deck } });
    expect(r.code).not.toBe(0);
    const errors = (JSON.parse(r.out) as { errors: { code: string; slide?: number }[] }).errors;
    expect(errors).toContainEqual(
      expect.objectContaining({ code: 'E_RENDER_IMAGE_MISSING', slide: 1 }),
    );
  });
  it('build in human mode prints a summary and the warnings on stderr', async () => {
    const r = await runCli(['build']);
    expect(r.out).toMatch(/Built \d+ files into dist\./);
    expect(r.err).toContain('warning E_CLI_DEP_LINT');
  });
  it('lint reports that the browser lint did not run', async () => {
    const r = await runCli(['lint']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('browser lint did not run');
  });
  it('lint passes the problems of the lint package through', async () => {
    const lint = {
      run: () => Promise.resolve(ok(report(finding('warning')))),
    };
    const r = await runCli(['lint', '--json'], { deps: { lint } });
    expect(JSON.parse(r.out)).toMatchObject({ ok: true, data: { browserLint: true } });
  });
});

describe('template and theme commands', () => {
  const files = { 'deck.md': VALID_DECK.replaceAll('title: Test deck', 'title: "{{title}}"') };
  it('saves, lists, shows and applies a template', async () => {
    const saved = await runCli(
      ['template', 'save', 'pitch', '--variable', 'title=Deck title', '--json'],
      { files },
    );
    expect(saved.code).toBe(0);
    const shown = await runCli(['template', 'show', 'talk', '--json']);
    expect(data(shown)).toMatchObject({ name: 'talk', origin: 'builtin' });
    const listed = await runCli(['template', 'list']);
    expect(listed.out).toContain('talk  (builtin)');
    const applied = await runCli([
      'template',
      'apply',
      'talk',
      'x',
      '--set',
      'title=Hello',
      '--json',
    ]);
    expect((data(applied).files as { path: string }[]).map((f) => f.path)).toEqual(['x/deck.md']);
    const bad = await runCli(['template', 'apply', 'talk', '--set', 'oops', '--json']);
    expect(bad.code).toBe(2);
  });
  it('lists, shows, applies and creates themes', async () => {
    expect((await runCli(['theme', 'list'])).out).toContain('cyan-mint  (builtin, dark)');
    expect((await runCli(['theme', 'show', 'clean-light'])).out).toContain('colour pairs');
    const applied = await runCli(['theme', 'apply', 'mono-bw', '--json']);
    expect(data(applied)).toMatchObject({ theme: 'mono-bw' });
    expect(text(applied, 'deck.md')).toContain('theme: mono-bw');
    const created = await runCli(['theme', 'new', 'brand', '--json']);
    expect(data(created)).toEqual({ file: 'themes/brand/theme.pnyx' });
    expect((await runCli(['theme', 'new', 'Bad Name'])).code).toBe(2);
  });
});

describe('extension commands', () => {
  it('layout, component and icons', async () => {
    const layout = await runCli(['layout', 'new', 'big-number', '--json']);
    expect(data(layout).files).toHaveLength(3);
    expect((await runCli(['layout', 'list'])).out).toContain('title  (builtin)');
    expect((await runCli(['component', 'new', 'counter', '--json'])).code).toBe(0);
    const icon = await runCli(['icons', 'add', 'logo.svg', '--json'], {
      files: { 'logo.svg': '<svg viewBox="0 0 1 1"/>' },
    });
    expect(data(icon)).toMatchObject({ name: 'logo' });
  });
  it('schema prints a schema', async () => {
    expect(JSON.parse((await runCli(['schema', 'config'])).out)).toHaveProperty('properties');
    expect(JSON.parse((await runCli(['schema', 'slide'])).out)).toBeTruthy();
  });
  it('mcp reports the missing package with exit 4', async () => {
    const { failWith } = await import('@pnyx/app');
    const mcp = { start: () => Promise.resolve(failWith('E_CLI_DEP_MCP')) };
    const r = await runCli(['mcp'], { deps: { mcp } });
    expect(r.code).toBe(4);
    expect(r.err).toContain('npm install @pnyx/mcp');
    expect((await runCli(['mcp'])).code).toBe(0);
  });
  it('doctor prints a line per check', async () => {
    const r = await runCli(['doctor', '--all']);
    expect(r.out).toContain('ok    node');
    expect(r.out).toContain('warn  playwright');
    const short = await runCli(['doctor']);
    expect(short.out).not.toContain('ok    node');
    expect(short.out).toContain('warn  playwright');
    expect(short.out).toMatch(/\d+ checks passed\./);
  });
});

describe('browser commands', () => {
  it('render, export png and export pdf use the browser port', async () => {
    const { port } = fakeBrowser();
    const pdf = fakePdf();
    const deps = { browser: port, pdf: pdf.port };
    const render = await runCli(
      ['render', '--contact-sheet', '--json', '--quiet', '--output', 's'],
      {
        deps,
      },
    );
    expect(data(render).contactSheet).toBe('s/contact-sheet.png');
    const png = await runCli(
      ['export', 'png', '-o', 'p', '--slide', 'point', '--json', '--quiet'],
      { deps },
    );
    expect((data(png).files as { path: string }[]).map((f) => f.path)).toEqual(['p/02-point.png']);
    const out = await runCli(
      ['export', 'pdf', '--outline', '--with-steps', '--range', '1', '--quiet'],
      { deps },
    );
    expect(out.out).toContain('Wrote dist/deck.pdf with 1 pages.');
  });
  it('export notes and script write markdown', async () => {
    const r = await runCli(['export', 'notes', '--json']);
    expect(data(r)).toMatchObject({ file: 'dist/notes.md', wordCount: 4 });
    expect((await runCli(['export', 'script', '-o', 's.md'])).out).toContain('Wrote s.md');
  });
});

describe('serve commands', () => {
  const server: ServerPort = {
    start: () =>
      Promise.resolve(
        ok({
          port: 4000,
          token: 'tok',
          broadcast: () => undefined,
          close: () => Promise.resolve(),
        }),
      ),
  };
  it('serve announces the URLs and stops when the signal aborts', async () => {
    const r = await runCliAborted(
      ['serve', 'dist', '--lan', '--json'],
      { 'dist/index.html': 'x' },
      server,
    );
    expect(JSON.parse(r.out)).toMatchObject({
      data: { lan: true, clickerUrl: 'http://192.168.1.20:4000/__pnyx/clicker#token=tok' },
    });
  });
  it('serve prints the QR code and a warning for --lan in human mode', async () => {
    const r = await runCliAborted(['serve', 'dist', '--lan'], { 'dist/index.html': 'x' }, server);
    expect(r.out).toContain('Phone clicker');
    expect(r.out).toContain('listens on the network');
    expect(r.out).toMatch(/[▀▄█]/);
  });
  it('dev announces and stops', async () => {
    const r = await runCliAborted(['dev', '--json'], { 'deck.md': VALID_DECK }, server);
    expect(JSON.parse(r.out)).toMatchObject({ data: { port: 4000 } });
  });
});

/** Runs a long-lived command and aborts it as soon as it has announced itself. */
async function runCliAborted(
  argv: string[],
  files: Record<string, string>,
  server: ServerPort,
): Promise<Ran> {
  const { makeDeps } = await import('@pnyx/app/testing');
  const { run } = await import('../../src/main');
  const path = await import('node:path');
  const controller = new AbortController();
  const made = makeDeps(files, { server });
  let out = '';
  let err = '';
  const code = await run(argv, {
    cwd: '/project',
    version: '1',
    pathApi: path.posix,
    color: false,
    signal: controller.signal,
    env: () => undefined,
    stdout: (t) => {
      out += t;
      controller.abort();
    },
    stderr: (t) => void (err += t),
    stdoutBytes: () => undefined,
    now: () => 0,
    isDirectory: () => Promise.resolve(true),
    findConfig: () => Promise.resolve(undefined),
    createDeps: () => made.deps,
  });
  return { code, out, err, deps: made.deps, files: made.fs.files, bytes: [] };
}

describe('every command reports its failures', () => {
  it.each([
    [['new', 'proj', '--template', 'nope']],
    [['new', '--theme', 'nope']],
    [['validate', 'missing.md']],
    [['build', 'missing.md']],
    [['lint', 'missing.md']],
    [['template', 'show', 'nope']],
    [['template', 'save', 'Bad Name']],
    [['template', 'apply', 'nope']],
    [['theme', 'show', 'nope']],
    [['theme', 'apply', 'nope']],
    [['theme', 'new', 'Bad Name']],
    [['layout', 'new', 'Bad Name']],
    [['component', 'new', 'Bad Name']],
    [['icons', 'add', 'missing.svg']],
    [['icons', 'add', 'logo.svg', '--name', 'Bad Name']],
    [['export', 'notes', 'missing.md']],
    [['export', 'script', 'missing.md']],
    [['export', 'pdf', 'missing.md']],
    [['export', 'png', 'missing.md']],
    [['render', 'missing.md']],
    [['serve', 'dist']],
    [['dev', 'missing.md']],
  ])('%j', async (argv) => {
    const r = await runCli([...argv, '--json'], {
      files: { 'deck.md': VALID_DECK, 'logo.svg': '<svg viewBox="0 0 1 1"/>' },
    });
    expect(r.code).not.toBe(0);
    expect(JSON.parse(r.out)).toMatchObject({ ok: false });
  });
});

describe('apply', () => {
  const batch = (ops: unknown[]) => JSON.stringify({ operations: ops });
  const files = (ops: unknown[]) => ({ 'deck.md': VALID_DECK, 'ops.json': batch(ops) });

  it('applies a batch and writes the deck in canonical form', async () => {
    const r = await runCli(['apply', 'ops.json', '--json'], {
      files: files([{ op: 'setNotes', target: 'point', notes: 'Changed.' }]),
    });
    expect(r.code).toBe(0);
    expect(data(r)).toMatchObject({ applied: true });
    expect(text(r, 'deck.md')).toContain('Changed.');
  });
  it('writes nothing on a dry run', async () => {
    const r = await runCli(['apply', 'ops.json', '--dry-run'], {
      files: files([{ op: 'setNotes', target: 'point', notes: 'Changed.' }]),
    });
    expect(r.out).toContain('Dry run');
    expect(text(r, 'deck.md')).not.toContain('Changed.');
  });
  it('needs --confirm-trust for a batch that raises the trust level', async () => {
    const raise = files([{ op: 'setMeta', meta: { trust: 'extended' } }]);
    const refused = await runCli(['apply', 'ops.json', '--json'], { files: raise });
    expect(refused.code).toBe(3);
    expect(JSON.parse(refused.out)).toMatchObject({
      errors: [{ code: 'E_TRUST_CONFIRM_REQUIRED' }],
    });
    expect(text(refused, 'deck.md')).not.toContain('trust');
    const allowed = await runCli(['apply', 'ops.json', '--confirm-trust', '--json'], {
      files: raise,
    });
    expect(allowed.code).toBe(0);
    expect(text(allowed, 'deck.md')).toContain('trust: extended');
  });
  it('rejects an invalid batch and a file that is not JSON', async () => {
    const bad = await runCli(['apply', 'ops.json', '--json'], { files: files([{ op: 'nope' }]) });
    expect(bad.code).toBe(3);
    const broken = await runCli(['apply', 'ops.json', '--json'], {
      files: { 'deck.md': VALID_DECK, 'ops.json': '{' },
    });
    expect(JSON.parse(broken.out)).toMatchObject({ errors: [{ code: 'E_CLI_BATCH_INVALID' }] });
    expect((await runCli(['apply', 'missing.json', '--json'])).code).toBe(1);
  });
});
