// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { SpawnPlan } from '../adapters/program';

/** The one function of `node:child_process` the launcher needs, so tests can pass a fake. */
export type SpawnFn = (
  command: string,
  args: readonly string[],
  options: { cwd: string; stdio: 'inherit'; shell: false; windowsVerbatimArguments?: true },
) => {
  on(event: 'exit', cb: (code: number | null) => void): unknown;
  on(event: 'error', cb: (error: Error) => void): unknown;
};

export interface Launcher {
  /** Runs the agent in `cwd` with the terminal handed over. Resolves with its exit code. */
  launch(argv: readonly string[], cwd: string): Promise<{ code: number } | { error: string }>;
}

/** How to start a program. The default starts the first word with the others as arguments. */
export type Plan = (argv: readonly string[]) => SpawnPlan;

const direct: Plan = ([command = '', ...args]) => ({
  ok: true,
  file: command,
  args,
  verbatim: false,
});

/**
 * Starts the agent CLI directly: an argv array, never a shell, so a prompt with quotes or `$(...)`
 * stays one argument and is never interpreted. On Windows a `.cmd` shim of an agent can only start
 * through cmd.exe, and the plan then refuses a prompt that cmd.exe could interpret.
 */
export function createLauncher(spawn: SpawnFn, plan: Plan = direct): Launcher {
  return {
    launch: (argv, cwd) =>
      new Promise((resolve) => {
        if (argv[0] === undefined) {
          resolve({ error: 'empty command' });
          return;
        }
        const start = plan(argv);
        if (!start.ok) {
          resolve({ error: `${start.reason}. Run the command by hand.` });
          return;
        }
        const child = spawn(start.file, start.args, {
          cwd,
          stdio: 'inherit',
          shell: false,
          ...(start.verbatim ? { windowsVerbatimArguments: true as const } : {}),
        });
        child.on('error', (e) => {
          resolve({ error: e.message });
        });
        child.on('exit', (code) => {
          resolve({ code: code ?? 0 });
        });
      }),
  };
}
