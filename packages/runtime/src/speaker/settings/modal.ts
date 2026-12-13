// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { seg } from '../kit/controls';
import { all, el, icon } from '../kit/dom';
import type { Ui } from '../ui';
import { type Binding, type Change, bind, isModified } from './bind';
import { timerPreview } from './cards';
import { type RowView, rowView } from './row-el';
import { ROWS, type Row, SUBS, type SubId, TABS, type TabId, labelKey, tabKey } from './rows';
import { buildNav } from './nav';
import { matchesRow } from './search';
import type { SettingsDeps } from './types';

/** The settings dialog: open it on a tab, and tell it about stored changes. */
export interface SettingsModal {
  readonly open: (tab?: string) => void;
  readonly onChange: (c: Change) => void;
}

interface Parts {
  readonly nav: HTMLElement;
  readonly ind: HTMLElement;
  readonly title: HTMLElement;
  readonly input: HTMLInputElement;
  readonly sub: HTMLElement;
  readonly scroll: HTMLElement;
}

const TICK_MS = 1000;

/** Build the settings dialog in the settings overlay. The content is built on the first open. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the tab, the query and the built rows across the handlers
export function createSettingsModal(ui: Ui, deps: SettingsDeps): SettingsModal {
  const { doc, t } = ui;
  const st: { tab: TabId; sub: SubId; query: string } = {
    tab: 'appearance',
    sub: 'pointer',
    query: '',
  };
  const allRows: readonly (readonly [Row, Binding])[] = ROWS.map((r) => [r, bind(ui, r.src)]);
  let parts: Parts | null = null;
  let views: RowView[] = [];
  let tick: { paint: (m?: string | null) => void; stop: () => void } | null = null;

  const isTab = (x: string): x is TabId => TABS.some(([id]) => id === x);
  const keep = (): void => {
    if (!parts) return;
    const y = parts.scroll.scrollTop;
    render(false);
    parts.scroll.scrollTop = y;
  };
  const reset = (v: RowView): void => {
    const undo = v.b.reset();
    keep();
    ui.toast(t('ui.settings.wasReset', { label: t(labelKey(v.row)) }), {
      undo: () => {
        undo();
        keep();
      },
    });
  };
  const resetAll = (): void => {
    const undos = allRows.filter(([r, b]) => isModified(r, b)).map(([, b]) => b.reset());
    keep();
    ui.toast(t('ui.settings.allReset'), {
      undo: () => {
        for (const u of [...undos].reverse()) u();
        keep();
      },
    });
  };
  const badges = (): void => {
    if (!parts) return;
    for (const b of all(parts.nav, '.pnx-ui-navb')) {
      const n = allRows.filter(([r, bd]) => r.tab === b.dataset.tab && isModified(r, bd)).length;
      const c = b.querySelector<HTMLElement>('.cnt');
      if (!c) continue;
      c.hidden = n === 0;
      c.textContent = String(n);
    }
  };
  const preview = (m: string | null): void => tick?.paint(m);
  const env = { ui, deps, preview, reset };

  const build = (): Parts => {
    const modal = ui.ovl.modal('settings');
    const input = el(doc, 'input', { type: 'text', placeholder: t('ui.settings.search') });
    input.addEventListener('input', () => {
      st.query = input.value;
      render(false);
    });
    const { nav, ind } = buildNav(
      ui,
      (id) => {
        st.query = '';
        input.value = '';
        st.tab = id;
        render(true);
      },
      resetAll,
    );
    const title = el(doc, 'h2');
    const sub = el(doc, 'div', { class: 'pnx-ui-subtabs' });
    const scroll = el(doc, 'div', { class: 'pnx-ui-sscroll' });
    const search = el(
      doc,
      'label',
      { class: 'pnx-ui-search', 'data-tip': t('ui.settings.search'), 'data-kbd': '/' },
      icon(doc, 'search'),
      input,
      el(doc, 'kbd', {}, t('ui.settings.modified')),
    );
    modal.replaceChildren(
      nav,
      el(
        doc,
        'div',
        { class: 'pnx-ui-smain' },
        el(doc, 'div', { class: 'pnx-ui-shead' }, title, search),
        sub,
        scroll,
      ),
    );
    modal.addEventListener('keydown', (e) => {
      const typing = (e.target as Element | null)?.closest('input,select,textarea');
      if (e.key === 'Escape' && e.target === input) {
        // Escape in the search clears it first, and closes the dialog when it is empty.
        e.preventDefault();
        e.stopPropagation();
        if (!input.value) return ui.ovl.close();
        input.value = '';
        input.dispatchEvent(new Event('input'));
        return;
      }
      if (e.key !== '/' || typing) return;
      e.preventDefault();
      input.focus();
    });
    return { nav, ind, title, input, sub, scroll };
  };

  const placeIndicator = (p: Parts, q: string): void => {
    const navs = all(p.nav, '.pnx-ui-navb');
    const cur = navs.find((b) => b.dataset.tab === st.tab);
    for (const b of navs) b.setAttribute('aria-selected', String(!q && b === cur));
    p.ind.style.transform = `translateY(${q ? 0 : (cur?.offsetTop ?? 0)}px)`;
    p.ind.style.opacity = q ? '0' : '1';
  };

  const tabBody = (p: Parts, list: HTMLElement): void => {
    p.title.textContent = t(tabKey(st.tab));
    if (st.tab === 'pointer') {
      const opts = SUBS.map((s) => [s, t(`ui.settings.sub.${s}`)] as const);
      p.sub.append(
        seg<SubId>(doc, opts, st.sub, (v) => {
          st.sub = v;
          render(false);
        }).el,
      );
    }
    if (st.tab === 'timer') {
      const tp = timerPreview(ui);
      const stop = ui.kit.clock.every(TICK_MS, () => {
        if (tp.el.isConnected) tp.paint();
        else stop();
      });
      tick = { paint: tp.paint, stop };
      list.append(tp.el);
    }
    const rows = ROWS.filter((r) => r.tab === st.tab && (st.tab !== 'pointer' || r.sub === st.sub));
    for (const r of rows) views.push(rowView(env, r, false));
    list.append(...views.map((v) => v.el));
    if (st.tab === 'pointer' || st.tab === 'marks')
      list.append(el(doc, 'p', { class: 'pnx-ui-sect-note' }, t('ui.settings.lookNote')));
  };

  const searchBody = (p: Parts, list: HTMLElement, q: string): void => {
    p.title.textContent = t('ui.settings.searchTitle');
    const res = ROWS.filter((r) => matchesRow(ui, r, q));
    p.sub.append(
      el(
        doc,
        'span',
        { class: 'pnx-ui-hint' },
        t(res.length === 1 ? 'ui.settings.result1' : 'ui.settings.results', { n: res.length }),
      ),
    );
    for (const r of res) views.push(rowView(env, r, true));
    list.append(...views.map((v) => v.el));
    if (!res.length)
      list.append(el(doc, 'div', { class: 'pnx-ui-empty' }, t('ui.settings.noMatch')));
  };

  function render(animate: boolean): void {
    if (!parts) return;
    const p = parts;
    const q = st.query.trim();
    tick?.stop();
    tick = null;
    views = [];
    placeIndicator(p, q);
    badges();
    p.scroll.replaceChildren();
    p.sub.replaceChildren();
    const list = el(doc, 'div');
    if (q) searchBody(p, list, q);
    else tabBody(p, list);
    p.scroll.append(list);
    if (animate) p.scroll.scrollTop = 0;
  }

  return {
    open: (tab) => {
      if (tab && isTab(tab)) {
        st.tab = tab;
        st.query = '';
      }
      parts ??= build();
      const p = parts;
      p.input.value = st.query;
      ui.ovl.open('settings');
      render(true);
      const raf = ui.env.win.requestAnimationFrame.bind(ui.env.win);
      raf(() => {
        p.ind.style.transition = 'none';
        render(true);
        raf(() => {
          p.ind.style.transition = '';
        });
      });
    },
    onChange: (c) => {
      if (!parts || ui.ovl.current() !== 'settings') return;
      for (const v of views) {
        const extra = c.id !== null && (v.ctl.deps?.includes(c.id) ?? false);
        if (v.b.hit(c) || extra) v.sync();
      }
      if (c.store === 'pref') tick?.paint();
      badges();
    },
  };
}
