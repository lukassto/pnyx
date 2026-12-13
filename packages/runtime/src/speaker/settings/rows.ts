// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { SettingId } from '../../logic/settings';
import type { IconName } from '../kit/icon-data';
import type { CueKind, PrefId } from '../logic/prefs';

/** The tabs of the settings, in sidebar order. */
export type TabId =
  | 'appearance'
  | 'timer'
  | 'bar'
  | 'pointer'
  | 'marks'
  | 'cues'
  | 'presenter'
  | 'layout'
  | 'sync'
  | 'keys';

/** The sub tabs of Pointer and laser. */
export type SubId = 'pointer' | 'laser' | 'pen' | 'hl';

/** How a row shows its value. */
export type RowType =
  | 'themes'
  | 'accent'
  | 'seg'
  | 'select'
  | 'range'
  | 'toggle'
  | 'modes'
  | 'budgets'
  | 'ink'
  | 'palette'
  | 'cuepreview'
  | 'cuecolor'
  | 'layoutact'
  | 'files'
  | 'keys'
  | 'bar';

/**
 * Where the value of a row lives: a speaker page preference, a product setting (the look the
 * audience sees and the presenter behaviour), one cue colour, the planned duration, the motion
 * setting as a switch, or nowhere (rows that only hold actions).
 */
export type Source =
  | { readonly s: 'pref'; readonly id: PrefId }
  | { readonly s: 'set'; readonly id: SettingId }
  | { readonly s: 'cue'; readonly k: CueKind }
  | { readonly s: 'duration' }
  | { readonly s: 'motion' }
  | { readonly s: 'none' };

/** One option: the value, the message key of its label, and the values of that message. */
type Opt = readonly [string | number, string, Readonly<Record<string, number>>?];

/** One row of the settings. Label key `ui.settings.<id>`, description key `ui.settings.<id>.d`. */
export interface Row {
  readonly id: string;
  readonly tab: TabId;
  readonly sub?: SubId;
  readonly type: RowType;
  readonly src: Source;
  readonly desc?: boolean;
  readonly opts?: readonly Opt[];
  readonly noreset?: boolean;
}

/** Tabs with their icon. Label key `ui.settings.tab.<id>`. */
export const TABS: readonly (readonly [TabId, IconName])[] = [
  ['appearance', 'palette'],
  ['timer', 'timer'],
  ['bar', 'bar'],
  ['pointer', 'target'],
  ['marks', 'pin'],
  ['cues', 'bolt'],
  ['presenter', 'sliders'],
  ['layout', 'layout'],
  ['sync', 'sync'],
  ['keys', 'kbd'],
];

/** Sub tabs of Pointer and laser. Label key `ui.settings.sub.<id>`. */
export const SUBS: readonly SubId[] = ['pointer', 'laser', 'pen', 'hl'];

const o = (v: string | number, key: string, n?: number): Opt =>
  n === undefined ? [v, `ui.settings.o.${key}`] : [v, `ui.settings.o.${key}`, { n }];
const sec = (...ns: number[]): Opt[] => ns.map((n) => o(String(n), 'sec', n));
const SIZE4 = [o('small', 's'), o('medium', 'm'), o('large', 'l'), o('xl', 'xl')];
const WIDTH3 = [o('thin', 'thin'), o('normal', 'normal'), o('thick', 'thick')];
const NEVER = o('never', 'never');

const pref = (id: PrefId): Source => ({ s: 'pref', id });
const set = (id: SettingId): Source => ({ s: 'set', id });
const NONE: Source = { s: 'none' };

const r = (id: string, tab: TabId, type: RowType, src: Source, extra: Partial<Row> = {}): Row => ({
  id,
  tab,
  type,
  src,
  desc: true,
  ...extra,
});
const noDesc = { desc: false } as const;
const cue = (k: CueKind): Row => r(`cue_${k}`, 'cues', 'cuecolor', { s: 'cue', k }, noDesc);

/** Pointer, laser, pen and highlighter rows: the product's look and drawing settings. */
const POINTER_ROWS: readonly Row[] = [
  r('pStyle', 'pointer', 'seg', set('pointerStyle'), {
    sub: 'pointer',
    opts: [o('arrow', 'arrow'), o('dot', 'dot'), o('ring', 'ring'), o('cross', 'cross')],
  }),
  r('pColor', 'pointer', 'seg', set('pointerTone'), {
    sub: 'pointer',
    desc: false,
    opts: [
      o('black', 'black'),
      o('white', 'white'),
      o('magenta', 'magenta'),
      o('accent', 'accent'),
    ],
  }),
  r('pSize', 'pointer', 'seg', set('pointerSize'), { sub: 'pointer', opts: SIZE4 }),
  r('pFade', 'pointer', 'seg', set('pointerFade'), {
    sub: 'pointer',
    opts: [...sec(1, 2, 5), NEVER],
  }),
  r('pTrail', 'pointer', 'toggle', set('pointerTrail'), { sub: 'pointer' }),
  r('lColor', 'pointer', 'palette', set('laserColor'), { sub: 'laser', desc: false }),
  r('lSize', 'pointer', 'seg', set('laserSize'), { sub: 'laser', desc: false, opts: SIZE4 }),
  r('lTrail', 'pointer', 'seg', set('laserTrail'), {
    sub: 'laser',
    opts: [o('none', 'none'), o('short', 'short'), o('long', 'long')],
  }),
  r('lFade', 'pointer', 'seg', set('laserFade'), { sub: 'laser', opts: [...sec(1, 2, 4), NEVER] }),
  r('penColor', 'pointer', 'palette', set('penColor1'), { sub: 'pen' }),
  r('penColor2', 'pointer', 'palette', set('penColor2'), { sub: 'pen', desc: false }),
  r('penColor3', 'pointer', 'palette', set('penColor3'), { sub: 'pen', desc: false }),
  r('penColor4', 'pointer', 'palette', set('penColor4'), { sub: 'pen', desc: false }),
  r('penWidth', 'pointer', 'seg', set('penWidth'), { sub: 'pen', desc: false, opts: WIDTH3 }),
  r('smoothing', 'pointer', 'seg', set('smoothing'), {
    sub: 'pen',
    opts: [o('off', 'off'), o('normal', 'normal'), o('strong', 'strong')],
  }),
  r('keepDrawings', 'pointer', 'toggle', set('keepDrawings'), { sub: 'pen' }),
  r('hlWidth', 'pointer', 'seg', set('hlWidth'), { sub: 'hl', desc: false, opts: WIDTH3 }),
  r('hlStrength', 'pointer', 'seg', set('hlOpacity'), {
    sub: 'hl',
    opts: [o('light', 'light'), o('medium', 'medium'), o('strong', 'strong')],
  }),
];

/** Timer rows and the rows the mockup lists between them, in the mockup's order. */
const TIMER_ROWS: readonly Row[] = [
  r('timerMode', 'timer', 'modes', pref('timerMode')),
  r('duration', 'timer', 'select', { s: 'duration' }),
  r('budgetMode', 'timer', 'seg', pref('budgetMode'), {
    opts: [o('spread', 'spread'), o('fixed', 'fixed')],
  }),
  r('slideDefault', 'timer', 'select', pref('slideDefault'), {
    opts: [
      o(30, 's30'),
      o(60, 'm1'),
      o(90, 'm1h'),
      o(120, 'mins', 2),
      o(180, 'mins', 3),
      o(300, 'mins', 5),
    ],
  }),
  r('cueBudget', 'timer', 'toggle', pref('cueBudget')),
  r('budgetRing', 'timer', 'toggle', pref('budgetRing')),
  r('overrides', 'timer', 'budgets', pref('overrides')),
  r('pace', 'timer', 'toggle', set('pacing')),
  r('tolerance', 'timer', 'seg', pref('tolerance'), {
    opts: [5, 15, 30, 60].map((n) => o(n, 'sec', n)),
  }),
  r('warnAt', 'timer', 'seg', pref('warnAt'), {
    opts: [o('off', 'off'), ...[2, 5, 10].map((n) => o(String(n), 'min', n))],
  }),
  r('timerStart', 'timer', 'seg', pref('timerStart'), {
    opts: [o('manual', 'manual'), o('advance', 'advance'), o('key', 'firstKey')],
  }),
  r('statusLabel', 'appearance', 'seg', pref('statusLabel'), {
    opts: [o('auto', 'auto'), o('always', 'always'), o('dot', 'dotOnly')],
  }),
  r('clock24', 'timer', 'seg', pref('clock24'), { opts: [o('24', 'h24'), o('12', 'h12')] }),
  r('tabTimer', 'timer', 'toggle', pref('tabTimer')),
];

/** Every row in the mockup's order. Rows of a tab show in this order. */
export const ROWS: readonly Row[] = [
  r('theme', 'appearance', 'themes', pref('theme')),
  r('accent', 'appearance', 'accent', pref('accent')),
  r('density', 'appearance', 'seg', pref('density'), {
    opts: [o('comfortable', 'comfortable'), o('compact', 'compact')],
  }),
  r('displaySize', 'appearance', 'select', pref('displaySize'), {
    opts: [
      o('auto', 'auto'),
      ...[1280, 1440, 1728, 2560].map((n) => o(String(n), 'cls', n)),
      o('3440', 'ultrawide', 3440),
    ],
  }),
  r('notesSize', 'appearance', 'range', pref('notesSize')),
  r('tips', 'appearance', 'toggle', pref('tips')),
  r('motion', 'appearance', 'toggle', { s: 'motion' }),
  ...TIMER_ROWS,
  r('bar', 'bar', 'bar', pref('bar'), noDesc),
  ...POINTER_ROWS,
  r('cuepreview', 'cues', 'cuepreview', NONE, { noreset: true }),
  ...(['do', 'ask', 'point', 'pause', 'time', 'demo'] as const).map(cue),
  r('cueStyle', 'cues', 'seg', pref('cueStyle'), { opts: [o('card', 'card'), o('line', 'line')] }),
  r('cueIcons', 'cues', 'toggle', pref('cueIcons')),
  r('startView', 'presenter', 'select', set('startView'), {
    opts: [o('auto', 'auto'), o('deck', 'deck'), o('presenter', 'presenter'), o('split', 'split')],
  }),
  r('cursorHide', 'presenter', 'seg', set('cursorHide'), { opts: [...sec(1, 2, 5), NEVER] }),
  r('chromeHide', 'presenter', 'select', set('chromeHide'), {
    opts: [o('corner', 'corner'), ...sec(2, 3, 5), NEVER],
  }),
  r('notesScroll', 'presenter', 'seg', set('notesScroll'), {
    opts: [o('page', 'page'), o('shift', 'shift')],
  }),
  r('keyAccel', 'presenter', 'toggle', set('keyAccel'), noDesc),
  r('touchNav', 'presenter', 'toggle', set('touchNav'), noDesc),
  r('blackout', 'presenter', 'seg', set('blackout'), {
    opts: [o('black', 'black'), o('white', 'white')],
  }),
  r('rememberSlide', 'presenter', 'toggle', set('rememberSlide'), noDesc),
  r('clickAdvance', 'presenter', 'seg', set('clickAdvance'), {
    desc: false,
    opts: [o('off', 'off'), o('deck', 'deck'), o('both', 'both')],
  }),
  r('progressBar', 'presenter', 'toggle', set('progressBar'), noDesc),
  r('slideCounter', 'presenter', 'toggle', set('slideCounter'), noDesc),
  r('markColor', 'marks', 'ink', set('markColor')),
  r('boxWidth', 'marks', 'seg', set('boxWidth'), {
    desc: false,
    opts: [o('thin', 'thin'), o('normal', 'normal'), o('bold', 'bold')],
  }),
  r('boxFill', 'marks', 'seg', set('boxFill'), {
    desc: false,
    opts: [o('none', 'none'), o('light', 'light'), o('medium', 'medium')],
  }),
  r('pinSize', 'marks', 'seg', set('pinSize'), {
    desc: false,
    opts: [o('small', 'small'), o('medium', 'medium'), o('large', 'large')],
  }),
  r('markNumbers', 'marks', 'toggle', set('markNumbers')),
  r('markFade', 'marks', 'seg', set('markFade'), { opts: [o('off', 'off'), ...sec(5, 10, 30)] }),
  r('clearOnChange', 'marks', 'toggle', pref('clearOnChange')),
  r('layoutNow', 'layout', 'layoutact', NONE, { noreset: true }),
  r('dock', 'layout', 'seg', pref('dock'), {
    opts: [o('bottom', 'bottom'), o('top', 'top'), o('left', 'left'), o('right', 'right')],
  }),
  r('nextMode', 'layout', 'seg', pref('nextMode'), {
    opts: [o('off', 'off'), o('single', 'one'), o('strip', 'strip')],
  }),
  r('nextCount', 'layout', 'seg', pref('nextCount'), {
    desc: false,
    opts: [2, 3, 4].map((n) => o(n, 'num', n)),
  }),
  r('mirrorDraw', 'sync', 'toggle', set('mirrorDraw'), noDesc),
  r('mirrorMarks', 'sync', 'toggle', set('mirrorMarks'), noDesc),
  r('mirrorLive', 'sync', 'toggle', set('mirrorLive'), noDesc),
  r('mirrorPointer', 'sync', 'toggle', set('mirrorPointer'), noDesc),
  r('layoutScope', 'sync', 'seg', pref('layoutScope'), {
    opts: [o('user', 'user'), o('project', 'project')],
  }),
  r('files', 'sync', 'files', NONE, { noreset: true }),
  r('keys', 'keys', 'keys', NONE, { noreset: true, desc: false }),
];

/** Label key of a tab. */
export const tabKey = (id: string): string => `ui.settings.tab.${id}`;
/** Label key of a row. */
export const labelKey = (row: Row): string => `ui.settings.${row.id}`;
/** Description key of a row, or null for a row without one. */
export const descKey = (row: Row): string | null => (row.desc ? `ui.settings.${row.id}.d` : null);
