// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Errors of a wrong command line: unknown names, options and values, and the `-` output. */
export const USAGE_CATALOG = {
  E_CLI_USAGE_UNKNOWN_COMMAND: {
    message: 'Unknown command "{name}".',
    fix: 'Run `pnyx --help` to list the commands.{did}',
  },
  E_CLI_USAGE_UNKNOWN_SUBCOMMAND: {
    message: 'Unknown subcommand "{name}" under "{group}".',
    fix: 'Run `pnyx {group} --help` to list them.{did}',
  },
  E_CLI_USAGE_UNKNOWN_OPTION: {
    message: '{detail}',
    fix: 'Run `{help}` to list the options.{did}',
  },
  E_CLI_USAGE_STDOUT_UNSUPPORTED: {
    message: '"-" as the output is not supported by "pnyx {command}".',
    fix: 'Use a file or folder path. "-" works for the text and PDF exports of one file, without --json.',
  },
  E_CLI_CWD_NOT_FOUND: {
    message: 'The folder "{path}" given with --cwd does not exist.',
    fix: 'Check the path, or leave out --cwd to use the current folder.',
  },
  E_CLI_USAGE_MISSING_ARGUMENT: {
    message: 'The argument <{name}> is required.',
    fix: 'Run `pnyx {command} --help` for the usage.',
  },
  E_CLI_USAGE_EXTRA_ARGUMENT: {
    message: 'Unexpected argument "{value}".',
    fix: 'Run `pnyx {command} --help` for the usage.',
  },
} as const;
