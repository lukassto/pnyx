// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Layout window: layout files of the dev server and layouts kept in the browser German. */
export const deUiLayoutsFiles = {
  'ui.lw.files.pending': 'Layouts nur in diesem Browser: {n}',
  'ui.lw.files.pendingSub':
    'Speichere sie als .pnyx-Dateien, dann findet sie jeder Browser und jedes Deck. Layouts anderer Projekte bleiben in diesem Browser.',
  'ui.lw.files.migrate': 'Als Dateien speichern',
  'ui.lw.files.migrated': 'Als Dateien gespeicherte Layouts: {n}',
  'ui.lw.files.migrateFailed': 'Nicht gespeicherte Layouts, weiter in diesem Browser: {n}',
  'ui.lw.files.failed':
    'Eine Layout-Datei konnte nicht geschrieben werden. Die Liste wurde neu von der Festplatte gelesen.',
} as const;
