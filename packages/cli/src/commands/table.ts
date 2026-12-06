// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { COMMANDS_A } from '../messages/commands-a';
import { COMMAND_INIT } from '../messages/commands-init';
import { COMMAND_NEW } from '../messages/commands-new';
import { COMMANDS_B } from '../messages/commands-b';
import { COMMANDS_D } from '../messages/commands-d';
import { COMMANDS_E } from '../messages/commands-e';
import { COMMANDS_F } from '../messages/commands-f';
import { COMMANDS_C } from '../messages/commands-c';
import type { CommandDef, OptionDef } from './types';

/** Commands that render pages, so they accept the options for the pnyx mark. */
const MARKED = new Set([
  'build',
  'dev',
  'present',
  'lint',
  'render',
  'export pdf',
  'export png',
  'export handout',
  'export pptx',
  'export bundle',
]);

const MARK_OPTIONS: readonly OptionDef[] = [
  {
    name: 'no-watermark',
    type: 'boolean',
    summary: 'Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark.',
  },
];

/** Every command of the binary. Help, completion and the reference pages are generated from it. */
export const COMMAND_TABLE: readonly CommandDef[] = [
  COMMAND_NEW,
  COMMAND_INIT,
  ...COMMANDS_A,
  ...COMMANDS_C,
  ...COMMANDS_B,
  ...COMMANDS_D,
  ...COMMANDS_E,
  ...COMMANDS_F,
].map((def) =>
  MARKED.has(def.name) ? { ...def, options: [...def.options, ...MARK_OPTIONS] } : def,
);

/** Options every command accepts. */
export const GLOBAL_OPTIONS: readonly OptionDef[] = [
  {
    name: 'json',
    type: 'boolean',
    summary: 'Print one compact JSON document on stdout.',
    env: 'PNYX_JSON',
  },
  { name: 'pretty', type: 'boolean', summary: 'Indent the JSON of --json.' },
  { name: 'quiet', short: 'q', type: 'boolean', summary: 'No progress lines on stderr.' },
  {
    name: 'verbose',
    type: 'boolean',
    summary: 'Print stack traces of unexpected errors and the run time.',
    env: 'PNYX_VERBOSE',
  },
  {
    name: 'color',
    type: 'boolean',
    summary: 'Force colour. Turn off with --no-color, NO_COLOR or TERM=dumb.',
  },
  {
    name: 'no-input',
    type: 'boolean',
    summary: 'Never ask a question. A command that needs an answer fails with a hint.',
    env: 'PNYX_INPUT=false',
  },
  {
    name: 'no-banner',
    type: 'boolean',
    summary: 'Do not print the logo.',
    env: 'PNYX_BANNER=false',
  },
  { name: 'cwd', type: 'string', value: 'dir', summary: 'Run as if started in this folder.' },
  {
    name: 'config',
    type: 'string',
    value: 'file',
    summary: 'Config file. Default: found by walking up from the folder.',
  },
  { name: 'help', short: 'h', type: 'boolean', summary: 'Show help.' },
  { name: 'version', short: 'v', type: 'boolean', summary: 'Show the version.' },
];

/** The longest command name that starts the given words, with the words that remain as arguments. */
export function resolveCommand(
  words: readonly string[],
): { def: CommandDef; rest: string[] } | undefined {
  const sorted = [...COMMAND_TABLE].sort(
    (a, b) => b.name.split(' ').length - a.name.split(' ').length,
  );
  for (const def of sorted) {
    const parts = def.name.split(' ');
    if (parts.every((p, i) => words[i] === p)) return { def, rest: words.slice(parts.length) };
  }
  return undefined;
}

/** Group names that are only a prefix, such as `export`, for help. */
export const GROUPS: readonly string[] = [
  ...new Set(
    COMMAND_TABLE.filter((c) => c.name.includes(' ')).map((c) => c.name.split(' ')[0] ?? ''),
  ),
];
