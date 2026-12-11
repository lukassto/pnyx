// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import {
  type MyLayouts,
  type SavedLayout,
  importLayouts,
  readLayouts,
  removeLayout,
  renameLayout,
  setDefaultLayout,
  writeLayouts,
} from '../logic/my-layouts';
import type { Ctx } from './ctx';
import type { LayoutControl } from './layout-control';
import { layoutThumb } from './layout-thumb';

type Item = (label: string, run: () => void, cls?: string) => HTMLButtonElement;

/** The saved layouts as stored, and a change that is kept and announced with undo. */
function store(ctx: Ctx) {
  const { settings, toast, t } = ctx;
  const read = (): MyLayouts => readLayouts(settings.get('myLayouts'));
  const change = (next: MyLayouts, text: string): void => {
    const before = writeLayouts(read());
    settings.write('myLayouts', writeLayouts(next));
    toast.show(text, { label: t('notes.undo'), run: () => settings.write('myLayouts', before) });
  };
  return { read, change };
}

/** The name of a saved layout, which turns into a field to rename it. Enter keeps, Escape gives up. */
function renamer(ctx: Ctx, l: SavedLayout, done: (name: string | null) => void): HTMLInputElement {
  const input = h(ctx.env.doc, 'input', {
    type: 'text',
    class: 'pnx-idea pnx-lname-edit',
    value: l.name,
    'aria-label': ctx.t('mine.rename'),
    maxlength: 40,
  });
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') done(input.value);
    else if (e.key === 'Escape') {
      e.preventDefault();
      done(null);
    }
  });
  input.addEventListener('blur', () => done(input.value));
  return input;
}

/** One card of a saved layout: thumbnail, name, default mark, and apply, rename, default, delete. */
function mineCard(
  ctx: Ctx,
  l: SavedLayout,
  isDefault: boolean,
  d: { apply(): void; item: Item; redraw(): void },
): HTMLElement {
  const { t } = ctx;
  const { read, change } = store(ctx);
  const name = h(ctx.env.doc, 'span', { class: 'pnx-lname' }, l.name);
  const card = h(
    ctx.env.doc,
    'div',
    { class: 'pnx-srow pnx-lcard pnx-lmine', 'data-id': l.id },
    layoutThumb(ctx, l.tree),
    h(
      ctx.env.doc,
      'div',
      { class: 'pnx-ltext' },
      name,
      isDefault ? h(ctx.env.doc, 'span', { class: 'pnx-lbadge' }, t('mine.isDefault')) : null,
    ),
  );
  const rename = (): void => {
    const input = renamer(ctx, l, (value) => {
      if (value !== null && value.trim() !== '' && value !== l.name)
        change(renameLayout(read(), l.id, value), t('toast.mineRenamed', { name: value.trim() }));
      else d.redraw();
    });
    name.replaceWith(input);
    input.focus();
    input.select();
  };
  card.append(
    h(
      ctx.env.doc,
      'div',
      { class: 'pnx-lactions' },
      d.item(t('mine.apply'), d.apply, 'pnx-btn pnx-small'),
      d.item(t('mine.rename'), rename, 'pnx-btn pnx-small'),
      d.item(
        t(isDefault ? 'mine.noDefault' : 'mine.setDefault'),
        () =>
          change(
            setDefaultLayout(read(), isDefault ? null : l.id),
            t(isDefault ? 'toast.mineNoDefault' : 'toast.mineDefault', { name: l.name }),
          ),
        'pnx-btn pnx-small',
      ),
      d.item(
        t('mine.delete'),
        () => change(removeLayout(read(), l.id), t('toast.mineDeleted', { name: l.name })),
        'pnx-btn pnx-small pnx-danger',
      ),
    ),
  );
  return card;
}

/** Save the current layout under a name, and bring layouts in and out as JSON. */
function mineTools(ctx: Ctx, layout: LayoutControl, item: Item): HTMLElement {
  const { env, t, toast } = ctx;
  const { read, change } = store(ctx);
  const name = h(env.doc, 'input', {
    type: 'text',
    class: 'pnx-idea',
    placeholder: t('mine.namePlaceholder'),
    'aria-label': t('mine.saveAs'),
    maxlength: 40,
  });
  const save = (): void => {
    layout.saveMine(name.value.trim() || undefined);
    name.value = '';
  };
  name.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') save();
  });
  const file = h(env.doc, 'input', {
    type: 'file',
    accept: 'application/json,.json',
    hidden: true,
  });
  file.addEventListener('change', () => {
    void file.files?.[0]?.text().then((raw) => {
      const { list, added } = importLayouts(read(), raw, () => env.randomId());
      if (added === 0) return void toast.show(t('toast.mineImportNone'));
      change(list, t('toast.mineImported', { n: added }));
    });
    file.value = '';
  });
  const exportAll = (): void => {
    const blob = new env.win.Blob([writeLayouts(read())], { type: 'application/json' });
    const a = h(env.doc, 'a', {
      href: env.win.URL.createObjectURL(blob),
      download: 'pnyx-layouts.json',
    });
    a.click();
    toast.show(t('toast.mineExported', { n: read().items.length }));
  };
  return h(
    env.doc,
    'div',
    { class: 'pnx-srow pnx-lsave' },
    name,
    item(t('mine.saveAs'), save, 'pnx-btn pnx-small'),
    item(t('mine.export'), exportAll, 'pnx-btn pnx-small'),
    item(t('mine.import'), () => file.click(), 'pnx-btn pnx-small'),
    file,
  );
}

/** The My layouts tab: save the current one, then every saved layout as a card. Refilled on every change. */
export function mineSection(
  ctx: Ctx,
  layout: LayoutControl,
  item: Item,
  close: () => void,
): { el: HTMLElement; fill(): void } {
  const { env, t, settings } = ctx;
  const list = h(env.doc, 'div', { class: 'pnx-lgrid pnx-lmine-list' });
  const fill = (): void => {
    const mine = readLayouts(settings.get('myLayouts'));
    list.replaceChildren(
      ...(mine.items.length === 0
        ? [h(env.doc, 'p', { class: 'pnx-shint pnx-srow' }, t('mine.empty'))]
        : mine.items.map((l) =>
            mineCard(ctx, l, mine.default === l.id, {
              apply: () => {
                close();
                layout.useMine(l.id);
              },
              item,
              redraw: fill,
            }),
          )),
    );
  };
  settings.subscribe((id) => {
    if (id === null || id === 'myLayouts') fill();
  });
  const el = h(
    env.doc,
    'section',
    { class: 'pnx-ssection' },
    h(env.doc, 'h3', {}, t('mine.title')),
    mineTools(ctx, layout, item),
    list,
  );
  fill();
  return { el, fill };
}
