// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { CommandDef } from '../commands/types';

const FORCE = { name: 'force', type: 'boolean', summary: 'Replace existing files.' } as const;
const DECK = {
  name: 'deck',
  summary: 'A deck.md file or a folder with deck.md. Default deck.md.',
} as const;

export const COMMANDS_B: readonly CommandDef[] = [
  {
    name: 'template list',
    summary: 'List project, user and built-in templates.',
    description:
      'Project templates live in ./templates, user templates in ~/.config/pnyx/templates.',
    args: [],
    options: [],
    examples: ['pnyx template list --json'],
    json: '{ templates: [{ name, title, description, origin, variables }] }',
  },
  {
    name: 'template show',
    summary: 'Show a template and its variables.',
    args: [{ name: 'name', required: true, summary: 'Template name.' }],
    options: [],
    examples: ['pnyx template show talk'],
    json: '{ name, title, origin, variables, files: [{ path, bytes }] }',
  },
  {
    name: 'template save',
    summary: 'Save a deck as a template.',
    description:
      'Copies the deck, its theme file and the files it uses. Add {{key}} placeholders to the saved deck.md for each variable.',
    args: [{ name: 'name', required: true, summary: 'Template name.' }, DECK],
    options: [
      {
        name: 'user',
        type: 'boolean',
        summary: 'Save to ~/.config/pnyx/templates instead of ./templates.',
      },
      {
        name: 'title',
        type: 'string',
        value: 'text',
        summary: 'Title shown in the template list.',
      },
      { name: 'description', type: 'string', value: 'text', summary: 'One-line description.' },
      {
        name: 'variable',
        type: 'string',
        multiple: true,
        value: 'key=Label',
        summary: 'Declare a variable. Repeat for several.',
      },
      FORCE,
    ],
    examples: ['pnyx template save pitch --variable title="Deck title"'],
    json: '{ dir, files: [{ path, bytes }] }',
  },
  {
    name: 'template apply',
    summary: 'Create a deck from a template.',
    args: [
      { name: 'name', required: true, summary: 'Template name.' },
      { name: 'dir', summary: 'Target folder. Default the current folder.' },
    ],
    options: [
      {
        name: 'set',
        type: 'string',
        multiple: true,
        value: 'key=value',
        summary: 'Set a variable. Repeat for several.',
      },
      FORCE,
    ],
    examples: ['pnyx template apply pitch new-deck --set title="Q1 review"'],
    json: '{ files: [{ path, bytes }] }',
  },
  {
    name: 'theme list',
    summary: 'List built-in themes and theme files in the project.',
    args: [],
    options: [],
    examples: ['pnyx theme list'],
    json: '{ themes: [{ name, source, mode, label }] }',
  },
  {
    name: 'theme show',
    summary: 'Show a theme with its contrast check.',
    args: [
      {
        name: 'name',
        required: true,
        summary:
          'Built-in theme, or a theme file or folder: the path, <name>.pnyx or <name>/theme.pnyx.',
      },
    ],
    options: [],
    examples: ['pnyx theme show warm-editorial'],
    json: '{ name, theme, contrast }',
  },
  {
    name: 'theme apply',
    summary: 'Restyle a deck with another theme.',
    description:
      'Changes only the theme line in the frontmatter. Slides and notes stay as they are.',
    args: [
      {
        name: 'name',
        required: true,
        summary:
          'Built-in theme, or a theme file or folder: the path, <name>.pnyx or <name>/theme.pnyx.',
      },
      DECK,
    ],
    options: [],
    examples: ['pnyx theme apply clean-light'],
    json: '{ file, theme, previous }',
  },
  {
    name: 'theme new',
    summary: 'Create a theme file from a built-in theme.',
    args: [{ name: 'name', required: true, summary: 'Name of the new theme.' }],
    options: [
      {
        name: 'from',
        type: 'string',
        value: 'theme',
        summary: 'Built-in theme to copy. Default clean-light.',
      },
      FORCE,
    ],
    examples: ['pnyx theme new brand --from clean-light'],
    json: '{ file }',
  },
  {
    name: 'theme import',
    summary: 'Create a theme file from an existing HTML deck or page.',
    description:
      'Reads the page statically: its style elements, linked local stylesheets, custom properties, fonts, radius, gradients and a logo or picture. Scripts, event handlers, remote addresses and imports are counted and never used. The result is a theme pack that maps what fits and a report of what was taken, approximated and not mapped.',
    args: [{ name: 'file', required: true, summary: 'The .html file to read.' }],
    options: [
      {
        name: 'out',
        type: 'string',
        value: 'dir',
        summary: 'Folder of the new theme pack. Default themes/<name>.',
      },
      {
        name: 'name',
        type: 'string',
        value: 'slug',
        summary: 'Name of the theme. Default: the file name.',
      },
      {
        name: 'dry-run',
        type: 'boolean',
        summary: 'Print the report without writing any file.',
      },
      FORCE,
    ],
    examples: ['pnyx theme import reference/index.html --name house --dry-run'],
    json: '{ name, dir, file, dryRun, mode, theme, files: [{ path, bytes }], report: { items: [{ status, field, note }], ignored, counts } }',
  },
];
