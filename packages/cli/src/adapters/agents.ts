// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { spawn } from 'node:child_process';
import { accessSync, constants, statSync } from 'node:fs';
import { createInterface } from 'node:readline';
import type { AgentsPort, RunResult, ServerSession } from '@pnyx/app';
import { planSpawn, resolveProgram } from './program';
import type { ProgramEnv } from './program';

export interface AgentsEnv extends ProgramEnv {
  /** The program and arguments that start this package's MCP server, such as node and the script of the running binary. */
  readonly server: readonly string[];
}

type Exists = (file: string) => boolean;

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
  return resolveProgram(bin, env, exists) !== undefined;
}

/** A batch shim is not started. The caller gets the line to run by hand and the `shim` mark. */
const refused = (reason: string): RunResult => ({
  code: null,
  stdout: '',
  stderr: reason,
  timedOut: false,
  shim: true,
});

function runCommand(
  argv: readonly string[],
  timeoutMs: number,
  env: AgentsEnv,
  exists: Exists,
): Promise<RunResult> {
  return new Promise((resolve) => {
    if (argv[0] === undefined) {
      resolve({ code: null, stdout: '', stderr: '', timedOut: false });
      return;
    }
    const plan = planSpawn(argv, env, exists);
    if (!plan.ok) {
      resolve(refused(plan.reason));
      return;
    }
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const child = spawn(plan.file, plan.args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: false,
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

function startSession(
  command: readonly string[],
  env: AgentsEnv,
  exists: Exists,
): Promise<ServerSession | undefined> {
  return new Promise((resolve) => {
    const plan = planSpawn(command, env, exists);
    if (command[0] === undefined || !plan.ok) {
      resolve(undefined);
      return;
    }
    const child = spawn(plan.file, plan.args, {
      stdio: ['pipe', 'pipe', 'ignore'],
      shell: false,
    });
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
export function createAgents(env: AgentsEnv, exists: Exists = isExecutable): AgentsPort {
  return {
    has: (bin) => onPath(bin, env, exists),
    run: (argv, ms) => runCommand(argv, ms, env, exists),
    startServer: (command) => startSession(command ?? env.server, env, exists),
  };
}
