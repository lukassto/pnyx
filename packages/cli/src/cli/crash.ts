// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { ui } from '../messages/ui';

/** Whether debug output is on: `--verbose` or a non-empty PNYX_VERBOSE that is not 0. */
export function debugOn(
  argv: readonly string[],
  env: (name: string) => string | undefined,
): boolean {
  const v = env(CLI_DEFAULTS.verboseEnv);
  return argv.includes('--verbose') || (v !== undefined && v !== '' && v !== '0');
}

/** One line and a hint for a bug, or the stack when debugging. The person never sees a raw trace by default. */
export function unexpectedText(error: unknown, debug: boolean): string {
  const text = error instanceof Error ? error.message : String(error);
  if (debug && error instanceof Error && error.stack !== undefined) return `${error.stack}\n`;
  return `${ui('unexpected', { detail: text })}\n${ui('unexpectedHint', { url: CLI_DEFAULTS.issuesUrl })}\n`;
}

/** An error from a closed pipe, such as `pnyx schema deck | head -1`, is not a failure. */
export const isBrokenPipe = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'EPIPE';
