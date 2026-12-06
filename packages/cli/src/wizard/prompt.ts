// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** A shell-safe display form of one argument: single quotes on POSIX, double quotes on Windows. */
export function quoteArg(arg: string, platform: string): string {
  if (/^[\w@%+=:,./\\-]+$/.test(arg)) return arg;
  return platform === 'win32'
    ? `"${arg.replaceAll('"', '""')}"`
    : `'${arg.replaceAll("'", `'\\''`)}'`;
}

/** The command line for display. The real launch never goes through a shell. */
export const commandLine = (argv: readonly string[], platform: string): string =>
  argv.map((a) => quoteArg(a, platform)).join(' ');
