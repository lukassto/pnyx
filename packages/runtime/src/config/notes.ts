// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_NOTES_EDIT_DEBOUNCE_MS,
  ENV_NOTES_FLASH_MS,
  ENV_NOTES_SETTINGS_FILE,
  ENV_NOTES_STORE_DELAY_MS,
  ENV_NOTES_UNDO_MS,
  ENV_PATHS_CAPABILITIES,
  ENV_DEV_FILES_EDIT_SCRIPT,
  ENV_DEV_FILES_LIVE,
} from './generated';

/** The folder of the sync paths, without the leading slash. The dev files sit in it. */
const SLASH = ENV_PATHS_CAPABILITIES.lastIndexOf('/');
const DIR = ENV_PATHS_CAPABILITIES.slice(1, SLASH);

/** Tunables of the speaker page only, kept out of the deck bundle. */
export const NOTES = {
  marks: {
    /** Toasts with an undo stay long enough to be reached, and pause while hovered. */
    undoMs: ENV_NOTES_UNDO_MS,
    flashMs: ENV_NOTES_FLASH_MS,
    storeDelayMs: ENV_NOTES_STORE_DELAY_MS,
  },
  /** The settings file: a `.pnyx` container of kind `settings`. */
  settingsFile: { name: ENV_NOTES_SETTINGS_FILE, accept: '.pnyx,application/json' },
  edit: { debounceMs: ENV_NOTES_EDIT_DEBOUNCE_MS },
  dev: {
    /** The injected live script marks a page as served by `pnyx dev`. The API base derives from it. */
    liveSuffix: `${DIR}/${ENV_DEV_FILES_LIVE}`,
    capabilities: ENV_PATHS_CAPABILITIES.slice(SLASH + 1),
    /** The editing bundle, served by the dev server next to the live script. */
    script: ENV_DEV_FILES_EDIT_SCRIPT,
  },
} as const;
