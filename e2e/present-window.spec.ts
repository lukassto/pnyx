import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect, test } from '@playwright/test';

// A real Chromium in app mode, started by `pnyx present` with a throw-away profile. The test
// checks that the window process starts with the app flags, and that Ctrl+C ends the command
// with no browser process left and the profile folder removed. It opens a window on the desktop,
// so it runs only with PNYX_MATRIX=1 and where a Chromium is installed. One run, no retries.
const BIN = join(process.cwd(), 'packages/cli/dist/bin.js');
const DECK = join(process.cwd(), 'examples/starter');
const PREFIX = 'pnyx-window-';

interface Proc {
  readonly pid: number;
  readonly args: string;
}

/** The processes whose command line holds the text. `ps` is on macOS and Linux. */
function processesWith(text: string): Proc[] {
  const listed = spawnSync('ps', ['-axo', 'pid=,args='], { encoding: 'utf8' }).stdout;
  return listed
    .split('\n')
    .map((line) => /^\s*(\d+)\s+(.*)$/.exec(line))
    .flatMap((m) => (m?.[1] !== undefined && m[2]?.includes(text) ? [{ pid: Number(m[1]), args: m[2] }] : []));
}

let command: ChildProcess | undefined;
let browserPids: number[] = [];
test.afterEach(() => {
  command?.kill('SIGKILL');
  // Only what this test started: the processes that carry its profile folder.
  for (const pid of browserPids) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // Already gone.
    }
  }
});

test('present opens an app window and leaves nothing behind on Ctrl+C', async () => {
  test.skip(!process.env.PNYX_MATRIX, 'set PNYX_MATRIX=1 to open a real browser window');
  test.skip(process.platform === 'win32', 'the process check uses ps');
  const exe = chromium.executablePath();
  test.skip(!existsSync(exe), 'no Chromium installed: run `npx playwright install chromium`');
  test.skip(process.platform === 'linux' && !process.env.DISPLAY, 'a window needs a display');

  const project = mkdtempSync(join(tmpdir(), 'pnx-present-'));
  cpSync(DECK, project, { recursive: true });
  const port = 4300 + Math.floor(Math.random() * 500);
  command = spawn(
    process.execPath,
    [BIN, 'present', '--cwd', project, '--port', String(port), '--browser', 'chrome', '--browser-path', exe, '--no-speaker', '--no-lint', '--no-banner'],
    // The test runs in the person's terminal, and an agent session may not open windows.
    { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PNYX_ALLOW_IN_AGENT_SESSION: '1' } },
  );
  const exited = new Promise<number | null>((resolve) => command?.once('exit', resolve));
  let out = '';
  command.stdout?.on('data', (chunk: Buffer) => (out += chunk.toString()));
  await expect.poll(() => out, { timeout: 30_000 }).toContain('Deck:');

  // The browser: our executable, in app mode, in a profile folder of ours.
  const main = await expect
    .poll(() => processesWith(`--app=http://127.0.0.1:${port}/`).find((p) => p.args.startsWith(exe)), { timeout: 30_000 })
    .toBeTruthy()
    .then(() => processesWith(`--app=http://127.0.0.1:${port}/`).find((p) => p.args.startsWith(exe)));
  const profile = /--user-data-dir=(\S+)/.exec(main?.args ?? '')?.[1] ?? '';
  expect(profile).toContain(PREFIX);
  expect(main?.args).toContain('--no-first-run');
  expect(main?.args).not.toMatch(/--remote-debugging|--no-sandbox/);
  expect(existsSync(profile)).toBe(true);
  browserPids = processesWith(profile).map((p) => p.pid);

  command.kill('SIGINT');
  expect(await exited).toBe(0);
  await expect.poll(() => processesWith(profile).length, { timeout: 15_000 }).toBe(0);
  expect(existsSync(profile)).toBe(false);
});
