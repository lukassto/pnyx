// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { h } from '../dom/h';
import type { Tab } from '../logic/view';
import type { Ctx } from './ctx';

export interface Tabs {
  select(tab: Tab, focus?: boolean): void;
  current(): Tab;
  setMarkCount(n: number): void;
  /** Re-apply the tab after the view changed: in Split the slide list sits beside the notes, not in a tab. */
  refresh(): void;
}

/** Notes, Marks and Slides as one tab list (arrow keys move, only the selected pane shows). */
export function createTabs(ctx: Ctx, onChange: (tab: Tab) => void): Tabs {
  const { env, t, layout } = ctx;
  const { doc } = env;
  const labels: Record<Tab, string> = {
    notes: t('notes.notes'),
    marks: t('marks.tab'),
    slides: t('notes.slides'),
  };
  const count = h(doc, 'span', { class: 'pnx-count' });
  const buttons = DEFAULTS.tabs.map((tab) => {
    const b = h(
      doc,
      'button',
      { type: 'button', role: 'tab', class: 'pnx-tab', 'data-tab': tab, id: `pnx-tab-${tab}` },
      labels[tab],
    );
    if (tab === 'marks') b.append(count);
    return b;
  });
  layout.slots.tabs.setAttribute('role', 'tablist');
  layout.slots.tabs.append(...buttons);
  let current: Tab = 'notes';
  // In Split, and when a docked arrangement gives the slide list a place of its own, it is no tab.
  const split = (): boolean =>
    layout.root.getAttribute('data-view') === 'split' ||
    layout.root.hasAttribute('data-pnx-slides-apart');
  const select: Tabs['select'] = (wanted, focus = false) => {
    const tab = wanted === 'slides' && split() ? 'notes' : wanted;
    current = tab;
    buttons.forEach((b) => {
      const on = b.getAttribute('data-tab') === tab;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    for (const name of DEFAULTS.tabs) {
      const pane = layout.panes[name];
      pane.hidden = name !== tab && !(name === 'slides' && split());
      pane.setAttribute('role', 'tabpanel');
      pane.setAttribute('aria-labelledby', `pnx-tab-${name}`);
    }
    layout.root.setAttribute('data-tab', tab);
    onChange(tab);
  };
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => select(DEFAULTS.tabs[i] ?? 'notes'));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d === 0) return;
      e.stopPropagation();
      select(DEFAULTS.tabs[(i + d + buttons.length) % buttons.length] ?? 'notes', true);
    });
  });
  return {
    select,
    refresh: () => select(current),
    current: () => current,
    setMarkCount: (n) => void (count.textContent = n > 0 ? String(n) : ''),
  };
}
