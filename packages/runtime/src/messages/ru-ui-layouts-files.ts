// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Layout window: layout files of the dev server and layouts kept in the browser Russian. */
export const ruUiLayoutsFiles = {
  'ui.lw.files.pending': 'Раскладки только в этом браузере: {n}',
  'ui.lw.files.pendingSub':
    'Сохраните их как файлы .pnyx, тогда их найдёт любой браузер и любая презентация. Раскладки других проектов остаются в этом браузере.',
  'ui.lw.files.migrate': 'Сохранить как файлы',
  'ui.lw.files.migrated': 'Раскладки сохранены как файлы: {n}',
  'ui.lw.files.migrateFailed': 'Не сохранены, остаются в этом браузере: {n}',
  'ui.lw.files.failed': 'Не удалось записать файл раскладки. Список заново прочитан с диска.',
} as const;
