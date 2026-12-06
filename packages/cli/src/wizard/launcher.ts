// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** The one function of `node:child_process` the launcher needs, so tests can pass a fake. */
export type SpawnFn = (
  command: string,
  args: readonly string[],
  options: { cwd: string; stdio: 'inherit'; shell: false },
) => {
  on(event: 'exit', cb: (code: number | null) => void): unknown;
  on(event: 'error', cb: (error: Error) => void): unknown;
};

export interface Launcher {
  /** Runs the agent in `cwd` with the terminal handed over. Resolves with its exit code. */
  launch(argv: readonly string[], cwd: string): Promise<{ code: number } | { error: string }>;
}

/**
 * Starts the agent CLI directly: an argv array, never a shell, so a prompt with quotes or `$(...)`
 * stays one argument and is never interpreted.
 */
export function createLauncher(spawn: SpawnFn): Launcher {
  return {
    launch: (argv, cwd) =>
      new Promise((resolve) => {
        const [command, ...args] = argv;
        if (command === undefined) {
          resolve({ error: 'empty command' });
          return;
        }
        const child = spawn(command, args, { cwd, stdio: 'inherit', shell: false });
        child.on('error', (e) => {
          resolve({ error: e.message });
        });
        child.on('exit', (code) => {
          resolve({ code: code ?? 0 });
        });
      }),
  };
}
