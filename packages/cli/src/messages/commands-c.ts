// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { CommandDef, OptionDef } from '../commands/types';

const THEME: OptionDef = {
  name: 'theme',
  type: 'string',
  value: 'name|file',
  summary: 'Built-in theme name or theme file path. Overrides the deck.',
  env: 'PNYX_THEME',
};
const DECK = {
  name: 'deck',
  summary: 'A deck.md file or a folder with deck.md. Default deck.md.',
} as const;

export const COMMANDS_C: readonly CommandDef[] = [
  {
    name: 'export pdf',
    summary: 'Export the deck as a PDF.',
    description:
      'Uses the browser print path with the page size from the stylesheet. Steps, outline and notes need @cantoo/pdf-lib.',
    args: [DECK],
    options: [
      {
        name: 'output',
        short: 'o',
        type: 'string',
        value: 'file',
        summary: 'PDF file. Default dist/deck.pdf.',
      },
      { name: 'with-steps', type: 'boolean', summary: 'One page per build step.' },
      {
        name: 'range',
        type: 'string',
        value: 'slides',
        summary: 'Slides to export, such as 2-5 or 1,4.',
      },
      { name: 'notes', type: 'boolean', summary: 'Speaker notes as annotations.' },
      { name: 'outline', type: 'boolean', summary: 'PDF outline from the slide titles.' },
      THEME,
    ],
    examples: ['pnyx export pdf --with-steps --outline'],
    json: '{ file, pageCount, bytes }',
  },
  {
    name: 'export png',
    summary: 'Export one PNG per slide.',
    args: [DECK],
    options: [
      {
        name: 'output',
        short: 'o',
        type: 'string',
        value: 'dir',
        summary: 'Folder for the images. Default dist/png.',
      },
      { name: 'slide', type: 'string', value: 'id', summary: 'Export one slide by id.' },
      THEME,
    ],
    examples: ['pnyx export png -o slides'],
    json: '{ files: [{ path, bytes }] }',
  },
  {
    name: 'export notes',
    summary: 'Export the speaker notes as markdown.',
    args: [DECK],
    options: [
      {
        name: 'output',
        short: 'o',
        type: 'string',
        value: 'file',
        summary: 'File. Default dist/notes.md.',
      },
    ],
    examples: ['pnyx export notes'],
    json: '{ file, slideCount, wordCount }',
  },
  {
    name: 'export script',
    summary: 'Export a speaker script with slide titles and timings.',
    args: [DECK],
    options: [
      {
        name: 'output',
        short: 'o',
        type: 'string',
        value: 'file',
        summary: 'File. Default dist/script.md.',
      },
    ],
    examples: ['pnyx export script'],
    json: '{ file, slideCount, wordCount }',
  },
];
