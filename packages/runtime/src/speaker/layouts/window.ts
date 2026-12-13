// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { writeLayouts } from '../../logic/my-layouts';
import { writePnyx } from '../../logic/pnyx-file';
import { seg } from '../kit/controls';
import { el, ibtn, icon } from '../kit/dom';
import type { IconName } from '../kit/icon-data';
import type { Lx } from './acts';
import { type CardHost, pathOf } from './cards';
import type { Entry } from './logic';
import { slug } from './logic';
import { type LayoutsView, type ViewId, layoutsTab, panelsTab, viewTab } from './tabs';

type Tab = 'layouts' | 'panels' | 'view';
const TABS: readonly (readonly [Tab, IconName])[] = [
  ['layouts', 'layout'],
  ['panels', 'sliders'],
  ['view', 'eye'],
];
/** How long the download link of a revealed file lives. */
const REVOKE_MS = 1000;

/** The Layout window, drawn into its overlay. */
export interface LayoutWindow {
  /** Draw it again, when it is open. */
  readonly refresh: () => void;
  readonly render: () => void;
}

/** Download one layout as a `.pnyx` file, the way the settings export writes layouts. */
function download(x: Lx, e: Entry): void {
  const { env, doc } = x.ui;
  const item = x.core.list().items.find((i) => i.id === e.id);
  if (!item) return;
  const text = writePnyx(
    'layouts',
    JSON.parse(writeLayouts({ items: [item], default: null })) as Record<string, unknown>,
  );
  const url = env.win.URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  el(doc, 'a', { href: url, download: `${slug(item.name)}.pnyx` }).click();
  env.clock.after(REVOKE_MS, () => {
    env.win.URL.revokeObjectURL(url);
  });
}

/** Build the Layout window: tabs for layouts, panels and views. `view` gives the View tab commands. */
// eslint-disable-next-line max-lines-per-function -- the window keeps its tab, filters and rename state in one closure.
export function createLayoutWindow(x: Lx, view: Partial<Record<ViewId, () => void>>): LayoutWindow {
  const { ui } = x;
  const { doc, t } = ui;
  const lm = ui.ovl.modal('layout');
  let tab: Tab = 'layouts';
  let renaming: string | null = null;
  const v: LayoutsView = { filter: 'all', query: '', sort: 'recent', view: 'grid' };
  const host: Omit<CardHost, 'dirty'> = {
    rename: () => renaming,
    setRename: (k) => {
      renaming = k;
    },
    redraw: () => {
      render();
    },
    reveal: (e) => {
      download(x, e);
      ui.toast(t('ui.lw.revealed', { path: pathOf(e) }));
    },
    copyPath: (e) => {
      ui.env.win.navigator.clipboard
        .writeText(pathOf(e))
        .then(() => ui.toast(t('ui.lw.pathCopied')))
        .catch(() => ui.toast(t('ui.status.copyFailed')));
    },
  };
  const body = el(doc, 'div', { class: 'pnx-ui-lbody' });
  const renderBody = (): void => {
    body.replaceChildren(
      ...(tab === 'layouts'
        ? layoutsTab(x, v, host)
        : tab === 'panels'
          ? panelsTab(x)
          : viewTab(x, view)),
    );
  };
  const nav = (): HTMLElement =>
    el(
      doc,
      'div',
      { class: 'pnx-ui-ltabs' },
      el(doc, 'div', { class: 'ttl' }, t('ui.lw.title')),
      TABS.map(([k, i]) =>
        el(
          doc,
          'button',
          {
            type: 'button',
            class: 'pnx-ui-navb',
            'aria-selected': String(tab === k),
            onclick: () => {
              tab = k;
              render();
            },
          },
          el(doc, 'span', {}, icon(doc, i)),
          t(`ui.lw.tab.${k}`),
        ),
      ),
      el(doc, 'div', { class: 'note' }, t('ui.lw.navNote')),
    );
  const tool = (): HTMLElement => {
    const q = el(doc, 'input', { type: 'text', placeholder: t('ui.lw.search'), value: v.query });
    q.addEventListener('input', () => {
      v.query = q.value;
      renderBody();
    });
    q.addEventListener('keydown', (e) => {
      e.stopPropagation();
    });
    const sort = seg(
      doc,
      [
        ['recent', t('ui.lw.sortRecent')],
        ['name', t('ui.lw.sortName')],
      ],
      v.sort,
      (s) => {
        v.sort = s;
        renderBody();
      },
    );
    const grid = seg(
      doc,
      [
        ['grid', t('ui.lw.grid')],
        ['list', t('ui.lw.list')],
      ],
      v.view,
      (s) => {
        v.view = s;
        renderBody();
      },
    );
    return el(
      doc,
      'div',
      { class: 'pnx-ui-lw-tool' },
      el(doc, 'label', { class: 'pnx-ui-search' }, icon(doc, 'search'), q),
      el(doc, 'span', { style: 'flex:1' }),
      el(doc, 'span', { class: 'pnx-ui-hint' }, t('ui.lw.sort')),
      sort.el,
      grid.el,
    );
  };
  const head = (): HTMLElement => {
    const filt = seg<LayoutsView['filter']>(
      doc,
      [
        ['all', t('ui.lw.filter.all')],
        ['preset', t('ui.lw.scope.preset')],
        ['user', t('ui.lw.scope.user')],
        ['project', t('ui.lw.scope.project')],
      ],
      v.filter,
      (f) => {
        v.filter = f;
        renderBody();
      },
    );
    return el(
      doc,
      'div',
      { class: 'pnx-ui-shead' },
      el(
        doc,
        'h2',
        {},
        t(`ui.lw.tab.${tab}`),
        el(
          doc,
          'span',
          { class: 'pnx-ui-pchip', 'data-tip': t('ui.lw.projectTip') },
          icon(doc, 'folder'),
          x.core.p.project.name,
        ),
      ),
      tab === 'layouts' ? filt.el : null,
      ibtn(doc, 'x', t('ui.lw.close'), () => ui.ovl.close(), { 'data-kbd': 'Esc' }),
    );
  };
  const render = (): void => {
    const main = el(
      doc,
      'div',
      { class: 'pnx-ui-lmain' },
      head(),
      tab === 'layouts' ? tool() : null,
      body,
    );
    renderBody();
    lm.replaceChildren(nav(), main);
    if (renaming)
      ui.env.win.requestAnimationFrame(() => {
        const i = lm.querySelector<HTMLInputElement>('.pnx-ui-lc2 input');
        i?.focus();
        i?.select();
      });
  };
  ui.ovl.onOpen('layout', render);
  return {
    render,
    refresh: () => {
      if (ui.ovl.current() === 'layout') render();
    },
  };
}
