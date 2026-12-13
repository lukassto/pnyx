// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { CommandDef, OptionDef } from '../commands/types';

const FORCE: OptionDef = { name: 'force', type: 'boolean', summary: 'Replace existing files.' };

export const COMMANDS_D: readonly CommandDef[] = [
  {
    name: 'apply',
    summary: 'Apply a batch of operations to a deck.',
    description:
      'The batch is a JSON file with an operations list. It is applied completely or not at all, and the deck is written in canonical form. An operation that raises the trust level needs --confirm-trust, which you give only after the person who owns the deck agreed.',
    args: [
      { name: 'batch', required: true, summary: 'JSON file with the operations.' },
      { name: 'deck', summary: 'A deck.md file or a folder with deck.md. Default deck.md.' },
    ],
    options: [
      { name: 'dry-run', type: 'boolean', summary: 'Show the changes and write nothing.' },
      {
        name: 'confirm-trust',
        type: 'boolean',
        summary: 'Allow a batch that raises the trust level.',
      },
    ],
    examples: ['pnyx apply changes.json --dry-run', 'pnyx apply changes.json --confirm-trust'],
    json: '{ file, applied, diff: [{ kind, message }] }',
  },
  {
    name: 'layout list',
    summary: 'List the layouts of the built-in slide types and of the project.',
    args: [],
    options: [],
    examples: ['pnyx layout list --json'],
    json: '{ layouts: [{ type, source, fields }] }',
  },
  {
    name: 'layout show',
    summary: 'Print the fields of one slide type and a valid deck.md block to copy.',
    description:
      'Read this for each slide type you use instead of the whole layout reference. A trailing ? marks an optional field. An unknown type names the nearest one.',
    args: [{ name: 'type', required: true, summary: 'Slide type, such as table or cards.' }],
    options: [],
    examples: ['pnyx layout show table'],
    json: '{ type, fields: [{ name, required, shape }], block }',
  },
  {
    name: 'layout new',
    summary: 'Create a layout folder with layout.pnyx, layout.html and layout.css.',
    args: [{ name: 'name', required: true, summary: 'Layout name.' }],
    options: [FORCE],
    examples: ['pnyx layout new big-number'],
    json: '{ files: [{ path, bytes }] }',
  },
  {
    name: 'component new',
    summary: 'Create a component script. It needs the custom trust level.',
    args: [{ name: 'name', required: true, summary: 'Component name.' }],
    options: [FORCE],
    examples: ['pnyx component new counter'],
    json: '{ files: [{ path, bytes }] }',
  },
  {
    name: 'icons add',
    summary: 'Add an SVG icon to the project.',
    description: 'The SVG must have a viewBox and no scripts, styles or external references.',
    args: [{ name: 'file', required: true, summary: 'SVG file inside the project.' }],
    options: [
      { name: 'name', type: 'string', value: 'name', summary: 'Icon name. Default the file name.' },
      FORCE,
    ],
    examples: ['pnyx icons add logo.svg --name logo'],
    json: '{ file, name, replacesBuiltin }',
  },
  {
    name: 'schema',
    summary: 'Print a JSON Schema for editor autocomplete.',
    args: [
      {
        name: 'name',
        required: true,
        summary:
          'One of config, deck, frontmatter, slide, theme, template, layout, marks, session, batch, settings, presenter-layout.',
      },
    ],
    options: [],
    examples: ['pnyx schema config > pnyx.config.schema.json'],
    json: '{ name, schema }',
  },
  {
    name: 'doctor',
    summary:
      'Check Node, the browser, optional packages, the project files, the licence and the install.',
    description:
      'Prints the warnings and failures and a count of the checks that passed, or every check with --all. --json always lists every check. Every check has a stable id, see docs/reference/doctor-checks.md. The exit code is 1 when a check fails. Warnings and information do not change it. The check for a newer version asks the registry once, only with --update-check.',
    args: [],
    options: [
      {
        name: 'update-check',
        type: 'boolean',
        summary: 'Also ask the npm registry once for a newer version.',
      },
      { name: 'timing', type: 'boolean', summary: 'Show how long each check took.' },
      {
        name: 'all',
        type: 'boolean',
        summary: 'List every check. By default only warnings and failures are listed.',
      },
    ],
    examples: ['pnyx doctor --json', 'pnyx doctor --update-check'],
    json: '{ checks: [{ id, status, detail, fix?, ms? }], healthy }',
  },
  {
    name: 'mcp',
    summary: 'Start the MCP server from `@pnyx/mcp`.',
    description: 'Runs over stdio. Prints how to install the package when it is missing.',
    args: [],
    options: [],
    examples: ['pnyx mcp'],
    json: '{ started }',
  },
];
