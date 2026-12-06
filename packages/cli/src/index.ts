// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point `@pnyx/cli`. The `pnyx` command is `bin.js`; this module is for tests and tools.
export { run } from './main';
export { COMMAND_TABLE, GLOBAL_OPTIONS } from './commands/table';
export type { CommandDef, OptionDef, ArgDef } from './commands/types';
export type { Host, FoundConfig, LogOptions } from './cli/host';
export { CLI_CATALOG, CLI_CODES } from './messages/catalog';
export type { CliCode } from './messages/catalog';
export { CLI_DEFAULTS } from './config/defaults';
export type { Problem, Res } from '@pnyx/app';
