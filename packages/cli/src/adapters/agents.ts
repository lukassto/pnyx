// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { spawn } from 'node:child_process';
import { accessSync, constants, statSync } from 'node:fs';
import { createInterface } from 'node:readline';
import type { AgentsPort, RunResult, ServerSession } from '@pnyx/app';

export interface AgentsEnv {
  readonly platform: string;
  readonly path: string | undefined;
  readonly pathExt: string | undefined;
  /** The program and arguments that start this package's MCP server, such as node and the script of the running binary. */
  readonly server: readonly string[];
}

const WIN_EXT = '.COM;.EXE;.BAT;.CMD';

const isExecutable = (file: string): boolean => {
  try {
    accessSync(file, constants.X_OK);
    return statSync(file).isFile();
  } catch {
    return false;
  }
};

/** Whether `bin` is a file on PATH. Looks at files only. */
export function onPath(bin: string, env: AgentsEnv, exists = isExecutable): boolean {
  const win = env.platform === 'win32';
  const dirs = (env.path ?? '').split(win ? ';' : ':').filter((d) => d !== '');
  const exts = win ? (env.pathExt ?? WIN_EXT).split(';').filter((e) => e !== '') : [''];
  const slash = win ? '\\' : '/';
  return dirs.some((d) => exts.some((e) => exists(`${d.replace(/[\\/]$/, '')}${slash}${bin}${e}`)));
}

function runCommand(argv: readonly string[], timeoutMs: number, win: boolean): Promise<RunResult> {
  return new Promise((resolve) => {
    const [command, ...args] = argv;
    if (command === undefined) {
      resolve({ code: null, stdout: '', stderr: '', timedOut: false });
      return;
    }
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    // Windows starts .cmd shims only through a shell. The arguments are ours, never typed text.
    const child = spawn(command, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: win && /\.(cmd|bat)$/i.test(command),
    });
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);
    child.stdout.on('data', (d: Buffer) => void (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => void (stderr += d.toString()));
    const done = (code: number | null, extra = ''): void => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr: stderr + extra, timedOut });
    };
    child.on('error', (e) => {
      done(null, e.message);
    });
    child.on('close', (code) => {
      done(code);
    });
  });
}

function startSession(argv: readonly string[]): Promise<ServerSession | undefined> {
  return new Promise((resolve) => {
    const [command, ...args] = argv;
    if (command === undefined) {
      resolve(undefined);
      return;
    }
    const child = spawn(command, args, { stdio: ['pipe', 'pipe', 'ignore'], shell: false });
    const waiting = new Map<unknown, (reply: unknown) => void>();
    const finish = (): void => {
      for (const reply of waiting.values()) reply(undefined);
      waiting.clear();
    };
    createInterface({ input: child.stdout }).on('line', (line) => {
      try {
        const message = JSON.parse(line) as { id?: unknown };
        const reply = waiting.get(message.id);
        if (reply !== undefined) {
          waiting.delete(message.id);
          reply(message);
        }
      } catch {
        // Not a JSON line: ignored, the request times out instead.
      }
    });
    child.on('error', () => {
      finish();
      resolve(undefined);
    });
    child.on('exit', finish);
    child.stdin.on('error', () => undefined);
    const send = (m: unknown): void => void child.stdin.write(`${JSON.stringify(m)}\n`);
    // The session exists once the process has started, so a missing program is `undefined`.
    child.on('spawn', () => {
      resolve({
        request: (message, timeoutMs) =>
          new Promise((done) => {
            const timer = setTimeout(() => {
              waiting.delete(message.id);
              done(undefined);
            }, timeoutMs);
            waiting.set(message.id, (reply) => {
              clearTimeout(timer);
              done(reply);
            });
            send(message);
          }),
        notify: send,
        close: () => void child.kill(),
      });
    });
  });
}

/** The real machine behind `pnyx init` and the doctor. Wired in `start.ts` only. */
export function createAgents(env: AgentsEnv): AgentsPort {
  return {
    has: (bin) => onPath(bin, env),
    run: (argv, ms) => runCommand(argv, ms, env.platform === 'win32'),
    startServer: () => startSession(env.server),
  };
}
