// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { parseArgs } from 'node:util';
import { fail, ok } from '@pnyx/core';
import { COMMAND_TABLE, GLOBAL_OPTIONS, GROUPS, resolveCommand } from '../commands/table';
import type { CommandDef, OptionDef, ParsedArgs } from '../commands/types';
import { APP_DEFAULTS } from '@pnyx/app';
import { cliFailWith, cliProblem } from '../problems';
import type { Res } from '@pnyx/app';
import { didYouMean } from './suggest';

export type Parsed =
  | { readonly kind: 'home' }
  | { readonly kind: 'help'; readonly command: string | undefined }
  | { readonly kind: 'version' }
  | {
      readonly kind: 'run';
      readonly def: CommandDef;
      readonly args: ParsedArgs;
    };

const GLOBAL_BOOLEANS = new Set(
  GLOBAL_OPTIONS.filter((o) => o.type === 'boolean').flatMap((o) => [
    `--${o.name}`,
    `--no-${o.name}`,
    ...(o.short === undefined ? [] : [`-${o.short}`]),
  ]),
);

/** Global options that take a value: `--cwd dir validate` still finds the command. */
const GLOBAL_VALUES = new Set(
  GLOBAL_OPTIONS.filter((o) => o.type === 'string').map((o) => `--${o.name}`),
);

const toParseArgs = (options: readonly OptionDef[]) =>
  Object.fromEntries(
    options.flatMap((o) => [
      [
        o.name,
        {
          type: o.type,
          ...(o.short === undefined ? {} : { short: o.short }),
          ...(o.multiple === true ? { multiple: true } : {}),
        },
      ],
    ]),
  );

/** Leading words up to the first option. The command name is always before the options. */
function leadingWords(argv: readonly string[]): string[] {
  const words: string[] = [];
  let skipValue = false;
  for (const token of argv) {
    if (skipValue) {
      skipValue = false;
      continue;
    }
    if (token.startsWith('-') && token !== '-') {
      // Global options may stand before the command, skip them so `--config x build` still finds `build`.
      if (words.length === 0 && GLOBAL_BOOLEANS.has(token)) continue;
      if (words.length === 0 && GLOBAL_VALUES.has(token)) {
        skipValue = true;
        continue;
      }
      if (
        words.length === 0 &&
        /^--[^=]+=/.test(token) &&
        GLOBAL_VALUES.has(token.split('=')[0] ?? '')
      )
        continue;
      break;
    }
    words.push(token);
  }
  return words;
}

/** The option name an `util.parseArgs` error is about, without dashes. */
const optionIn = (message: string): string =>
  /'-{1,2}([^'\s=]+)/.exec(message)?.[1]?.replace(/^no-/, '') ?? '';

function parseOptions(
  argv: readonly string[],
  options: readonly OptionDef[],
  command: string,
  prefix: string,
): Res<{ positionals: string[]; values: ParsedArgs['values'] }> {
  let parsed;
  try {
    parsed = parseArgs({
      args: [...argv],
      options: toParseArgs(options),
      allowPositionals: true,
      allowNegative: true,
      strict: true,
    });
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    const detail = raw.split('. To specify')[0] ?? '';
    const candidates = options.map((o) => o.name);
    return fail([
      cliProblem('E_CLI_USAGE_UNKNOWN_OPTION', {
        detail,
        help: `${[prefix, command].filter((w) => w !== '').join(' ')} --help`,
        did: didYouMean(optionIn(raw), candidates).replace(/"([^"]+)"/, '"--$1"'),
      }),
    ]);
  }
  const values = new Map<string, ParsedArgs['values'][string]>(Object.entries(parsed.values));
  for (const o of options) {
    // With allowNegative, `--no-launch` arrives as `launch: false` even when `no-launch` is the option.
    const positive = o.name.startsWith('no-') ? o.name.slice(3) : undefined;
    if (
      positive !== undefined &&
      values.get(positive) === false &&
      !options.some((x) => x.name === positive)
    ) {
      values.set(o.name, true);
      values.delete(positive);
    }
  }
  return ok({ positionals: parsed.positionals, values: Object.fromEntries(values) });
}

/** Commands and groups whose first word looks like what the person typed. */
const commandWords = (): string[] => [
  ...new Set(COMMAND_TABLE.map((c) => c.name.split(' ')[0] ?? '')),
  'help',
];

function unknownCommand(words: readonly string[]): Res<never> {
  const [head, sub] = words;
  if (head !== undefined && sub !== undefined && GROUPS.includes(head)) {
    const subs = COMMAND_TABLE.filter((c) => c.name.startsWith(`${head} `)).map(
      (c) => c.name.split(' ')[1] ?? '',
    );
    return cliFailWith('E_CLI_USAGE_UNKNOWN_SUBCOMMAND', {
      name: sub,
      group: head,
      did: didYouMean(sub, subs),
    });
  }
  return cliFailWith('E_CLI_USAGE_UNKNOWN_COMMAND', {
    name: words.join(' '),
    did: didYouMean(head ?? '', commandWords()),
  });
}

const hasAny = (argv: readonly string[], ...names: string[]): boolean =>
  names.some((n) => argv.includes(n));

/** Help for a group or topic word, or the unknown-command error with a hint. */
function helpTopic(topic: readonly string[]): Res<Parsed> {
  if (topic.length === 0) return ok({ kind: 'help', command: undefined });
  const hit = resolveCommand(topic);
  if (hit !== undefined) return ok({ kind: 'help', command: hit.def.name });
  if (topic.length === 1 && GROUPS.includes(topic[0] ?? ''))
    return ok({ kind: 'help', command: topic[0] });
  return unknownCommand(topic);
}

/** Checks the positionals of a resolved command against its declared arguments. */
function checkArguments(def: CommandDef, positionals: readonly string[]): Res<never> | undefined {
  const missing = def.args.filter((a) => a.required === true)[positionals.length];
  if (missing !== undefined)
    return cliFailWith('E_CLI_USAGE_MISSING_ARGUMENT', { name: missing.name, command: def.name });
  const extra = positionals[def.args.length];
  if (extra !== undefined)
    return cliFailWith('E_CLI_USAGE_EXTRA_ARGUMENT', { value: extra, command: def.name });
  return undefined;
}

/**
 * Splits the command line into a command and its options with `util.parseArgs`. Options are strict:
 * an unknown option is an error with a hint, never silently ignored. With no command at all the
 * global options are checked the same way.
 */
export function parseCommandLine(argv: readonly string[]): Res<Parsed> {
  const wantsHelp = hasAny(argv, '--help', '-h');
  if (hasAny(argv, '--version', '-v')) return ok({ kind: 'version' });
  const words = leadingWords(argv);
  if (words.length === 0) {
    const bare = parseOptions(argv, GLOBAL_OPTIONS, '', APP_DEFAULTS.bin);
    if (!bare.ok) return bare;
    return ok(wantsHelp ? { kind: 'help', command: undefined } : { kind: 'home' });
  }
  if (words[0] === 'help') return helpTopic(words.slice(1));
  const found = resolveCommand(words);
  if (found === undefined) {
    // A lone group word such as `export` shows the group's help instead of an error.
    const group = words.length === 1 && (GROUPS.includes(words[0] ?? '') || wantsHelp);
    return group ? ok({ kind: 'help', command: words[0] }) : unknownCommand(words);
  }
  if (wantsHelp) return ok({ kind: 'help', command: found.def.name });
  const options = [
    ...GLOBAL_OPTIONS.filter((g) => !found.def.options.some((o) => o.name === g.name)),
    ...found.def.options,
  ];
  const parsed = parseOptions(argv, options, found.def.name, APP_DEFAULTS.bin);
  if (!parsed.ok) return parsed;
  const positionals = parsed.value.positionals.slice(found.def.name.split(' ').length);
  const bad = checkArguments(found.def, positionals);
  if (bad !== undefined) return bad;
  return ok({
    kind: 'run',
    def: found.def,
    args: { positionals, values: parsed.value.values },
  });
}
