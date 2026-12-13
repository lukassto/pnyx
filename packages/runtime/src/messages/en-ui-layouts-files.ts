// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Layout window: layout files of the dev server and layouts kept in the browser English. */
export const enUiLayoutsFiles = {
  'ui.lw.files.pending': 'Layouts in this browser only: {n}',
  'ui.lw.files.pendingSub':
    'Save them as .pnyx files so every browser and every deck finds them. Layouts of other projects stay in this browser.',
  'ui.lw.files.migrate': 'Save as files',
  'ui.lw.files.migrated': 'Layouts saved as files: {n}',
  'ui.lw.files.migrateFailed': 'Layouts not saved, still in this browser: {n}',
  'ui.lw.files.failed': 'A layout file could not be written. The list was read again from disk.',
} as const;
