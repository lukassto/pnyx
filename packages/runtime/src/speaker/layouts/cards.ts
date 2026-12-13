// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { btn, el, ibtn, icon } from '../kit/dom';
import type { IconName } from '../kit/icon-data';
import { panelsIn } from '../logic/tree';
import { type Lx, SCOPE_ICON, scopeIcon, scopeUsed } from './acts';
import { type Entry, filePath, keyOf, usedAgo, ymd } from './logic';
import { thumbTree } from './thumb';

/** What a card needs from the window: its state and how to redraw. */
export interface CardHost {
  readonly rename: () => string | null;
  readonly setRename: (key: string | null) => void;
  readonly dirty: boolean;
  readonly redraw: () => void;
  /** Download the layout as a `.pnyx` file and copy its path. */
  readonly reveal: (e: Entry) => void;
  readonly copyPath: (e: Entry) => void;
}

/** The file a saved layout is shown to live in. */
export const pathOf = (e: Entry): string => {
  const real = e.item?.meta?.path;
  return typeof real === 'string' && real !== ''
    ? real
    : filePath(e.scope, e.name ?? '', e.meta?.projectName ?? '');
};

/** The details popover of a layout: where it lives, its panels, and what can be done with it. */
function layDetails(x: Lx, h: CardHost, e: Entry, anchor: Element): void {
  const { ui, core, edits } = x;
  const { doc, t } = ui;
  const mine = e.kind === 'mine';
  const other = e.scope === 'other';
  const dl = el(doc, 'dl');
  const row = (k: string, v: string, mono = false): void => {
    dl.append(el(doc, 'dt', {}, k), el(doc, 'dd', { class: mono ? 'm' : null }, v));
  };
  if (mine && e.meta) {
    const a = usedAgo(e.meta.used, core.p.now());
    row(t('ui.lw.det.file'), pathOf(e), true);
    row(t('ui.lw.det.project'), other ? e.meta.projectName : core.p.project.name);
    row(t('ui.lw.det.modified'), e.meta.modified ? ymd(e.meta.modified) : '');
    row(t('ui.lw.det.lastUsed'), t(`ui.lw.last.${a.k}`, { n: a.n }));
  } else {
    row(t('ui.lw.det.file'), t('ui.lw.det.noFile'));
    row(t('ui.lw.det.usedFor'), core.descOf(e));
  }
  row(
    t('ui.lw.det.panels'),
    panelsIn(e.tree)
      .map((id) => t(`ui.panel.${id}`))
      .join(', '),
  );
  if (e.miss.length)
    row(t('ui.lw.det.missing'), t('ui.lw.det.missingVal', { list: e.miss.join(', ') }));
  const acts = el(doc, 'div', { class: 'acts' });
  const A = (label: string, i: IconName, f: () => void, cls = ''): HTMLButtonElement =>
    btn(doc, `sm ${cls}`.trim(), [icon(doc, i), label], () => {
      ui.pops.closeAll();
      f();
    });
  if (other)
    acts.append(
      A(t('ui.lw.act.copyProject'), 'copy', () => edits.copy(e, 'project', false), 'pri'),
      A(t('ui.lw.act.copyMine'), 'person', () => edits.copy(e, 'user', false)),
    );
  else if (mine && e.meta) {
    const toProject = e.meta.scope === 'user';
    acts.append(
      A(t('ui.lw.act.rename'), 'pen', () => {
        h.setRename(e.key);
        h.redraw();
      }),
      A(t('ui.lw.act.duplicate'), 'copy', () => edits.copy(e, e.meta?.scope ?? 'user', true)),
      A(
        t(toProject ? 'ui.lw.act.toProject' : 'ui.lw.act.toMine'),
        toProject ? 'folder' : 'person',
        () => edits.move(e),
      ),
      A(t(e.def ? 'ui.lw.act.clearDefault' : 'ui.lw.act.setDefault'), 'target', () =>
        edits.toggleDefault(e),
      ),
      A(t('ui.lw.act.reveal'), 'folder', () => h.reveal(e)),
      A(t('ui.lw.act.copyPath'), 'copy', () => h.copyPath(e)),
      A(t('ui.lw.act.delete'), 'trash', () => edits.remove(e), 'danger'),
    );
  } else
    acts.append(
      A(t('ui.lw.act.use'), 'check', () => core.use(e.key), 'pri'),
      A(t('ui.lw.act.copyAsMine'), 'copy', () => edits.copy(e, 'user', false)),
    );
  const box = el(
    doc,
    'div',
    { class: 'pnx-ui-ldet' },
    el(
      doc,
      'div',
      { class: 'hd' },
      el(doc, 'span', {}, icon(doc, SCOPE_ICON[e.scope])),
      core.nameOf(e),
    ),
    el(doc, 'p', { class: 'pnx-ui-hint' }, t(`ui.lw.scope.${e.scope}Sub`)),
    dl,
    acts,
  );
  ui.pops.open(anchor, box, { align: 'end' });
}

/** The name of a card, or the field that renames it. */
function nameField(x: Lx, h: CardHost, e: Entry): HTMLElement {
  const { doc } = x.ui;
  if (h.rename() !== e.key) return el(doc, 'b', {}, x.core.nameOf(e));
  const inp = el(doc, 'input', { value: e.name ?? '' });
  inp.addEventListener('keydown', (ev) => {
    ev.stopPropagation();
    if (ev.key === 'Enter') inp.blur();
    if (ev.key === 'Escape') {
      h.setRename(null);
      h.redraw();
    }
  });
  inp.addEventListener('blur', () => {
    if (h.rename() !== e.key) return;
    h.setRename(null);
    const v = inp.value.trim();
    if (v && v !== e.name) x.edits.rename(e, v);
    else h.redraw();
  });
  return inp;
}

/** The text in the foot of a card: built in, the project it comes from, or scope and last use. */
function footText(x: Lx, e: Entry): string {
  const { t } = x.ui;
  if (e.kind === 'preset') return t('ui.lw.scope.preset');
  if (e.scope === 'other') return t('ui.lw.from', { project: e.meta?.projectName ?? '' });
  return scopeUsed(x, e);
}

/** The warning in a card that names the panels this version lacks. */
function missBadge(x: Lx, e: Entry): HTMLElement {
  const { doc, t } = x.ui;
  return el(
    doc,
    'span',
    {
      class: 'warnb',
      'data-tip': t('ui.lw.missTip', { list: e.miss.join(', ') }),
      'data-sub': t('ui.lw.missSub'),
    },
    icon(doc, 'warn'),
    t('ui.lw.missBadge'),
  );
}

/** One layout card: thumbnail, name with its badges, description or tags, scope, pin and more. */
export function card(x: Lx, h: CardHost, e: Entry): HTMLElement {
  const { ui, core, edits } = x;
  const { doc, t, prefs } = ui;
  const cur = keyOf(prefs.get('layoutId')) === e.key;
  const other = e.scope === 'other';
  const pinned = prefs.get('pins').includes(e.key);
  const c = el(doc, 'div', {
    class: 'pnx-ui-lc2',
    role: 'button',
    tabindex: 0,
    'data-key': e.key,
    'aria-current': String(cur),
    'data-other': other,
  });
  c.addEventListener('click', (ev) => {
    if ((ev.target as Element).closest('button,input')) return;
    if (other) layDetails(x, h, e, c);
    else core.use(e.key);
  });
  c.addEventListener('dblclick', (ev) => {
    if (!(ev.target as Element).closest('b') || e.kind !== 'mine' || other) return;
    h.setRename(e.key);
    h.redraw();
  });
  const meta = el(doc, 'div', { class: 'meta' });
  if (e.kind === 'preset') meta.append(core.descOf(e));
  else if (e.tags.length) meta.append(...e.tags.map((g) => el(doc, 'span', { class: 'tag' }, g)));
  else if (!e.miss.length) meta.append(el(doc, 'span', { class: 'notags' }, t('ui.lw.noTags')));
  if (e.miss.length) meta.append(missBadge(x, e));
  const foot = el(
    doc,
    'div',
    { class: 'cfoot' },
    scopeIcon(x, e.scope, 'sci'),
    el(doc, 'span', { class: 'ft' }, footText(x, e)),
  );
  if (!other)
    foot.append(
      ibtn(
        doc,
        'star',
        t(pinned ? 'ui.lw.unpin' : 'ui.lw.pin'),
        () => {
          edits.togglePin(e.key);
          h.redraw();
        },
        { class: 'q', 'aria-pressed': String(pinned), 'data-sub': t('ui.lw.pinSub') },
      ),
    );
  foot.append(
    ibtn(doc, 'more', t('ui.lw.more'), (ev) => layDetails(x, h, e, ev.currentTarget as Element), {
      class: 'q',
    }),
  );
  const nmr = el(
    doc,
    'div',
    { class: 'nmr' },
    nameField(x, h, e),
    cur && h.dirty
      ? el(doc, 'span', { class: 'pnx-ui-dirtydot', 'data-tip': t('ui.lw.changedSince') })
      : null,
    cur ? el(doc, 'span', { class: 'badge' }, t('ui.lw.current')) : null,
    e.def
      ? el(
          doc,
          'span',
          { class: 'badge dim', 'data-tip': t('ui.lw.defaultTip') },
          t('ui.lw.default'),
        )
      : null,
  );
  c.append(el(doc, 'div', { class: 'th' }, thumbTree(doc, e.tree)), nmr, meta, foot);
  return c;
}
