// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_SPEAKER_ACCENTS,
  ENV_SPEAKER_PREFS_NOTES_SIZE_MAX,
  ENV_SPEAKER_PREFS_NOTES_SIZE_MIN,
  LOOK_UI_INK,
} from '../../config/generated';
import { DEFAULTS } from '../../config/defaults';
import { HEX } from '../../logic/fields';
import { seg, select, toggle } from '../kit/controls';
import { type PickerDeps, openColourPicker } from '../kit/cpick';
import { all, el, icon } from '../kit/dom';
import { cssToOklch, toHex } from '../logic/colour';
import type { HueChroma } from '../logic/prefs';
import type { Ui } from '../ui';
import type { Ctl, CtlInput } from './types';

/** The ports of the colour picker, from the page. */
export const pickerDeps = (ui: Ui): PickerDeps => ({
  kit: ui.kit,
  pops: ui.pops,
  toast: ui.toast,
  recent: ui.recent,
});

/** A theme lightness custom property of the app, as a number. */
export const themeVar = (ui: Ui, name: string, fallback: number): number =>
  parseFloat(ui.env.win.getComputedStyle(ui.kit.app).getPropertyValue(name)) || fallback;

/** A switch. Product settings store `on` and `off`, preferences a boolean. */
export function toggleCtl({ ui, b }: CtlInput): Ctl {
  const asBool = (v: unknown): boolean => v === true || v === 'on';
  const text = typeof b.get() === 'string';
  const tg = toggle(ui.doc, asBool(b.get()), (v) => b.set(text ? (v ? 'on' : 'off') : v));
  return { el: tg.el, sync: () => tg.set(asBool(b.get())) };
}

/** A segmented control over the row's options. */
export function segCtl({ ui, row, b }: CtlInput): Ctl {
  const opts = (row.opts ?? []).map(([v, key, n]) => [v, ui.t(key, n)] as const);
  const s = seg<string | number>(
    ui.doc,
    opts,
    b.get() as string | number,
    (v) => b.set(v),
    'block',
  );
  return { el: s.el, sync: () => s.set(b.get() as string | number) };
}

/** A select over the row's options. Numbers stay numbers. */
export function selectCtl(
  { ui, row, b }: CtlInput,
  extra: readonly (readonly [string, string])[] = [],
): Ctl {
  const num = typeof b.get() === 'number';
  const opts = [
    ...(row.opts ?? []).map(([v, key, n]) => [String(v), ui.t(key, n)] as const),
    ...extra,
  ];
  const s = select(ui.doc, opts, String(b.get()), (v) => b.set(num ? Number(v) : v));
  return { el: s, sync: () => void (s.value = String(b.get())) };
}

/** The planned duration: the mockup's choices, plus the current value when it is none of them. */
export function durationCtl(input: CtlInput): Ctl {
  const { ui, b } = input;
  const mins = [15, 20, 30, 45, 60, 90];
  const cur = Number(b.get());
  const opts = mins.map((n) => [String(n), ui.t('ui.settings.o.min', { n })] as const);
  if (cur > 0 && !mins.includes(cur))
    opts.push([String(cur), ui.t('ui.settings.o.min', { n: cur })]);
  return selectCtl({ ...input, row: { ...input.row, opts: [] } }, opts);
}

/** The notes text size slider with its value. */
export function rangeCtl({ ui, b }: CtlInput): Ctl {
  const lo = ENV_SPEAKER_PREFS_NOTES_SIZE_MIN;
  const hi = ENV_SPEAKER_PREFS_NOTES_SIZE_MAX;
  const out = el(ui.doc, 'output');
  const input = el(ui.doc, 'input', { type: 'range', min: lo, max: hi, step: 1 });
  const upd = (): void => {
    input.style.setProperty('--p', `${((Number(input.value) - lo) / (hi - lo)) * 100}%`);
    out.textContent = ui.t('ui.settings.o.px', { n: Number(input.value) });
  };
  input.addEventListener('input', () => {
    upd();
    b.set(Number(input.value));
  });
  input.value = String(b.get());
  upd();
  return {
    el: el(ui.doc, 'div', { class: 'pnx-ui-rng' }, input, out),
    sync: () => {
      input.value = String(b.get());
      upd();
    },
  };
}

/** A colour button: swatch, word and code. */
function colourButton(
  ui: Ui,
  word: string,
  open: (b: HTMLElement) => void,
): { b: HTMLElement; sw: HTMLElement; code: HTMLElement } {
  const sw = el(ui.doc, 'i', { class: 'sw' });
  const code = el(ui.doc, 'code');
  const b = el(
    ui.doc,
    'button',
    { type: 'button', class: 'pnx-ui-colorbtn' },
    sw,
    el(ui.doc, 'span', {}, word),
    code,
  );
  b.addEventListener('click', () => open(b));
  return { b, sw, code };
}

/** The accent: the picker in accent mode over the accent swatches. A swatch keeps the theme's lightness. */
export function accentCtl({ ui, b }: CtlInput): Ctl {
  const cur = (): HueChroma => b.get() as HueChroma;
  const themeL = (): number => themeVar(ui, '--pnx-ui-accent-l', 0.7);
  const isPreset = (h: number, c: number): boolean =>
    ENV_SPEAKER_ACCENTS.some((a) => a.hue === h && Math.abs(a.chroma - c) < 0.001);
  const btn = colourButton(ui, ui.t('ui.settings.accentWord'), (anchor) =>
    openColourPicker(pickerDeps(ui), anchor, {
      accent: true,
      value: { ...cur(), l: cur().l ?? themeL() },
      palette: ENV_SPEAKER_ACCENTS.map(
        (a) =>
          [ui.t(`ui.settings.accentName.${a.id}`), { h: a.hue, c: a.chroma, l: null }] as const,
      ),
      recentKey: 'accent',
      onChange: (x) => {
        if (typeof x === 'string') return;
        b.set({ h: x.h, c: x.c, l: isPreset(x.h, x.c) ? null : x.l });
        sync();
      },
    }),
  );
  btn.sw.classList.add('acc');
  const sync = (): void => {
    const a = cur();
    btn.code.textContent = toHex({ l: a.l ?? themeL(), c: a.c, h: a.h }).toUpperCase();
  };
  ui.kit.clock.after(0, sync);
  sync();
  return { el: btn.b, sync };
}

/** The marker colour: any colour from the picker over the ink palette, or a named colour of the product. */
export function inkCtl({ ui, b }: CtlInput): Ctl {
  const named = (v: string): string => `--pnx-chrome-mark-${v}`;
  const hexOf = (v: string): string => {
    if (HEX.test(v)) return v;
    const css = ui.env.win.getComputedStyle(ui.kit.app).getPropertyValue(named(v)).trim();
    const parsed = cssToOklch(css);
    return parsed ? toHex(parsed) : LOOK_UI_INK[0];
  };
  const btn = colourButton(ui, ui.t('ui.settings.choose'), (anchor) =>
    openColourPicker(pickerDeps(ui), anchor, {
      value: hexOf(String(b.get())),
      palette: LOOK_UI_INK.map((x, i) => [ui.t('ui.settings.inkN', { n: i + 1 }), x] as const),
      recentKey: 'ink',
      onChange: (x) => {
        if (typeof x !== 'string') return;
        b.set(x.toLowerCase());
        sync();
      },
    }),
  );
  const sync = (): void => {
    const v = String(b.get());
    btn.sw.style.setProperty('--pnx-ui-sw', HEX.test(v) ? v : `var(${named(v)})`);
    btn.code.textContent = hexOf(v).toUpperCase();
  };
  sync();
  return { el: btn.b, sync };
}

const PALETTE: Readonly<Record<string, string>> = DEFAULTS.palette;

/** A product palette colour: the button opens the palette swatches, the only values the setting takes. */
export function paletteCtl({ ui, b }: CtlInput): Ctl {
  const { doc, t } = ui;
  const btn = colourButton(ui, t('ui.settings.choose'), (anchor) => {
    const grid = el(doc, 'div', { class: 'pnx-ui-grid12', role: 'radiogroup' });
    const mark = (): void => {
      for (const c of all(grid, '.pnx-ui-cs'))
        c.setAttribute('aria-checked', String(c.dataset.v === b.get()));
    };
    for (const [name, css] of Object.entries(PALETTE)) {
      const chip = el(doc, 'button', {
        type: 'button',
        class: 'pnx-ui-cs',
        role: 'radio',
        'data-v': name,
        'data-tip': t(`ui.palette.${name}`),
        onclick: () => {
          b.set(name);
          sync();
          mark();
        },
      });
      chip.style.setProperty('background', css);
      grid.append(chip);
    }
    mark();
    ui.pops.open(
      anchor,
      el(doc, 'div', { class: 'pnx-ui-cpick' }, el(doc, 'h6', {}, t('ui.cpick.palette')), grid),
      { align: 'end' },
    );
  });
  const sync = (): void => {
    const v = String(b.get());
    btn.sw.style.setProperty('--pnx-ui-sw', PALETTE[v] ?? '');
    btn.code.textContent = t(`ui.palette.${v}`);
  };
  sync();
  return { el: btn.b, sync };
}

/** The Open layout and Restore panels buttons of the Layout tab. */
export function layoutActCtl({ ui, deps }: CtlInput): Ctl {
  const { doc, t } = ui;
  const open = el(
    doc,
    'button',
    { type: 'button', class: 'pnx-ui-btn pri' },
    icon(doc, 'layout'),
    t('ui.settings.openLayout'),
  );
  const restore = el(
    doc,
    'button',
    { type: 'button', class: 'pnx-ui-btn' },
    t('ui.settings.restorePanels'),
  );
  open.addEventListener('click', () => deps.openLayouts());
  restore.addEventListener('click', () => deps.restorePanels());
  return { el: el(doc, 'div', { class: 'pnx-ui-layact' }, open, restore) };
}
