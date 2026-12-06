import { fail, ok } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { createGit } from '../../src/node/git';
import { problem } from '../../src/errors';
import type { BroadcastEvent, GitPort, ServeOptions, ServerPort } from '../../src/ports';
import { diffService } from '../../src/services/diff-decks';
import { devService } from '../../src/services/dev';
import { findingLine } from '../../src/services/dev-report';
import { splitGitSpec } from '../../src/services/diff-source';
import { makeDeps } from '../../src/testing/deps';
import { fakeBrowser } from '../../src/testing/fake-browser';
import { finding, report } from '../../src/testing/lint-report';

const deck = (...slides: string[]) =>
  `---\ntitle: D\nlang: en\n---\n\n${slides.map((s, i) => `::: statement\nid: s${i}\ntext: ${s}\n:::\n`).join('\n---\n\n')}`;

describe('diffService', () => {
  it('compares two files', async () => {
    const { deps } = makeDeps({ 'a.md': deck('one', 'two'), 'b.md': deck('one', 'changed') });
    const r = await diffService(deps, { a: 'a.md', b: 'b.md' });
    expect(r.ok && r.value.changed.map((c) => c.id)).toEqual(['s1']);
    expect(r.ok && r.value.visual).toBeNull();
  });
  it('reads a git revision through the git port', async () => {
    const asked: string[] = [];
    const git: GitPort = {
      show: (ref, path) => Promise.resolve((asked.push(`${ref}:${path}`), ok(deck('old')))),
    };
    const { deps } = makeDeps({ 'deck.md': deck('new') }, { git });
    const r = await diffService(deps, { a: 'HEAD:deck.md', b: 'deck.md' });
    expect(asked).toEqual(['HEAD:deck.md']);
    expect(r.ok && r.value.changed[0]?.fields[0]).toEqual({
      path: 'text',
      before: 'old',
      after: 'new',
    });
  });
  it('says what is wrong with a missing git, a bad deck and a missing file', async () => {
    const { deps } = makeDeps({ 'deck.md': deck('x'), 'bad.md': 'nope' });
    const nogit = await diffService(deps, { a: 'HEAD:deck.md', b: 'deck.md' });
    expect(!nogit.ok && nogit.error[0]?.code).toBe('E_CLI_DIFF_NO_GIT');
    const bad = await diffService(deps, { a: 'bad.md', b: 'deck.md' });
    expect(!bad.ok && bad.error[0]?.file).toBe('bad.md');
    const gone = await diffService(deps, { a: 'gone.md', b: 'deck.md' });
    expect(!gone.ok && gone.error[0]?.code).toBe('E_CLI_DIFF_READ');
  });
  it('renders a strip of the changed slides and removes its temporary files', async () => {
    const { port, log } = fakeBrowser();
    const git: GitPort = { show: () => Promise.resolve(ok(deck('old', 'same'))) };
    const { deps, fs } = makeDeps({ 'deck.md': deck('new', 'same') }, { git, browser: port });
    const r = await diffService(deps, {
      a: 'HEAD:deck.md',
      b: 'deck.md',
      visual: { file: 'dist/diff.png', output: 'dist' },
    });
    expect(r.ok && r.value.visual).toBe('dist/diff.png');
    expect(fs.files.has('dist/diff.png')).toBe(true);
    expect(fs.files.has('.pnyx-diff-a.md')).toBe(false);
    expect(fs.files.has('dist/diff-strip.html')).toBe(false);
    expect(log.urls.filter((u) => u.endsWith('#s0'))).toHaveLength(2);
  });
  it('skips the browser when nothing changed', async () => {
    const { deps } = makeDeps({ 'a.md': deck('x'), 'b.md': deck('x') });
    const r = await diffService(deps, {
      a: 'a.md',
      b: 'b.md',
      visual: { file: 'd.png', output: 'dist' },
    });
    expect(r.ok && r.value.visual).toBeNull();
  });
});

describe('splitGitSpec', () => {
  it('splits ref and path but leaves paths and drive letters alone', () => {
    expect(splitGitSpec('HEAD:deck.md')).toEqual({ ref: 'HEAD', path: 'deck.md' });
    expect(splitGitSpec('origin/main:talks/deck.md')).toEqual({
      ref: 'origin/main',
      path: 'talks/deck.md',
    });
    expect(splitGitSpec('deck.md')).toBeUndefined();
    expect(splitGitSpec('C:\\decks\\deck.md')).toBeUndefined();
  });
});

describe('git adapter', () => {
  const calls: { args: readonly string[]; cwd: string }[] = [];
  const exec = (
    _file: string,
    args: readonly string[],
    options: { cwd: string },
    done: (e: Error | null, out: string) => void,
  ) => {
    calls.push({ args, cwd: options.cwd });
    if (args.some((a) => a.includes('missing')))
      done(new Error('fatal: path does not exist\nmore'), '');
    else if (args.some((a) => a.includes('nogit')))
      done(Object.assign(new Error('spawn git ENOENT'), { code: 'ENOENT' }), '');
    else done(null, 'DECK');
  };
  const git = createGit('/project', exec);
  it('runs git show with the ref and a path relative to the folder', async () => {
    const r = await git.show('HEAD~1', 'talks/deck.md');
    expect(r.ok && r.value).toBe('DECK');
    expect(calls[0]).toEqual({ args: ['show', 'HEAD~1:./talks/deck.md'], cwd: '/project' });
  });
  it('refuses refs that look like options and paths that leave the folder', async () => {
    for (const [ref, path] of [
      ['--output=x', 'a'],
      ['HEAD', '../x'],
      ['HEAD', '/etc/passwd'],
      ['a b', 'x'],
    ] as const) {
      const r = await git.show(ref, path);
      expect(!r.ok && r.error[0]?.code, `${ref}:${path}`).toBe('E_CLI_DIFF_READ');
    }
    expect(calls).toHaveLength(1);
  });
  it('maps failures to codes', async () => {
    const a = await git.show('HEAD', 'missing.md');
    expect(!a.ok && a.error[0]).toMatchObject({ code: 'E_CLI_DIFF_READ' });
    const b = await git.show('HEAD', 'nogit.md');
    expect(!b.ok && b.error[0]?.code).toBe('E_CLI_DIFF_NO_GIT');
  });
});

function fakeServer() {
  const started: ServeOptions[] = [];
  const events: BroadcastEvent[] = [];
  const port: ServerPort = {
    start: (o) =>
      Promise.resolve(
        (started.push(o),
        ok({
          port: 4000,
          token: 'tok',
          broadcast: (e) => void events.push(e),
          close: () => Promise.resolve(),
        })),
      ),
  };
  return { port, started, events };
}
const until = async (cond: () => boolean) => {
  for (let i = 0; i < 400 && !cond(); i += 1) await new Promise((r) => setTimeout(r, 5));
  if (!cond()) throw new Error('timeout');
};

describe('dev findings and --open', () => {
  it('formats a finding with the slide id and the fix on one line', () => {
    const p = {
      ...problem('E_CLI_RANGE_INVALID', { value: 'x' }),
      slide: 2,
      severity: 'warning' as const,
    };
    expect(findingLine(p, ['a', 'b'])).toBe(
      'slide b E_CLI_RANGE_INVALID: The range "x" is not valid. | fix: Use slide numbers such as 3, 2-5 or 1,4-6.',
    );
    const bare = { severity: 'warning' as const, code: 'E_X', message: 'Plain.', path: '' };
    expect(findingLine(bare, [])).toBe('E_X: Plain.');
    expect(findingLine({ ...bare, severity: 'error' }, [])).toBe('error E_X: Plain.');
  });
  it('reports the lint findings of every build and opens the speaker page', async () => {
    const srv = fakeServer();
    const opened: string[] = [];
    let trigger: () => void = () => undefined;
    const watcher = {
      watch: (_r: string, _i: readonly string[], cb: () => void) => (
        (trigger = cb),
        () => undefined
      ),
    };
    const lint = {
      run: () =>
        Promise.resolve(ok(report({ ...finding('warning', 'E_LINT_OVERFLOW'), slide: 1 }))),
    };
    const opener = { open: (u: string) => Promise.resolve((opened.push(u), ok(undefined))) };
    const { deps } = makeDeps(undefined, { server: srv.port, watcher, lint, opener });
    const abort = new AbortController();
    const lines: string[] = [];
    const done = devService(deps, {
      deck: 'deck.md',
      output: 'dist',
      port: 4000,
      host: 'localhost',
      open: true,
      signal: abort.signal,
      announce: () => undefined,
      report: (t, bad) => void lines.push(`${bad ? 'bad' : 'ok'}:${t}`),
    });
    await until(() => opened.length > 0);
    expect(opened).toEqual([
      expect.stringMatching(/^http:\/\/localhost:4000\/notes\.html#token=.+/),
    ]);
    expect(lines.some((l) => l.startsWith('bad:slide opening E_LINT_OVERFLOW'))).toBe(true);
    trigger();
    await until(() => srv.events.length === 1);
    expect(srv.events[0]?.payload.text).toMatch(/rebuilt in 0 ms, 1 findings/);
    abort.abort();
    await done;
  });
  it('can skip the lint and says when the opener fails', async () => {
    const srv = fakeServer();
    let ran = 0;
    const lint = { run: () => Promise.resolve(((ran += 1), fail([problem('E_CLI_DEP_LINT')]))) };
    const opener = {
      open: () =>
        Promise.resolve(fail([problem('E_CLI_OPEN_FAILED', { detail: 'no display', url: 'u' })])),
    };
    const { deps } = makeDeps(undefined, { server: srv.port, lint, opener });
    const abort = new AbortController();
    const lines: string[] = [];
    const done = devService(deps, {
      deck: 'deck.md',
      output: 'dist',
      port: 4000,
      open: true,
      lint: false,
      signal: abort.signal,
      announce: () => undefined,
      report: (t, bad) => void lines.push(`${bad ? 'bad' : 'ok'}:${t}`),
    });
    await until(() => lines.some((l) => l.includes('no display')));
    abort.abort();
    await done;
    expect(ran).toBe(0);
  });
});
