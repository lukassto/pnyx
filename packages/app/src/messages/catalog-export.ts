// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';

/** Codes of the handout, PowerPoint, bundle, diff, dev and present features. */
export const EXPORT_CATALOG = {
  E_CLI_DEP_FONTKIT: {
    message:
      'The handout has text that the standard PDF fonts cannot show, and the font library @cantoo/fontkit is not installed.',
    fix: 'Run `npm install @cantoo/fontkit`, or use the layout `grid`, which has no text.',
  },
  E_CLI_HANDOUT_TRUNCATED: {
    message: 'The notes of {count} slide(s) were cut to fit their place on the handout.',
    fix: 'Use `--layout notes-only` for the full text, or a smaller `--per-page`.',
  },
  E_CLI_DIFF_READ: {
    message: 'Could not read "{what}" for the diff: {detail}',
    fix: 'Pass a deck.md path inside the project or a git ref such as HEAD:deck.md.',
  },
  E_CLI_DIFF_NO_GIT: {
    message: 'The ref "{what}" needs git, which could not be run: {detail}',
    fix: 'Install git, or compare two files instead of a ref.',
  },
  E_CLI_OPEN_FAILED: {
    message: 'Could not open the browser: {detail}',
    fix: 'Open the speaker page by hand: {url}',
  },
  E_CLI_PRESENT_NO_BROWSER: {
    message: '{browser} was not found on this computer.',
    fix: 'Install it, point to it with --browser-path <file>, or use --browser auto.',
  },
  E_CLI_PRESENT_BROWSER_PATH: {
    message: '--browser-path "{path}" cannot be used: {detail}',
    fix: 'Pass the full path of an installed browser together with --browser chrome, edge, brave or firefox.',
  },
  E_CLI_BUNDLE_EMPTY: {
    message: 'The build produced no files to put in the bundle.',
    fix: 'Run `pnyx validate` to see why the deck did not build.',
  },
} as const satisfies Record<string, MessageEntry>;
