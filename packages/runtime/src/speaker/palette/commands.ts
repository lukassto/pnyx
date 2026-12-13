// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ToolName } from '../../logic/keys';
import { budgetPopover } from '../bar/budget';
import { TIMER_MODES, timerOps } from '../bar/timer';
import type { IconName } from '../kit/icon-data';
import type { LayoutsApi } from '../layouts/install';
import { PRESETS } from '../logic/presets';
import type { Prefs } from '../logic/prefs';
import type { Ui } from '../ui';
import type { ViewCommands } from '../views';

/** Groups of the palette, in the order of the list. */
type CmdGroup =
  'navigate' | 'timer' | 'tools' | 'view' | 'appearance' | 'settings' | 'help' | 'setting';

/** One palette row: a stable id for the recent list, its words, sign and keys, and what it does. */
export interface Cmd {
  readonly id: string;
  readonly group: CmdGroup;
  readonly label: string;
  readonly icon: IconName;
  readonly keys: string;
  /** The settings tab of a setting row, shown at its end. */
  readonly hint?: string;
  readonly run: () => void;
}

/** What the commands drive besides the page interface. */
export interface CmdPorts {
  readonly step: (to: 'next' | 'prev' | 'first' | 'last') => void;
  readonly setTool: (tool: ToolName) => void;
  readonly clear: (scope: 'both' | 'all') => void;
  readonly blank: (mode: 'black' | 'white') => void;
  readonly overview: () => void;
  readonly edit: () => void;
  readonly resetBar: () => void;
  readonly exportSettings: () => void;
  /** Where popovers of the bar open: the layout chip and the budget chip, or the bar. */
  readonly anchor: (sel: string) => Element;
  readonly layouts: LayoutsApi;
  readonly view: ViewCommands;
}

type Row = readonly [string, CmdGroup, IconName, string, () => void];

const TOOLS: readonly (readonly [ToolName, IconName, string])[] = [
  ['pointer', 'pointer', 'P'],
  ['laser', 'laser', 'L'],
  ['pen', 'pen', 'D'],
  ['highlighter', 'hl', 'H'],
  ['eraser', 'eraser', 'E'],
  ['mark', 'pin', 'M'],
];
const EDGES = ['bottom', 'top', 'left', 'right'] as const;
const THEMES: readonly Prefs['theme'][] = ['graphite', 'midnight', 'paper', 'auto'];
const VIEWS: readonly (readonly [keyof ViewCommands, IconName, string])[] = [
  ['presenter', 'sliders', ''],
  ['deck', 'slides', ''],
  ['second', 'expand', ''],
  ['fullscreen', 'expand', 'F'],
  ['link', 'link', ''],
  ['handout', 'file', ''],
  ['exportMarks', 'down', ''],
  ['sendMarks', 'up', ''],
];

/** Set the theme with the mockup's toast. */
export function setTheme(ui: Ui, v: Prefs['theme']): void {
  ui.set('theme', v, ui.t('ui.cmd.themeSet', { name: ui.t(`ui.settings.theme.${v}`) }));
}

function navRows(ui: Ui, p: CmdPorts): Row[] {
  const ops = timerOps(ui);
  const { t } = ui;
  return [
    ['next', 'navigate', 'right', 'Right', () => p.step('next')],
    ['prev', 'navigate', 'left', 'Left', () => p.step('prev')],
    ['first', 'navigate', 'left', 'Home', () => p.step('first')],
    ['last', 'navigate', 'right', 'End', () => p.step('last')],
    ['timerToggle', 'timer', 'play', 'T', ops.startStop],
    ['timerReset', 'timer', 'reset', 'Shift+T', ops.reset],
    ...TIMER_MODES.map((m): Row => [
      `show.${m}`,
      'timer',
      'clock',
      '',
      () =>
        ui.set('timerMode', m, t('ui.timer.showsToast', { mode: t(`ui.timer.modeInline.${m}`) })),
    ]),
    ...TOOLS.map(([tool, ic, k]): Row => [`tool.${tool}`, 'tools', ic, k, () => p.setTool(tool)]),
    ['clearSlide', 'tools', 'trash', 'Shift+Del', () => p.clear('both')],
    ['clearAll', 'tools', 'trash', '', () => p.clear('all')],
  ];
}

function viewRows(ui: Ui, p: CmdPorts): Row[] {
  const { t } = ui;
  const lay = p.layouts;
  const chip = (): Element => p.anchor('.pnx-ui-laychip');
  const views = VIEWS.flatMap(([id, ic, k]): Row[] => {
    const run = p.view[id];
    return run ? [[`view.${id}`, 'view', ic, k, run]] : [];
  });
  return [
    ['openLayout', 'view', 'layout', 'Shift+Alt+L', () => ui.act.openLayouts()],
    ['switchLayout', 'view', 'layout', 'Shift+L', () => ui.act.layoutSwitcher(chip())],
    ['saveLayout', 'view', 'check', '', () => lay.save(chip())],
    ['revertLayout', 'view', 'reset', '', lay.revert],
    ['arrange', 'view', 'grip', '', () => ui.act.arrange(true)],
    ['finish', 'timer', 'check', '', timerOps(ui).finish],
    ...views,
    ...EDGES.map((e): Row => [
      `dock.${e}`,
      'view',
      'layout',
      '',
      () => ui.set('dock', e, t('ui.tools.moved', { side: t(`ui.side.${e}`) })),
    ]),
    ['black', 'tools', 'blank', 'B', () => p.blank('black')],
    ['white', 'tools', 'blankw', 'W', () => p.blank('white')],
    ['overview', 'tools', 'grid', 'G', p.overview],
  ];
}

function moreRows(ui: Ui, p: CmdPorts): Row[] {
  const { prefs } = ui;
  const open = (tab?: string) => (): void => ui.act.openSettings(tab);
  const nextOff = (): Prefs['nextMode'] => (prefs.get('nextMode') === 'off' ? 'single' : 'off');
  return [
    ['nextToggle', 'view', 'eye', '', () => ui.set('nextMode', nextOff())],
    ['nextStrip', 'view', 'eye', '', () => ui.set('nextMode', 'strip')],
    ['restorePanels', 'view', 'layout', '', p.layouts.restorePanels],
    ['editNotes', 'view', 'pen', '', p.edit],
    ['slideTime', 'timer', 'timer', '', () => budgetPopover(ui, p.anchor('.pnx-ui-budget'))],
    ['cueColours', 'settings', 'bolt', '', open('cues')],
    ...THEMES.map((v): Row => [
      `theme.${v}`,
      'appearance',
      'palette',
      v === 'auto' ? 'Shift+D' : '',
      () => setTheme(ui, v),
    ]),
    ['accent', 'appearance', 'palette', '', open('appearance')],
    ['openSettings', 'settings', 'gear', ',', open()],
    ['customiseBar', 'settings', 'bar', '', open('bar')],
    ['resetBar', 'settings', 'reset', '', p.resetBar],
    ['pointerSettings', 'settings', 'target', '', open('pointer')],
    ['exportSettings', 'settings', 'down', '', p.exportSettings],
    ['importSettings', 'settings', 'up', '', open('sync')],
    ['shortcuts', 'help', 'kbd', '?', () => ui.act.openHelp()],
  ];
}

/** Every command of the palette, in the mockup's order, with the built-in layouts after the screen rows. */
export function paletteCommands(ui: Ui, p: CmdPorts): Cmd[] {
  const { t } = ui;
  const presets = Object.keys(PRESETS).map((id): Cmd => ({
    id: `layout.${id}`,
    group: 'view',
    label: t('ui.cmd.layout', { name: t(`ui.preset.${id}.name`) }),
    icon: 'layout',
    keys: '',
    run: () => p.layouts.applyPreset(id),
  }));
  const cmd = ([id, group, icon, keys, run]: Row): Cmd => ({
    id,
    group,
    label: t(`ui.cmd.${id}`),
    icon,
    keys,
    run,
  });
  return [
    ...navRows(ui, p).map(cmd),
    ...viewRows(ui, p).map(cmd),
    ...presets,
    ...moreRows(ui, p).map(cmd),
  ];
}
