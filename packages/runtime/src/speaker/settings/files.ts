// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_SPEAKER_FOLDERS_PROJECT,
  ENV_SPEAKER_FOLDERS_USER,
  ENV_SPEAKER_TOAST_LIFE_MS,
} from '../../config/generated';
import { NOTES } from '../../config/notes';
import { LOOK_FIELDS, exportLook, importLook } from '../../logic/look';
import { LOCAL_FIELDS, type Local } from '../../logic/presenter';
import { type SettingId, lookOf } from '../../logic/settings';
import { btn, el, icon } from '../kit/dom';
import type { Ui } from '../ui';
import type { Ctl, CtlInput } from './types';

const FIELDS: readonly SettingId[] = [...LOOK_FIELDS, ...LOCAL_FIELDS].map((f) => f.id);

/** The presenter settings as they stand, for the settings file. */
const localOf = (ui: Ui): Local =>
  Object.fromEntries(LOCAL_FIELDS.map((f) => [f.id, ui.settings.get(f.id)])) as Local;

/** The settings file text: the product's `.pnyx` settings container. */
export const settingsFileText = (ui: Ui): string => exportLook(lookOf(ui.settings), localOf(ui));

/** Stored texts of every look and presenter field, to put back with `restore`. */
function snapshot(ui: Ui): ReadonlyMap<SettingId, string | null> {
  return new Map(FIELDS.map((id) => [id, ui.settings.raw(id)]));
}

function restore(ui: Ui, saved: ReadonlyMap<SettingId, string | null>): void {
  for (const [id, raw] of saved) ui.settings.write(id, raw, true);
  ui.settings.refresh(null);
}

/**
 * Apply settings file text. A bad file is refused with its issue in a toast and nothing changes;
 * a good one is applied as a whole, with the number of changed settings and Undo.
 */
export function importSettingsText(ui: Ui, text: string): boolean {
  const { t, settings } = ui;
  const res = importLook(text);
  if (!res.ok) {
    const key =
      res.issue === 'json' || res.issue === 'kind'
        ? 'ui.settings.files.notFile'
        : `set.import.${res.issue}`;
    ui.toast(t(key, { field: res.field ?? '' }));
    return false;
  }
  const before = snapshot(ui);
  const values: Readonly<Record<string, string>> = { ...res.look, ...res.local };
  let n = 0;
  for (const f of [...LOOK_FIELDS, ...LOCAL_FIELDS]) {
    const v = values[f.id];
    if (v === undefined) continue;
    if (settings.get(f.id) !== v) n++;
    settings.write(f.id, v === f.fallback ? null : v, true);
  }
  settings.refresh(null);
  ui.toast(t('ui.settings.files.imported', { n }), { undo: () => restore(ui, before) });
  return true;
}

/** Save the settings file through a download link. */
/** Download the settings file, with a toast. */
export function exportSettingsFile(ui: Ui): void {
  const { win, doc } = ui.env;
  const url = win.URL.createObjectURL(
    new Blob([settingsFileText(ui)], { type: 'application/json' }),
  );
  el(doc, 'a', { href: url, download: NOTES.settingsFile.name }).click();
  ui.kit.clock.after(ENV_SPEAKER_TOAST_LIFE_MS, () => win.URL.revokeObjectURL(url));
  ui.toast(ui.t('ui.settings.files.exported', { name: NOTES.settingsFile.name }));
}

/** Read the first file of a list as settings. */
function readFirst(ui: Ui, files: FileList | null | undefined): void {
  const f = files?.[0];
  if (f) void f.text().then((text) => importSettingsText(ui, text));
}

/** Export, Import, the drop zone and the layout folders of the Sync and files tab. */
export function filesCtl({ ui }: CtlInput): Ctl {
  const { doc, t } = ui;
  const input = el(doc, 'input', { type: 'file', accept: NOTES.settingsFile.accept, hidden: true });
  input.addEventListener('change', () => {
    readFirst(ui, input.files);
    input.value = '';
  });
  const choose = el(doc, 'a', { href: '#' }, t('ui.settings.files.choose'));
  choose.addEventListener('click', (e) => {
    e.preventDefault();
    input.click();
  });
  const drop = el(doc, 'div', { class: 'pnx-ui-drop' }, t('ui.settings.files.drop'), choose);
  const over = (e: DragEvent): void => {
    e.preventDefault();
    drop.classList.add('over');
  };
  drop.addEventListener('dragenter', over);
  drop.addEventListener('dragover', over);
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    readFirst(ui, e.dataTransfer?.files);
  });
  const buttons = el(
    doc,
    'div',
    { class: 'pnx-ui-filebtns' },
    btn(doc, '', [icon(doc, 'down'), t('ui.settings.files.export')], () => exportSettingsFile(ui)),
    btn(doc, '', [icon(doc, 'up'), t('ui.settings.files.import')], () => input.click()),
  );
  const paths = el(
    doc,
    'div',
    { class: 'pnx-ui-paths' },
    el(doc, 'div', {}, ENV_SPEAKER_FOLDERS_USER),
    el(doc, 'div', {}, ENV_SPEAKER_FOLDERS_PROJECT),
  );
  return { el: el(doc, 'div', { class: 'pnx-ui-files' }, buttons, drop, paths, input) };
}
