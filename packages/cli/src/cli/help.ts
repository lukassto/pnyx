// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS, fill } from '@pnyx/app';
import { ENV_VARS } from '../config/env';
import { ui } from '../messages/ui';
import { COMMAND_TABLE, GLOBAL_OPTIONS } from '../commands/table';
import { HELP_EXAMPLES, HELP_GROUPS } from '../messages/help-groups';
import type { ArgDef, CommandDef, OptionDef } from '../commands/types';

const flag = (o: OptionDef): string =>
  `${o.short === undefined ? '    ' : `-${o.short}, `}--${o.name}${o.type === 'string' ? ` <${o.value ?? 'value'}>` : ''}`;

const argText = (a: ArgDef): string => (a.required === true ? `<${a.name}>` : `[${a.name}]`);

export const usageLine = (def: CommandDef): string =>
  [
    APP_DEFAULTS.bin,
    def.name,
    ...def.args.map(argText),
    ...(def.options.length > 0 ? ['[options]'] : []),
  ].join(' ');

function table(rows: readonly (readonly [string, string])[], indent = '  '): string[] {
  const width = Math.max(0, ...rows.map(([left]) => left.length));
  return rows.map(([left, right]) => `${indent}${left.padEnd(width)}  ${right}`);
}

function commandHelp(def: CommandDef): string {
  const lines = [
    def.summary,
    ...(def.description === undefined ? [] : ['', def.description]),
    '',
    ui('helpUsage'),
    `  ${usageLine(def)}`,
  ];
  if (def.args.length > 0)
    lines.push('', ui('helpArguments'), ...table(def.args.map((a) => [argText(a), a.summary])));
  const options = [...def.options, ...GLOBAL_OPTIONS];
  lines.push('', ui('helpOptions'), ...table(options.map((o) => [flag(o), o.summary])));
  if (def.examples.length > 0)
    lines.push('', ui('helpExamples'), ...def.examples.map((e) => `  ${e}`));
  return `${lines.join('\n')}\n`;
}

function groupHelp(group: string): string {
  const members = COMMAND_TABLE.filter((c) => c.name.startsWith(`${group} `));
  const lines = [
    fill(ui('helpGroup'), { group }),
    '',
    ...table(members.map((c) => [c.name, c.summary])),
  ];
  return `${lines.join('\n')}\n`;
}

/** The heads of the command names in a help group, one row each: a command, or `group ...` for several. */
function groupRows(heads: readonly string[]): [string, string][] {
  return heads.map((head): [string, string] => {
    const single = COMMAND_TABLE.find((c) => c.name === head);
    if (single !== undefined) return [single.name, single.summary];
    const names = COMMAND_TABLE.filter((c) => c.name.startsWith(`${head} `)).map(
      (c) => c.name.split(' ')[1] ?? '',
    );
    return [`${head} ...`, fill(ui('helpGroupSummary'), { names: names.join(', ') })];
  });
}

function rootHelp(version: string): string {
  const lines = [
    `${APP_DEFAULTS.bin} ${version}`,
    ui('tagline'),
    '',
    ui('helpUsage'),
    `  ${APP_DEFAULTS.bin} <command> [options]`,
    '',
    ui('helpExamples'),
    ...HELP_EXAMPLES.map((e) => `  ${e}`),
  ];
  for (const group of HELP_GROUPS)
    lines.push('', ui(group.title), ...table(groupRows(group.heads)));
  lines.push(
    '',
    ui('helpGlobal'),
    ...table(GLOBAL_OPTIONS.map((o) => [flag(o), o.summary])),
    '',
    ui('helpEnv'),
    ...table(ENV_VARS.map((v) => [v.name, v.summary])),
    '',
    ui('helpMore'),
  );
  return `${lines.join('\n')}\n`;
}

export function helpFor(command: string | undefined, version: string): string {
  if (command === undefined) return rootHelp(version);
  const def = COMMAND_TABLE.find((c) => c.name === command);
  return def === undefined ? groupHelp(command) : commandHelp(def);
}
