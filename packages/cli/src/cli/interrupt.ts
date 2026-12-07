// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

export type InterruptName = 'SIGINT' | 'SIGTERM';

/** What the interrupt handler touches, so a test can drive it without a real signal. */
export interface InterruptDeps {
  /** Registers a listener for a signal, like `process.on`. */
  on(name: InterruptName, listener: () => void): unknown;
  /** Writes a line to stderr. */
  write(text: string): void;
  exit(code: number): void;
  /** Runs `fn` after `ms` without keeping the process alive. */
  later(fn: () => void, ms: number): void;
  /** The number of a signal, which the exit code adds to 128. */
  number(name: InterruptName): number;
  /** The line that Ctrl+C prints. */
  message: string;
  /** How long a command may take to stop on its own after the first signal. */
  graceMs: number;
}

/**
 * The signal that `serve`, `dev`, `present` and every other command watch. The first Ctrl+C
 * prints the message once and aborts. A second signal leaves at once, and so does the first one
 * when the command does not stop within the grace time.
 */
export function abortOnSignals(deps: InterruptDeps): AbortSignal {
  const controller = new AbortController();
  let interrupted = false;
  for (const name of ['SIGINT', 'SIGTERM'] as const)
    deps.on(name, () => {
      // A second Ctrl+C leaves at once, whatever the command is still doing.
      if (interrupted) {
        deps.exit(128 + deps.number(name));
        return;
      }
      interrupted = true;
      if (name === 'SIGINT') deps.write(`${deps.message}\n`);
      controller.abort();
      // Commands that wait for input, such as `pnyx mcp`, never look at the signal. Without this
      // the first SIGTERM would be swallowed and the process would stay until its input closes.
      deps.later(() => {
        deps.exit(128 + deps.number(name));
      }, deps.graceMs);
    });
  return controller.signal;
}
