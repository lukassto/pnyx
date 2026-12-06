// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_CATALOG } from '@pnyx/app';
import type { MessageEntry } from '@pnyx/app';
import { USAGE_CATALOG } from './catalog-usage';

/** Errors of the command line: its config, its environment, its wizard and a wrong command line. */
const CLI_ONLY_CATALOG = {
  E_CLI_CONFIG_PARSE: {
    message: 'The config file {file} is not valid YAML: {detail}',
    fix: 'Fix the syntax or delete the file to use the defaults.',
  },
  E_CLI_CONFIG_INVALID: {
    message: 'The config file {file} is not valid: {detail}',
    fix: 'See docs/reference/cli.md for the config fields, or use the generated JSON Schema.',
  },
  E_CLI_ENV_INVALID: {
    message: 'The environment variable {name} has the value "{value}", which is not valid.',
    fix: '{expected}',
  },
  E_CLI_SHELL_UNKNOWN: {
    message: 'There is no completion for the shell "{shell}".',
    fix: 'Use bash, zsh or fish.',
  },
  E_CLI_NEW_DEFAULTS: {
    message: 'Not asked, so defaults are used for: {missing}.',
    fix: 'Set them with {flags}, or add --yes to confirm that the defaults are fine.',
  },
  E_CLI_NEW_REQUEST_FILE: {
    message: 'The file "{path}" given to --request could not be read: {detail}',
    fix: 'Use --request with the text itself, with @path of a file in the project, or with - for stdin.',
  },
  ...USAGE_CATALOG,
} as const satisfies Record<string, MessageEntry>;

/** Every code the `pnyx` binary can report: the service layer codes and its own. */
export const CLI_CATALOG = { ...APP_CATALOG, ...CLI_ONLY_CATALOG } as const;

export type CliCode = keyof typeof CLI_CATALOG;
/** The codes of the CLI catalog, for exhaustive checks. */
export const CLI_CODES = Object.keys(CLI_CATALOG) as CliCode[];
