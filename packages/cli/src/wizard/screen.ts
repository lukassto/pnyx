// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Terminal control sequences the wizard draws with. */
export const SCREEN = {
  syncStart: '\u001b[?2026h',
  syncEnd: '\u001b[?2026l',
  hideCursor: '\u001b[?25l',
  showCursor: '\u001b[?25h',
  pasteOn: '\u001b[?2004h',
  pasteOff: '\u001b[?2004l',
  eraseLine: '\u001b[K',
  eraseBelow: '\u001b[J',
  up: (n: number): string => `\u001b[${n}A`,
} as const;

/** Redraws `lines` over the `previous` lines of the last draw, in one synchronized write. */
export function frame(lines: readonly string[], previous: number): string {
  const body = lines.map((l) => `${l}${SCREEN.eraseLine}\n`).join('');
  return (
    SCREEN.syncStart +
    SCREEN.hideCursor +
    (previous > 0 ? SCREEN.up(previous) : '') +
    '\r' +
    body +
    (lines.length < previous ? SCREEN.eraseBelow : '') +
    SCREEN.syncEnd
  );
}

/** Erases the last `previous` lines and puts the cursor at their start. */
export const erase = (previous: number): string =>
  `${previous > 0 ? SCREEN.up(previous) : ''}\r${SCREEN.eraseBelow}`;
