// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/**
 * Every row of the help overlay. The overlay is generated from this list. The test in
 * tests/logic/keymap.test.ts maps one sample key of each row through `mapKey` and checks the row
 * against docs/reference/keyboard.md, so the help cannot promise a key that does nothing.
 */
interface KeyRow {
  readonly keys: string;
  readonly label: string;
  readonly page: 'both' | 'deck' | 'notes';
}

export interface KeyGroup {
  readonly title: string;
  readonly rows: readonly KeyRow[];
}

const row = (keys: string, label: string, page: KeyRow['page'] = 'both'): KeyRow => ({
  keys,
  label,
  page,
});

export const KEY_GROUPS: readonly KeyGroup[] = [
  {
    title: 'help.groupShow',
    rows: [
      row('→ ↓ PgDn Space Enter', 'key.next'),
      row('← ↑ PgUp ⇧Space ⌫', 'key.prev'),
      row('Home End', 'key.firstLast'),
      row('B .', 'key.blackout'),
      row('W ,', 'key.whiteout'),
      row('F F5', 'key.fullscreen'),
      row('G O', 'key.overview'),
      row('0-9 Enter', 'key.goto'),
      row('V', 'key.view'),
      row('S', 'key.speaker', 'deck'),
      row('U', 'key.demo'),
      row('K', 'key.media'),
      row('⇧P Pause', 'key.motion'),
      row('?', 'key.help'),
      row('Esc', 'key.escape'),
    ],
  },
  {
    title: 'help.groupDraw',
    rows: [
      row('P', 'key.pointer', 'notes'),
      row('L', 'key.laser', 'notes'),
      row('D', 'key.pen', 'notes'),
      row('H', 'key.highlighter', 'notes'),
      row('E', 'key.eraser', 'notes'),
      row('M', 'key.mark', 'notes'),
      row('X', 'key.pins', 'notes'),
      row('1 2 3 4', 'key.colors', 'notes'),
      row('Z', 'key.undo', 'notes'),
      row('⇧Z Y', 'key.redo', 'notes'),
      row('C', 'key.clear', 'notes'),
      row('Del', 'key.unmark', 'notes'),
      row('⇧Del', 'key.clearMarks', 'notes'),
    ],
  },
  {
    title: 'help.groupNotes',
    rows: [
      row('+ -', 'key.font', 'notes'),
      row('T', 'key.timer', 'notes'),
      row('R', 'key.timerReset', 'notes'),
      row('⌥ 1 2 3', 'key.tabs', 'notes'),
      row('⇧E', 'key.edit', 'notes'),
      row('S', 'key.mode', 'notes'),
      row('Ctrl+K ⌘K', 'key.palette', 'notes'),
      row('⇧L', 'key.layouts', 'notes'),
      row('A', 'key.layout', 'notes'),
      row('⇧A', 'key.side', 'notes'),
      row('[ ]', 'key.split', 'notes'),
      row('N', 'key.nextPreview', 'notes'),
      row('⇧PgDn ⇧PgUp', 'key.notesScroll', 'notes'),
    ],
  },
];
