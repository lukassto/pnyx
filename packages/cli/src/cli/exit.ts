// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import type { ExitCode } from '../config/defaults';
import type { Problem } from '@pnyx/app';

const E = CLI_DEFAULTS.exit;

/**
 * The exit code of every code of the CLI catalog, one by one. A new code without an entry fails the
 * unit test that walks the catalog, so no code lands in a class by accident.
 */
export const EXIT_BY_CODE: Readonly<Record<string, ExitCode>> = {
  // wrong command line, config or environment
  E_CLI_USAGE_UNKNOWN_COMMAND: E.usage,
  E_CLI_USAGE_UNKNOWN_SUBCOMMAND: E.usage,
  E_CLI_USAGE_UNKNOWN_OPTION: E.usage,
  E_CLI_USAGE_MISSING_ARGUMENT: E.usage,
  E_CLI_USAGE_EXTRA_ARGUMENT: E.usage,
  E_CLI_USAGE_BAD_VALUE: E.usage,
  E_CLI_USAGE_STDOUT_UNSUPPORTED: E.usage,
  E_CLI_CWD_NOT_FOUND: E.usage,
  E_CLI_CONFIG_PARSE: E.usage,
  E_CLI_CONFIG_INVALID: E.usage,
  E_CLI_ENV_INVALID: E.usage,
  E_CLI_RANGE_INVALID: E.usage,
  E_CLI_SIZE_INVALID: E.usage,
  E_CLI_SLIDE_NOT_FOUND: E.usage,
  E_CLI_RECIPE_NOT_FOUND: E.usage,
  E_CLI_NAME_INVALID: E.usage,
  E_CLI_TEMPLATE_NOT_FOUND: E.usage,
  E_CLI_THEME_NOT_FOUND: E.usage,
  E_THEME_IMPORT_UNSUPPORTED: E.usage,
  E_CLI_SHELL_UNKNOWN: E.usage,
  E_CLI_MCP_CONFIG_UNKNOWN_CLIENT: E.usage,
  E_CLI_NEEDS_TERMINAL: E.usage,
  E_SKILL_UNSUPPORTED: E.usage,
  E_CLI_PRESENT_BROWSER_PATH: E.usage,
  // the deck or one of its files is invalid
  E_CLI_LINT_FAILED: E.invalid,
  E_CLI_BUILD_ASSET_MISSING: E.invalid,
  E_CLI_TEMPLATE_INVALID: E.invalid,
  E_CLI_BATCH_INVALID: E.invalid,
  E_CLI_ICON_INVALID: E.invalid,
  E_THEME_IMPORT_EMPTY: E.invalid,
  E_THEME_IMPORT_TOO_LARGE: E.invalid,
  E_CLI_FORMAT_NEWER: E.invalid,
  E_CLI_MIGRATE_NEEDED: E.invalid,
  E_CLI_MIGRATE_FAILED: E.invalid,
  E_CLI_EXTENSION_UNSUPPORTED: E.invalid,
  // an optional tool is missing
  E_CLI_DEP_PLAYWRIGHT: E.environment,
  E_CLI_DEP_BROWSER: E.environment,
  E_CLI_DEP_PDFLIB: E.environment,
  E_CLI_DEP_FONTKIT: E.environment,
  E_CLI_DEP_LINT: E.environment,
  E_CLI_PRESENT_NO_BROWSER: E.environment,
  E_CLI_DEP_MCP: E.environment,
  E_SKILL_SOURCE: E.environment,
  // a path left the project, or the guard refused
  E_FS_OUTSIDE_ROOT: E.security,
  E_FS_SYMLINK_ESCAPE: E.security,
  E_CLI_AGENT_SESSION: E.security,
  E_CLI_MCP_CONFIG_PATH: E.security,
  // everything that went wrong while running
  E_FS_NOT_FOUND: E.failure,
  E_FS_EXISTS: E.failure,
  E_FS_NOT_EMPTY: E.failure,
  E_FS_TOO_LARGE: E.failure,
  E_FS_IO: E.failure,
  E_CLI_SERVE_PORT_IN_USE: E.failure,
  E_CLI_SERVE_NO_BUILD: E.failure,
  E_CLI_SERVE_NET_NOT_ACCEPTED: E.failure,
  E_CLI_NET_OWN_ORIGIN: E.failure,
  E_CLI_EXPORT_FAILED: E.failure,
  E_CLI_HANDOUT_TRUNCATED: E.failure,
  E_CLI_DIFF_READ: E.failure,
  E_CLI_DIFF_NO_GIT: E.failure,
  E_CLI_OPEN_FAILED: E.failure,
  E_CLI_BUNDLE_EMPTY: E.failure,
  E_CLI_EDIT_BODY: E.failure,
  E_CLI_EDIT_NOT_FOUND: E.failure,
  E_CLI_NOT_CONFIRMED: E.failure,
  E_CONNECT_WRITE_PARSE: E.failure,
  E_CONNECT_WRITE_DENIED: E.failure,
  E_SKILL_EXISTS: E.failure,
  E_CLI_UPDATE_FAILED: E.failure,
  E_CLI_NEW_DEFAULTS: E.failure,
  E_CLI_NEW_REQUEST_FILE: E.failure,
};

/** Codes of the other packages are classified by their prefix: all of them describe an invalid deck or file. */
const INVALID_PREFIXES = /^E_(PARSE|SCHEMA|THEME|LINT|RENDER|TEMPLATE|OP|TRUST|FILE)_/;

/** The class of a code, and whether the table names it. Anything unknown is a runtime failure, never invalid. */
export function exitClassOf(code: string): { exit: ExitCode; explicit: boolean } {
  const named = EXIT_BY_CODE[code];
  if (named !== undefined) return { exit: named, explicit: true };
  if (INVALID_PREFIXES.test(code)) return { exit: E.invalid, explicit: true };
  return { exit: E.failure, explicit: false };
}

/** Exit code of the first error: usage 2, deck problems 3, missing tools 4, security 5, anything else 1. */
export function exitCodeFor(problems: readonly Problem[]): ExitCode {
  const first = problems.find((p) => p.severity === 'error');
  return first === undefined ? E.ok : exitClassOf(first.code).exit;
}
