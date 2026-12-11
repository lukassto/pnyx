// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { COMMANDS_A } from '../messages/commands-a';
import { COMMAND_INIT } from '../messages/commands-init';
import { COMMAND_NEW } from '../messages/commands-new';
import { COMMAND_SKILL_INSTALL } from '../messages/commands-skill';
import { COMMANDS_B } from '../messages/commands-b';
import { COMMANDS_D } from '../messages/commands-d';
import { COMMANDS_E } from '../messages/commands-e';
import { COMMANDS_F } from '../messages/commands-f';
import { COMMANDS_C } from '../messages/commands-c';
import { COMMANDS_SCENE } from '../messages/commands-scene';
import { ASPECT_OPTION, SCALE_OPTION, SIZE_OPTION } from '../messages/commands-stage';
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

/** Commands that render a deck and take `--aspect`. */
const STAGED = new Set(['build', 'dev', 'present', 'lint', 'render', 'export pdf', 'export png']);

/** Exports that take `--size`. `render` has its own `--size`, the browser window of each image. */
const SIZED = new Set(['export pdf', 'export png']);

/** Commands that build a deck and can show content from the network, once the owner accepted a host. */
const NETWORKED = new Set(['build', 'dev', 'present', 'serve', 'lint']);

const NETWORK_OPTIONS: readonly OptionDef[] = [
  {
    name: 'accept-network',
    type: 'string',
    multiple: true,
    value: 'hosts',
    summary:
      'Hosts the deck may load content from: youtube, vimeo or exact origins such as https://example.org, separated by commas (plain http only for this computer). No wildcards. Default: none. Env: PNYX_ACCEPT_NETWORK. Config: network.accept (presets only, a project file may not name origins).',
  },
];

/** Commands that build a deck, so the owner can set free mode for them with a flag. */
const TRUST_OPTIONS: readonly OptionDef[] = [
  {
    name: 'trust',
    type: 'string',
    value: 'level',
    summary:
      'Free mode: build at this trust level, strict, extended or custom, without a grant in the deck, and cap a deck that asks for more. Fit, density and word limits become warnings above strict. Refused in an agent session. Env: PNYX_TRUST. Config: trust.default (strict or extended in a project file).',
  },
];

/** Every command of the binary. Help, completion and the reference pages are generated from it. */
export const COMMAND_TABLE: readonly CommandDef[] = [
  COMMAND_NEW,
  COMMAND_INIT,
  COMMAND_SKILL_INSTALL,
  ...COMMANDS_A,
  ...COMMANDS_C,
  ...COMMANDS_B,
  ...COMMANDS_D,
  ...COMMANDS_E,
  ...COMMANDS_F,
  ...COMMANDS_SCENE,
].map((def) => ({
  ...def,
  options: [
    ...def.options,
    ...(STAGED.has(def.name) ? [ASPECT_OPTION, SCALE_OPTION] : []),
    ...(SIZED.has(def.name) ? [SIZE_OPTION] : []),
    ...(MARKED.has(def.name) ? MARK_OPTIONS : []),
    ...(NETWORKED.has(def.name) ? [...NETWORK_OPTIONS, ...TRUST_OPTIONS] : []),
  ],
}));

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
  {
    name: 'no-animation',
    type: 'boolean',
    summary: 'No spinners, no banner reveal, no lines that update in place.',
    env: 'PNYX_ANIMATION=false',
  },
  {
    name: 'ascii',
    type: 'boolean',
    summary: 'Draw with ASCII characters only, for terminals without Unicode.',
    env: 'PNYX_ASCII=true',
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
