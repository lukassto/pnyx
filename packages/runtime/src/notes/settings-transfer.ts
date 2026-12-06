// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import { h } from '../dom/h';
import {
  DEFAULT_LOOK,
  LOOK_FIELDS,
  type Look,
  PROFILES,
  exportLook,
  importLook,
  profileOf,
} from '../logic/look';
import { LOCAL_FIELDS, type Local } from '../logic/presenter';
import { type Settings, localOf, lookOf } from '../logic/settings';
import type { Ctx } from './ctx';
import type { Rows } from './settings-rows';

/** Write a whole look in one change: values equal to the default are removed, so reset arrows stay hidden. */
function putLook(settings: Ctx['settings'], look: Look): void {
  for (const f of LOOK_FIELDS) {
    const v = look[f.id];
    settings.write(f.id, v === f.fallback ? null : v, true);
  }
  settings.refresh(null);
}

/** Write presenter settings the same way. */
function putLocal(settings: Settings, local: Partial<Local>): void {
  for (const f of LOCAL_FIELDS) {
    const v = local[f.id];
    if (v !== undefined) settings.write(f.id, v === f.fallback ? null : v, true);
  }
  settings.refresh(null);
}

/** Change the look (and presenter settings, for an import) as a whole and say so, with undo. */
function change(ctx: Ctx, look: Look, message: string, local: Partial<Local> = {}): void {
  const before = lookOf(ctx.settings);
  const beforeLocal = localOf(ctx.settings);
  putLook(ctx.settings, look);
  putLocal(ctx.settings, local);
  ctx.toast.show(
    message,
    {
      label: ctx.t('notes.undo'),
      run: () => {
        putLook(ctx.settings, before);
        putLocal(ctx.settings, beforeLocal);
      },
    },
    NOTES.marks.undoMs,
  );
}

/** Projector and Laptop, one click each. The pressed one is the profile the look matches. */
export function profileBar(ctx: Ctx, rows: Rows): { el: HTMLElement; sync(): void } {
  const { env, t, settings } = ctx;
  const names = ['projector', 'laptop'] as const;
  const buttons = names.map((name) => {
    const b = h(env.doc, 'button', { type: 'button', class: 'pnx-seg' }, t(`set.profile.${name}`));
    b.addEventListener('click', () =>
      change(
        ctx,
        { ...DEFAULT_LOOK, ...PROFILES[name] },
        t('toast.profile', { name: t(`set.profile.${name}`) }),
      ),
    );
    return b;
  });
  const el = h(
    env.doc,
    'div',
    { class: 'pnx-seg-group pnx-profiles', role: 'group', 'aria-label': t('set.profile') },
    ...buttons,
  );
  return {
    el,
    sync: () => {
      const now = profileOf(lookOf(settings));
      buttons.forEach((b, i) => {
        b.classList.toggle('is-on', names[i] === now);
        b.setAttribute('aria-pressed', String(names[i] === now));
      });
      rows.sync();
    },
  };
}

/** Apply settings text from a file, a drop or a paste. Refused with the issue named, or applied with undo. */
function applyImported(ctx: Ctx, text: string): boolean {
  const res = importLook(text);
  if (!res.ok) {
    ctx.toast.show(ctx.t(`set.import.${res.issue}`, { field: res.field ?? '' }));
    return false;
  }
  change(ctx, res.look, ctx.t('set.import.done'), res.local);
  return true;
}

/** Export settings and Import settings: a `.pnyx` file to save and to open, or the same text to copy and paste. */
export function transferRow(ctx: Ctx): HTMLElement {
  const { env, t, settings, toast } = ctx;
  const { doc, win } = env;
  const text = (): string => exportLook(lookOf(settings), localOf(settings));
  const btn = (label: string, run: () => void): HTMLButtonElement => {
    const b = h(doc, 'button', { type: 'button', class: 'pnx-btn pnx-small' }, label);
    b.addEventListener('click', run);
    return b;
  };
  const file = h(doc, 'input', { type: 'file', accept: NOTES.settingsFile.accept, hidden: true });
  const paste = h(doc, 'textarea', {
    class: 'pnx-paste',
    rows: 3,
    placeholder: t('set.import.paste'),
    'aria-label': t('set.import.paste'),
  });
  paste.addEventListener('keydown', (e) => e.stopPropagation());
  file.addEventListener('change', () => {
    const f = file.files?.[0];
    if (f) void f.text().then((text) => applyImported(ctx, text));
  });
  const el = h(
    doc,
    'div',
    { class: 'pnx-transfer' },
    btn(t('set.export'), () => {
      const url = win.URL.createObjectURL(new Blob([text()], { type: 'application/json' }));
      h(doc, 'a', { href: url, download: NOTES.settingsFile.name }).click();
      env.clock.after(NOTES.marks.flashMs, () => win.URL.revokeObjectURL(url));
      toast.show(t('set.export.done'));
    }),
    btn(t('set.export.copy'), () => {
      void win.navigator.clipboard.writeText(text()).then(
        () => toast.show(t('set.export.copied')),
        () => toast.show(t('toast.copyFailed')),
      );
    }),
    btn(t('set.import'), () => file.click()),
    btn(t('set.import.apply'), () => {
      if (applyImported(ctx, paste.value)) paste.value = '';
    }),
    file,
    paste,
  );
  return el;
}

/** A `.pnyx` file dropped anywhere on the settings panel is read as settings. */
export function bindDrop(ctx: Ctx, panel: HTMLElement): void {
  panel.addEventListener('dragover', (e) => e.preventDefault());
  panel.addEventListener('drop', (e) => {
    e.preventDefault();
    const f = e.dataTransfer?.files[0];
    if (f) void f.text().then((text) => applyImported(ctx, text));
  });
}
