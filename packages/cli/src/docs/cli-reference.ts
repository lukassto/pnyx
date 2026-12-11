// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '@pnyx/app';
import { EXIT_ROWS, configRows } from './tables';
import { ENV_VARS } from '../config/env';
import { COMMAND_TABLE, GLOBAL_OPTIONS } from '../commands/table';
import type { CommandDef, OptionDef } from '../commands/types';
import { exitClassOf } from '../cli/exit';
import { usageLine } from '../cli/help';
import { CLI_CATALOG, CLI_CODES } from '../messages/catalog';
import type { MessageEntry } from '@pnyx/app';

const cell = (text: string): string => text.replace(/\|/g, '\\|');
const table = (head: readonly string[], rows: readonly (readonly string[])[]): string[] => [
  `| ${head.join(' | ')} |`,
  `| ${head.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`),
  '',
];

const flagText = (o: OptionDef): string =>
  `${o.short === undefined ? '' : `\`-${o.short}\`, `}\`--${o.name}${o.type === 'string' ? ` <${o.value ?? 'value'}>` : ''}\``;

/** The summary plus the environment variable that sets the same thing. */
const meaning = (o: OptionDef): string =>
  o.summary + (o.env === undefined ? '' : ` Env: \`${o.env}\`.`);

const optionRows = (options: readonly OptionDef[]): string[][] =>
  options.map((o) => [flagText(o), meaning(o)]);

function commandSection(def: CommandDef): string[] {
  const lines = [`### ${def.name}`, '', def.summary, ''];
  if (def.description !== undefined) lines.push(def.description, '');
  lines.push('```text', usageLine(def), '```', '');
  if (def.args.length > 0)
    lines.push(
      ...table(
        ['Argument', 'Meaning'],
        def.args.map((a) => [
          `\`${a.required === true ? `<${a.name}>` : `[${a.name}]`}\``,
          a.summary,
        ]),
      ),
    );
  if (def.options.length > 0) lines.push(...table(['Option', 'Meaning'], optionRows(def.options)));
  lines.push(
    `With \`--json\`, \`data\` is \`${def.json}\`.`,
    '',
    '```sh',
    ...def.examples,
    '```',
    '',
  );
  return lines;
}

function errorSection(prefix: string, title: string, about: string): string[] {
  const codes = CLI_CODES.filter((c) => c.startsWith(prefix));
  return [
    `### ${title}`,
    '',
    about,
    '',
    ...table(
      ['Code', 'Exit', 'Message', 'Fix'],
      codes.map((c) => {
        const entry: MessageEntry = CLI_CATALOG[c];
        return [`\`${c}\``, String(exitClassOf(c).exit), entry.message, entry.fix ?? ''];
      }),
    ),
  ];
}

/** The CLI reference page. Generated from the command table, the config schema and the catalog. */
export function renderCliReference(): string {
  const groups = [...new Set(COMMAND_TABLE.map((c) => c.name.split(' ')[0]))];
  const lines = [
    '# CLI reference',
    '',
    'The `pnyx` command from `@pnyx/cli`. This page is generated from the command table. Do not edit it by hand.',
    '',
    '## Conventions',
    '',
    '- Every command accepts `--json`. Stdout then holds one compact JSON document and nothing else, with `--pretty` indented. Progress and messages go to stderr, data goes to stdout. JSON never contains escape sequences.',
    '- The JSON shape is `{ "ok": true, "command", "data", "warnings" }` on success and `{ "ok": false, "command", "errors", "warnings" }` on failure. Each problem has `severity`, `code`, `message`, `path`, and `slide`, `line` and `fix` when known. Codes are stable, see [error codes](error-codes.md) and the CLI codes below.',
    '- Names in `data` follow one rule. A list of files is `files`, each entry `{ "path", "bytes" }`. A list of things is the plural noun (`slides`, `problems`). A count is the noun with `Count` (`slideCount`, `pageCount`, `wordCount`). A single written file is `file`. `bytes` is a size.',
    '- Paths are relative to the working folder and must stay inside the project folder. The project folder is the folder of `pnyx.config.yaml`, found by walking up, or the working folder.',
    '- `-` means stdout for the output of `export notes`, `export script` and `export pdf` (`-o -`, not with `--json`) and stdin for the batch of `apply -`. Anywhere else `-o -` is a usage error.',
    '- Colour: `--color` forces it and `--no-color` removes it. Otherwise a non-empty `NO_COLOR` or `TERM=dumb` removes it, `FORCE_COLOR` or `CLICOLOR_FORCE` (not 0) forces it, and without those it is on when the stream is a terminal. Messages go to stderr, so that is the stream that counts.',
    '- Questions are asked only on a terminal. `--no-input` (or `PNYX_INPUT=false`), CI (`CI` is set) and agent sessions turn them off: the command then uses its defaults or fails with the flag that answers the question, such as `--yes`.',
    '- An unknown command, subcommand or option exits 2 and names the nearest one when it is within two edits. `pnyx help <command>` shows the help of a command. `pnyx` alone shows the logo and the commands.',
    '- The banner shows on `pnyx init`, `pnyx new` and `pnyx` with no arguments only, at most once per run, never with `--json`, `--quiet`, `--no-banner`, `PNYX_BANNER=false`, in CI, in an agent session, without a terminal or with `TERM=dumb`. The first command in a terminal tab gets the three-row banner, later ones one line. `NO_COLOR`, `--no-animation` and `--ascii` print it without the short reveal. What else changes on a terminal, and what stays the same in a pipe, is in [terminal output](terminal-output.md).',
    '- `--verbose` or `PNYX_VERBOSE=1` prints stack traces of unexpected errors and the run time. Without it an unexpected error is one line with the address for a report. Ctrl+C prints `Interrupted.` and stops the command, a second Ctrl+C leaves at once.',
    '',
    '## Exit codes',
    '',
    ...table(['Code', 'Meaning'], EXIT_ROWS),
    '## Commands',
    '',
    ...groups.map(
      (g) =>
        `- ${COMMAND_TABLE.filter((c) => c.name.split(' ')[0] === g)
          .map((c) => `[\`${c.name}\`](#${c.name.replace(' ', '-')})`)
          .join(', ')}`,
    ),
    '',
    ...COMMAND_TABLE.flatMap(commandSection),
    '## Options for every command',
    '',
    ...table(['Option', 'Meaning'], optionRows(GLOBAL_OPTIONS)),
    '## Config file',
    '',
    `\`${APP_DEFAULTS.files.config}\` is found by walking up from the working folder. Unknown keys are errors. A flag beats an environment variable, which beats the file, which beats the default. The JSON Schema is \`pnyx.config.schema.json\` in the package, or \`pnyx schema config\`.`,
    '',
    ...table(['Key', 'Type', 'Meaning'], configRows()),
    '## Environment variables',
    '',
    ...table(
      ['Variable', 'Sets', 'Meaning'],
      ENV_VARS.map((v) => [`\`${v.name}\``, `\`${v.sets}\``, v.summary]),
    ),
    '## Error codes of the CLI',
    '',
    ...errorSection('E_CLI_', 'CLI errors', 'Usage, config, missing tools and command failures.'),
    ...errorSection('E_FS_', 'File errors', 'File access, always confined to the project folder.'),
    ...errorSection(
      'E_THEME_IMPORT_',
      'Theme import errors',
      'Reasons `pnyx theme import` refuses a page.',
    ),
  ];
  return `${lines.join('\n').trimEnd()}\n`;
}
