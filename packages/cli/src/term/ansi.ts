// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** The control sequences the CLI draws with. Everything that moves the cursor goes through here. */
export const ANSI = {
  reset: '\u001b[0m',
  hideCursor: '\u001b[?25l',
  showCursor: '\u001b[?25h',
  /** Synchronized output: the terminal paints the frame at once. Terminals without it ignore it. */
  syncStart: '\u001b[?2026h',
  syncEnd: '\u001b[?2026l',
  pasteOn: '\u001b[?2004h',
  pasteOff: '\u001b[?2004l',
  /** Erases from the cursor to the end of the line, and the whole line. */
  eraseLine: '\u001b[K',
  eraseWholeLine: '\r\u001b[2K',
  eraseBelow: '\u001b[J',
  /** Clears the screen and the scrollback and puts the cursor home. */
  clearScreen: '\u001b[2J\u001b[3J\u001b[H',
  up: (n: number): string => (n > 0 ? `\u001b[${n}A` : ''),
  /** Opens an OSC 8 hyperlink to `url`, or closes the open one when `url` is empty. */
  link: (url: string): string => `\u001b]8;;${url}\u001b\\`,
} as const;
