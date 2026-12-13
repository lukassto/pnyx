// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_SPEAKER_PREFS_RECENT_COMMANDS,
  ENV_SPEAKER_RUN_DELAY_MS,
} from '../../config/generated';
import { all, clamp, el, icon, kbds } from '../kit/dom';
import { settingsIndex } from '../settings/settings';
import type { Ui } from '../ui';
import { type Cmd, type CmdPorts, paletteCommands } from './commands';

const MAX_ROWS = 40;

/** The setting rows as palette commands: they open the settings at their tab. */
function settingCmds(ui: Ui): Cmd[] {
  return settingsIndex(ui).map((s) => ({
    id: `set.${s.tab}.${s.id}`,
    group: 'setting',
    label: s.label,
    icon: 'gear',
    keys: '',
    hint: s.tabLabel,
    run: () => ui.act.openSettings(s.tab),
  }));
}

/**
 * The rows for a query: every word must appear in the label or the group. Without a query the
 * settings stay out and the recent commands come first.
 */
export function rankCmds(
  cmds: readonly Cmd[],
  query: string,
  groupName: (c: Cmd) => string,
  recent: readonly string[],
): Cmd[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    const pos = (c: Cmd): number => {
      const i = recent.indexOf(c.id);
      return i < 0 ? recent.length : i;
    };
    return cmds
      .filter((c) => c.group !== 'setting')
      .map((c, i) => [c, i] as const)
      .sort((a, b) => pos(a[0]) - pos(b[0]) || a[1] - b[1])
      .map(([c]) => c)
      .slice(0, MAX_ROWS);
  }
  const hay = (c: Cmd): string => `${c.label} ${groupName(c)}`.toLowerCase();
  return cmds.filter((c) => words.every((w) => hay(c).includes(w))).slice(0, MAX_ROWS);
}

/** The label with every typed word marked. */
function marked(doc: Document, label: string, query: string): (string | HTMLElement)[] {
  const words = query.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [label];
  const esc = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(${esc.join('|')})`, 'ig');
  // Splitting on a captured group puts the matches at the odd places.
  return label
    .split(re)
    .map((part, i) => (i % 2 === 1 ? el(doc, 'mark', {}, part) : part))
    .filter((part) => part !== '');
}

/** Install the command palette: sets `ui.act.openPalette`, which also closes an open palette. */
// eslint-disable-next-line max-lines-per-function -- the input, the list and the selection share one closure
export function installPalette(ui: Ui, ports: CmdPorts): void {
  const { doc, t, ovl, prefs } = ui;
  const modal = ovl.modal('palette');
  const input = el(doc, 'input', { type: 'text', placeholder: t('ui.cmd.placeholder') });
  const list = el(doc, 'div', { class: 'pnx-ui-plist' });
  const foot = el(
    doc,
    'div',
    { class: 'pnx-ui-pfoot' },
    el(doc, 'span', {}, kbds(doc, 'Up Down'), ' ', t('ui.cmd.move')),
    el(doc, 'span', {}, kbds(doc, 'Enter'), ' ', t('ui.cmd.run')),
    el(doc, 'span', {}, kbds(doc, 'Esc'), ' ', t('ui.cmd.close')),
    el(doc, 'span', { class: 'end' }, t('ui.cmd.again')),
  );
  modal.append(input, list, foot);
  let cmds: Cmd[] = [];
  let rows: Cmd[] = [];
  let sel = 0;
  const groupName = (c: Cmd): string => t(`ui.cmd.group.${c.group}`);
  const highlight = (): void => {
    all(list, '.pnx-ui-pitem').forEach((b, j) => b.classList.toggle('hl', j === sel));
  };
  const run = (c: Cmd): void => {
    const recent = prefs.get('recentCmds').filter((x) => x !== c.id);
    prefs.set('recentCmds', [c.id, ...recent].slice(0, ENV_SPEAKER_PREFS_RECENT_COMMANDS));
    ovl.close();
    ui.kit.clock.after(ENV_SPEAKER_RUN_DELAY_MS, c.run);
  };
  const item = (c: Cmd, i: number, q: string): HTMLElement => {
    const b = el(
      doc,
      'button',
      { class: `pnx-ui-pitem${i === sel ? ' hl' : ''}` },
      icon(doc, c.icon),
      el(doc, 'span', {}, marked(doc, c.label, q)),
      c.hint === undefined ? null : el(doc, 'span', { class: 'pnx-ui-hint' }, c.hint),
      el(doc, 'span', { class: 'k' }, c.keys ? kbds(doc, c.keys) : []),
    );
    b.addEventListener('mousemove', () => {
      if (sel === i) return;
      sel = i;
      highlight();
    });
    b.addEventListener('click', () => run(c));
    return b;
  };
  const render = (): void => {
    const q = input.value;
    const recent = prefs.get('recentCmds');
    rows = rankCmds(cmds, q, groupName, recent);
    sel = clamp(sel, 0, Math.max(0, rows.length - 1));
    const kids: HTMLElement[] = [];
    let last = '';
    rows.forEach((c, i) => {
      const g = !q.trim() && recent.includes(c.id) ? t('ui.cmd.group.recent') : groupName(c);
      if (g !== last) kids.push(el(doc, 'div', { class: 'lbl' }, g));
      last = g;
      kids.push(item(c, i, q.trim()));
    });
    if (rows.length === 0) kids.push(el(doc, 'div', { class: 'pnx-ui-empty' }, t('ui.cmd.none')));
    list.replaceChildren(...kids);
  };
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      ovl.close();
    } else if (e.key === 'Escape') ovl.close();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      sel = clamp(sel + (e.key === 'ArrowDown' ? 1 : -1), 0, rows.length - 1);
      highlight();
      all(list, '.pnx-ui-pitem')[sel]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      const c = rows[sel];
      if (c) run(c);
    }
  });
  ovl.onOpen('palette', () => {
    cmds = [...paletteCommands(ui, ports), ...settingCmds(ui)];
    input.value = '';
    sel = 0;
    render();
  });
  ui.act.openPalette = () => (ovl.current() === 'palette' ? ovl.close() : ovl.open('palette'));
}
