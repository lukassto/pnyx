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
const output = (value: string, summary: string): OptionDef => ({
  name: 'output',
  short: 'o',
  type: 'string',
  value,
  summary,
});

export const COMMANDS_F: readonly CommandDef[] = [
  {
    name: 'export handout',
    summary: 'Export a printable handout PDF with slide thumbnails and notes.',
    description:
      'Slide thumbnails come from screenshots, the notes from the speaker notes of the deck. Needs Playwright and @cantoo/pdf-lib, except for the layout notes-only, which needs only the PDF library. Text outside Latin (Cyrillic, for one) also needs @cantoo/fontkit.',
    args: [DECK],
    options: [
      {
        name: 'layout',
        type: 'string',
        value: 'name',
        summary:
          'slides-notes (thumbnail and notes, default), notes-only (text only) or grid (thumbnails with lines for your own notes).',
      },
      {
        name: 'per-page',
        type: 'string',
        value: 'number',
        summary: 'Slides per page: 2, 3, 4 or 6. Default 3 for slides-notes and 6 for grid.',
      },
      { name: 'paper', type: 'string', value: 'size', summary: 'a4 (default) or letter.' },
      {
        name: 'date',
        type: 'string',
        value: 'text',
        summary: 'Print a date in the header: today, or any text such as 2026-12-02.',
      },
      output('file', 'PDF file. Default dist/handout.pdf.'),
      THEME,
    ],
    examples: [
      'pnyx export handout',
      'pnyx export handout --layout grid --per-page 6 --date today',
    ],
    json: '{ file, pageCount, slideCount, layout, bytes }',
  },
  {
    name: 'export pptx',
    summary: 'Export a PowerPoint file made of slide images with the notes attached.',
    description:
      'One full-slide image per slide, the speaker notes in the notes field and the slide titles as slide names. The slides are pictures and cannot be edited. For venues that insist on PowerPoint. Needs Playwright, nothing else.',
    args: [DECK],
    options: [
      output('file', 'PPTX file. Default dist/deck.pptx.'),
      {
        name: 'quality',
        type: 'string',
        value: '1-100',
        summary: 'Use JPEG at this quality instead of lossless PNG. Smaller files.',
      },
      THEME,
    ],
    examples: ['pnyx export pptx', 'pnyx export pptx --quality 85 -o venue.pptx'],
    json: '{ file, slideCount, format, bytes }',
  },
  {
    name: 'export bundle',
    summary: 'Export a zip of the built deck that opens from a folder.',
    description:
      'index.html, notes.html and the files they use, as they are in the build folder. Unzip it and open index.html: no server and no browser tool is needed. Unlike `build --single-file`, the files stay apart.',
    args: [DECK],
    options: [output('file', 'Zip file. Default dist/deck.zip.'), THEME],
    examples: ['pnyx export bundle -o share.zip'],
    json: '{ file, files: [{ path, bytes }], bytes }',
  },
  {
    name: 'diff',
    summary: 'Compare two decks slide by slide.',
    description:
      'Compares by slide id and reports added, removed, moved and changed slides with the changed fields and notes, plus theme and meta changes. Each side is a deck.md file or a git revision such as HEAD:deck.md. With --visual it renders the changed slides before and after into one PNG (needs Playwright). Exit code 0 either way.',
    args: [
      {
        name: 'a',
        required: true,
        summary: 'The older deck: a file or a git ref such as HEAD:deck.md.',
      },
      { name: 'b', required: true, summary: 'The newer deck: a file or a git ref.' },
    ],
    options: [
      {
        name: 'visual',
        type: 'boolean',
        summary: 'Render the changed slides side by side into a PNG.',
      },
      output('file', 'PNG file for --visual. Default dist/diff.png.'),
      THEME,
    ],
    examples: ['pnyx diff HEAD:deck.md deck.md', 'pnyx diff old/deck.md deck.md --visual --json'],
    json: '{ a, b, meta, added, removed, moved, changed, visual }',
  },
];
