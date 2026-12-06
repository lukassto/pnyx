// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { CommandDef, OptionDef } from '../commands/types';

const YES: OptionDef = {
  name: 'yes',
  short: 'y',
  type: 'boolean',
  summary: 'Confirm in advance, for a run without a terminal.',
};

export const COMMANDS_E: readonly CommandDef[] = [
  {
    name: 'update',
    summary: 'Say whether a newer pnyx exists and how to get it. Never changes anything.',
    description:
      'Asks the npm registry once for the newest version. It detects how pnyx was installed (npx, local, global, plugin, bundle) and prints the exact command. It does not replace itself. --check prints one line and exits 0 whether or not a newer version exists (use --json and data.newer in scripts); a registry that cannot be reached exits 1. Refused in an agent session unless --check.',
    args: [],
    options: [
      {
        name: 'check',
        type: 'boolean',
        summary: 'Print one line and exit 0. Allowed in an agent session.',
      },
      {
        name: 'changelog',
        type: 'boolean',
        summary: 'Also fetch the changelog and show what changed, with security entries marked.',
      },
    ],
    examples: ['pnyx update --check', 'pnyx update --changelog'],
    json: '{ installed, latest, newer, tags, install: { method, manager }, commands, changelog }',
  },
  {
    name: 'migrate',
    summary: 'Upgrade files with an older format version.',
    description:
      'Every command reads older formats in memory, so this is optional. With --write it shows a diff, keeps a backup <file>.bak-<UTC> next to each file, replaces the file atomically and asks first. A file with a newer format is refused. --check exits 1 when something needs upgrading. Refused in an agent session with --write.',
    args: [
      {
        name: 'path',
        summary:
          'A file or a folder to look at. Default: every file with a format version in the project.',
      },
    ],
    options: [
      {
        name: 'check',
        type: 'boolean',
        summary: 'Report and exit 1 when something needs upgrading.',
      },
      { name: 'dry-run', type: 'boolean', summary: 'Show the diff and write nothing.' },
      { name: 'write', type: 'boolean', summary: 'Write the upgrade after a confirmation.' },
      YES,
    ],
    examples: ['pnyx migrate --check', 'pnyx migrate --dry-run', 'pnyx migrate --write'],
    json: '{ mode, checkedCount, items: [{ file, format, from, to, diff, backup? }], written }',
  },
  {
    name: 'mcp config',
    summary: 'Print the config of an MCP client for the pnyx server.',
    description:
      'Prints by default and writes nothing. With --output <path> it saves the snippet to a new file after you confirmed the path on the terminal. It never overwrites, never creates folders and refuses settings and hook files of agents. --remove prints the steps that take the server out again.',
    args: [
      {
        name: 'client',
        required: true,
        summary:
          'Client id, for example claude-code, cursor, vscode, codex. Use generic (or any) for every other MCP client.',
      },
    ],
    options: [
      { name: 'pin', type: 'string', value: 'version', summary: 'Pin the package to a version.' },
      {
        name: 'output',
        short: 'o',
        type: 'string',
        value: 'file',
        summary: 'Save the first snippet to this new file.',
      },
      { name: 'remove', type: 'boolean', summary: 'Print the steps that remove the server.' },
      YES,
    ],
    examples: [
      'pnyx mcp config claude-code --pin 0.1.0',
      'pnyx mcp config cursor --output .cursor/mcp.json',
      'pnyx mcp config generic',
    ],
    json: '{ client, label, snippets: [{ label, kind, where, text }], caveat, file?, removal? }',
  },
  {
    name: 'completion',
    summary: 'Print a shell completion script.',
    description:
      'Generated from the command table. Prints only, for example: pnyx completion zsh > ~/.zfunc/_pnyx. Without a shell it uses the one in $SHELL. The scripts complete command names, options, theme names and the slide ids of the deck in the folder.',
    args: [{ name: 'shell', summary: 'bash, zsh or fish. Default: the shell in $SHELL.' }],
    options: [
      {
        name: 'list',
        type: 'string',
        value: 'slides|themes',
        summary: 'Print the values for completion, one per line, instead of a script.',
      },
    ],
    examples: [
      'pnyx completion bash',
      'pnyx completion fish > ~/.config/fish/completions/pnyx.fish',
    ],
    json: '{ shell, script } or { list, values }',
  },
];
