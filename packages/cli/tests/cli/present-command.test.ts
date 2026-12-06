import * as path from 'node:path';
import { ok } from '@pnyx/core';
import type { OpenerPort, ServerPort } from '@pnyx/app';
import { fakeLauncher, makeDeps, VALID_DECK } from '@pnyx/app/testing';
import { describe, expect, it } from 'vitest';
import type { CliDeps } from '../../src/cli/host';
import { run } from '../../src/main';
import { runCli } from '../helpers/host';

const server: ServerPort = {
  start: () =>
    Promise.resolve(
      ok({ port: 4000, token: 'tok', broadcast: () => undefined, close: () => Promise.resolve() }),
    ),
};

/** Runs `present` with a fake server and a fake browser, and stops it after the first output. */
async function runPresent(argv: string[], installed: string[], env: Record<string, string> = {}) {
  const launcher = fakeLauncher({ installed });
  const opened: string[] = [];
  const opener: OpenerPort = {
    open: (url) => {
      opened.push(url);
      return Promise.resolve(ok(undefined));
    },
  };
  const made = makeDeps<CliDeps>(
    { 'deck.md': VALID_DECK },
    { server, opener, windows: launcher.port },
  );
  const controller = new AbortController();
  let out = '';
  let err = '';
  const code = await run(['present', ...argv], {
    cwd: '/project',
    version: '1',
    pathApi: path.posix,
    color: false,
    signal: controller.signal,
    env: (n) => env[n],
    stdout: (t) => {
      out += t;
      // The window opens in the same tick as the announcement. Stop after it had its turn.
      setTimeout(() => {
        controller.abort();
      }, 20);
    },
    stderr: (t) => void (err += t),
    stdoutBytes: () => undefined,
    now: () => 0,
    isDirectory: () => Promise.resolve(true),
    findConfig: () => Promise.resolve(undefined),
    createDeps: () => ({
      ...made.deps,
      system: { ...made.deps.system, env: (n: string) => env[n] },
    }),
  });
  return { code, out, err, launcher, opened, steps: made.steps };
}

describe('present command', () => {
  it('is refused in an agent session unless the person allows it', async () => {
    const refused = await runPresent(['--no-lint'], ['google-chrome-stable'], { CLAUDECODE: '1' });
    expect(refused.err).toContain('E_CLI_AGENT_SESSION');
    expect(refused.launcher.starts).toEqual([]);
    const allowed = await runPresent(['--no-lint'], ['google-chrome-stable'], {
      CLAUDECODE: '1',
      PNYX_ALLOW_IN_AGENT_SESSION: '1',
    });
    expect(allowed.launcher.starts.length).toBe(1);
  });

  it('opens the deck in an app window and the speaker page in the default browser', async () => {
    const r = await runPresent(
      ['--no-lint', '--fullscreen', '--position', '1920,0'],
      ['google-chrome-stable'],
    );
    expect(r.code).toBe(0);
    expect(r.launcher.starts[0]?.args).toEqual([
      '--app=http://127.0.0.1:4000/index.html#token=tok',
      '--user-data-dir=/tmp/pnyx-window-0',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-features=Translate',
      '--start-fullscreen',
      '--window-position=1920,0',
    ]);
    expect(r.opened).toEqual(['http://127.0.0.1:4000/notes.html#token=tok']);
    expect(r.steps[0]).toContain('Google Chrome as an app window');
    expect(r.launcher.removed).toEqual(['/tmp/pnyx-window-0']);
  });

  it('--no-speaker leaves the speaker page alone, --size sets the window', async () => {
    const r = await runPresent(['--no-lint', '--no-speaker', '--size', '800,600'], ['chromium']);
    expect(r.opened).toEqual([]);
    expect(r.launcher.starts[0]?.args).toContain('--window-size=800,600');
  });

  it('prints the deck and speaker URLs and a JSON result', async () => {
    const r = await runPresent(['--no-lint', '--json', '--browser', 'default'], []);
    expect(JSON.parse(r.out)).toMatchObject({ data: { port: 4000 } });
    expect(r.launcher.starts).toEqual([]);
    expect(r.opened[0]).toBe('http://127.0.0.1:4000/index.html#token=tok');
  });

  it.each([
    [['--browser', 'netscape']],
    [['--profile', 'shared']],
    [['--position', '10']],
    [['--position', 'a,b']],
    [['--size', '0,720']],
    [['--size', '1280,720,1']],
    [['--port', '0']],
    [['--host', 'example.com']],
  ])('rejects %j as a usage error', async (flags) => {
    const r = await runCli(['present', ...flags]);
    expect(r.code).toBe(2);
  });

  it('exits with the environment code when the named browser is not installed', async () => {
    const r = await runPresent(['--no-lint', '--browser', 'brave'], []);
    expect(r.code).toBe(4);
    expect(r.err).toContain('E_CLI_PRESENT_NO_BROWSER');
  });

  it('exits with the usage code for a bad --browser-path', async () => {
    const r = await runPresent(['--no-lint', '--browser-path', '/opt/x'], []);
    expect(r.code).toBe(2);
    expect(r.err).toContain('E_CLI_PRESENT_BROWSER_PATH');
  });
});
