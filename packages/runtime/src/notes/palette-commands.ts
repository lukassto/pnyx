// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Zone } from '../logic/dock';
import { PRESET_NAMES } from '../logic/layout';
import { PANEL_IDS, type PanelId } from '../logic/layout-tree';
import { LOOK_FIELDS } from '../logic/look';
import type { Command } from '../logic/palette';
import { LOCAL_FIELDS } from '../logic/presenter';
import type { SettingId } from '../logic/settings';
import type { ViewMode } from '../logic/view';
import type { Ctx } from './ctx';
import type { Dock } from './layout-dock';
import type { LayoutControl } from './layout-control';
import { TOOLS, toolKey } from './layout';
import { MODE_KEY } from './topbar-mode';
import { valueLabel } from './settings-look';
import type { Toolbar } from './toolbar';
import type { MenuActions, PanelState } from './topbar-menu';

/** What the commands drive. */
export interface CommandTargets {
  readonly layout: LayoutControl;
  readonly dock: Dock;
  readonly bar: Toolbar;
  readonly menu: MenuActions;
  font(dir: 1 | -1): void;
  view(mode: ViewMode): void;
  help(): void;
  settings(): void;
  layouts(): void;
  panels: PanelState;
  marks: { clear(slide?: number): void };
}

const TOOL_KEYS: Readonly<Record<string, string>> = {
  pointer: 'P',
  laser: 'L',
  pen: 'D',
  highlighter: 'H',
  eraser: 'E',
  mark: 'M',
};
const EDGES: readonly Exclude<Zone, 'center'>[] = ['left', 'right', 'top', 'bottom'];
const TOGGLES: readonly [PanelId, SettingId][] = [
  ['current', 'showCurrent'],
  ['next', 'nextPreview'],
  ['notes', 'showNotes'],
  ['timer', 'showTimer'],
  ['slides', 'showSlides'],
];

/** Moving, stacking and maximising each panel, which is the keyboard way to dock. */
function panelCommands(ctx: Ctx, k: CommandTargets): Command[] {
  const { t } = ctx;
  const name = (p: PanelId): string => t(`dock.panel.${p}`);
  const group = t('pal.group.panels');
  const out: Command[] = [];
  for (const p of PANEL_IDS) {
    for (const edge of EDGES)
      out.push({
        id: `move.${p}.${edge}`,
        group,
        label: t('pal.moveEdge', { panel: name(p), edge: t(`pal.edge.${edge}`) }),
        run: () => void k.layout.move(p, null, edge),
      });
    for (const q of PANEL_IDS)
      if (q !== p && q !== 'tools')
        out.push({
          id: `stack.${p}.${q}`,
          group,
          label: t('pal.stack', { panel: name(p), other: name(q) }),
          run: () => void k.layout.move(p, q, 'center'),
        });
    out.push({
      id: `max.${p}`,
      group,
      label: t('pal.max', { panel: name(p) }),
      run: () => k.dock.maximize(p),
    });
    out.push({
      id: `min.${p}`,
      group,
      label: t('pal.min', { panel: name(p) }),
      run: () => k.dock.minimize([p]),
    });
  }
  return out;
}

/** Every value of every table setting, so a setting is two words away. */
function settingCommands(ctx: Ctx): Command[] {
  const { t, settings, toast } = ctx;
  const group = t('set.title');
  return [...LOOK_FIELDS, ...LOCAL_FIELDS]
    .filter((f) => f.id !== 'layout')
    .flatMap((f) =>
      f.values.map((v) => ({
        id: `set.${f.id}.${v}`,
        group,
        label: `${t(`set.${f.id}`)}: ${f.slider === true ? t('set.pct', { n: v }) : valueLabel(t, f.id, v)}`,
        run: () => {
          settings.write(f.id, v);
          toast.show(t('toast.setTo', { name: t(`set.${f.id}`), value: valueLabel(t, f.id, v) }));
        },
      })),
    );
}

/** The commands of the palette: layout, panels, tools, timer, view and every setting value. */
export function buildCommands(ctx: Ctx, k: CommandTargets): Command[] {
  const { t, session, settings } = ctx;
  const g = (key: string): string => t(`pal.group.${key}`);
  const layout = g('layout');
  const cmd = (
    id: string,
    group: string,
    label: string,
    run: () => void,
    keys?: string,
  ): Command => (keys === undefined ? { id, group, label, run } : { id, group, label, run, keys });
  return [
    ...PRESET_NAMES.map((p) =>
      cmd(
        `layout.${p}`,
        layout,
        t(`set.layout.${p}`),
        () => k.layout.preset(p),
        p === 'notes-first' || p === 'mark' ? MODE_KEY : undefined,
      ),
    ),
    cmd('layout.modal', layout, t('pal.layouts'), k.layouts, '⇧L'),
    cmd('layout.toggleMode', layout, t('pal.toggleMode'), k.layout.toggleMode, MODE_KEY),
    cmd('layout.next', layout, t('menu.layoutNext'), k.layout.cycle, 'A'),
    cmd('layout.swap', layout, t('menu.layoutSwap'), k.layout.swap, '⇧A'),
    cmd('layout.saveMine', layout, t('menu.saveMine'), k.layout.saveMine),
    cmd('layout.useMine', layout, t('menu.useMine'), k.layout.useMine),
    cmd('layout.reset', layout, t('menu.layoutReset'), k.layout.reset),
    ...TOGGLES.map(([p, id]) =>
      cmd(
        `toggle.${p}`,
        g('panels'),
        t('pal.toggle', { panel: t(`dock.panel.${p}`) }),
        () => {
          if (id === 'showTimer' || id === 'showSlides') {
            settings.write(id, settings.get(id) === 'on' ? 'off' : 'on');
            ctx.toast.show(
              t(settings.get(id) === 'on' ? 'toast.panelOn' : 'toast.panelOff', {
                panel: t(`dock.panel.${p}`),
              }),
            );
          } else k.layout.togglePanel(id as Parameters<LayoutControl['togglePanel']>[0]);
        },
        p === 'next' ? 'N' : undefined,
      ),
    ),
    ...panelCommands(ctx, k),
    ...TOOLS.map((tool) =>
      cmd(`tool.${tool}`, g('tools'), t(toolKey(tool)), () => k.bar.setTool(tool), TOOL_KEYS[tool]),
    ),
    cmd('marks.clear', g('tools'), t('pal.clear'), k.bar.clear, 'C'),
    cmd(
      'marks.clearSlide',
      g('tools'),
      t('marks.clearSlide'),
      () => k.marks.clear(session.nav().slide),
      '⇧Del',
    ),
    cmd('marks.clearAll', g('tools'), t('marks.clearAll'), () => k.marks.clear()),
    cmd('panels.restoreAll', g('panels'), t('menu.restoreAll'), k.panels.restoreAll),
    cmd('marks.undo', g('tools'), t('pal.undo'), k.bar.undo, 'Z'),
    cmd('marks.export', g('tools'), t('menu.exportMarks'), k.menu.exportMarks),
    cmd('timer.toggle', g('timer'), t('key.timer'), () => session.timer('toggle'), 'T'),
    cmd('timer.reset', g('timer'), t('menu.resetTimer'), k.menu.resetTimer, 'R'),
    cmd('notes.larger', g('notes'), t('notes.larger'), () => k.font(1), '+'),
    cmd('notes.smaller', g('notes'), t('notes.smaller'), () => k.font(-1), '-'),
    ...DEFAULTS.views.map((v) =>
      cmd(`view.${v}`, g('view'), t('pal.view', { view: t(`view.${v}`) }), () => k.view(v), 'V'),
    ),
    cmd('view.fullscreen', g('view'), t('deck.fullscreen'), k.menu.fullscreen, 'F'),
    cmd('view.second', g('view'), t('menu.second'), k.menu.secondScreen),
    cmd('view.copyLink', g('view'), t('menu.copyLink'), k.menu.copyLink),
    cmd('view.print', g('view'), t('menu.print'), k.menu.print),
    cmd('screen.black', g('view'), t('key.blackout'), () => session.blackout('black'), 'B'),
    cmd('screen.white', g('view'), t('key.whiteout'), () => session.blackout('white'), 'W'),
    cmd('app.help', g('app'), t('bar.help'), k.help, '?'),
    cmd('app.settings', g('app'), t('bar.settings'), k.settings),
    ...settingCommands(ctx),
  ];
}
