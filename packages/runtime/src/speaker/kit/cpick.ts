// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_SPEAKER_PREFS_RECENT_COLOURS } from '../../config/generated';
import {
  CHANNEL_MAX,
  type Oklch,
  channelGradient,
  channelText,
  hexToOklch,
  oklchCss,
  pushRecent,
  toHex,
} from '../logic/colour';
import type { HueChroma } from '../logic/prefs';
import { accentPreview, compareChips, inkPreview } from './cpick-view';
import { all, el, ibtn } from './dom';
import type { Kit } from './host';
import type { Pop, Pops } from './pop';
import { seg } from './controls';
import type { ShowToast } from './toast';

/** Recent colours per picker, stored by the page. */
export interface RecentPort {
  readonly get: (key: string) => Oklch[];
  readonly set: (key: string, list: readonly Oklch[]) => void;
}

/** What a picker edits. An accent picker works on hue and chroma, an ink picker on hex. */
export interface PickerOptions {
  readonly value: string | HueChroma;
  readonly palette: readonly (readonly [string, string | HueChroma])[];
  readonly onChange: (v: string | Oklch, commit: boolean) => void;
  readonly recentKey: string;
  readonly accent?: boolean;
}

/** Ports of the picker. */
export interface PickerDeps {
  readonly kit: Kit;
  readonly pops: Pops;
  readonly toast: ShowToast;
  readonly recent: RecentPort;
}

interface EyeDropperLike {
  open(): Promise<{ sRGBHex: string }>;
}

/** Open the colour picker below an anchor. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the colour being edited across every handler of the picker.
export function openColourPicker(d: PickerDeps, anchor: Element, o: PickerOptions): Pop {
  const { kit } = d;
  const { doc, t } = kit;
  const themeL = (): number =>
    parseFloat(kit.env.win.getComputedStyle(kit.app).getPropertyValue('--pnx-ui-accent-l')) || 0.7;
  const toObj = (v: string | HueChroma): Oklch =>
    typeof v === 'string'
      ? (hexToOklch(v) ?? { l: 0.5, c: 0, h: 0 })
      : { l: v.l ?? themeL(), c: v.c, h: v.h };
  const before = toObj(o.value);
  let cur: Oklch = { ...before };
  const recents = d.recent.get(o.recentKey);
  const cmp = el(doc, 'div', { class: 'cmp' });
  const hex = el(doc, 'input', { class: 'pnx-ui-hex', spellcheck: 'false', maxlength: 7 });
  const pv = el(doc, 'div', { class: 'pv' });
  const body = el(doc, 'div');
  const draw = (keepHex = false): void => {
    cmp.replaceChildren(...compareChips(doc, before, cur));
    if (!keepHex) hex.value = toHex(cur).toUpperCase();
    hex.classList.remove('bad');
    pv.replaceChildren(...(o.accent ? accentPreview(doc, t, cur) : [inkPreview(doc, cur)]));
    for (const b of all(body, '.pnx-ui-cs'))
      b.setAttribute('aria-checked', String(b.dataset.hex === toHex(cur)));
    for (const r of all<HTMLInputElement>(body, '.pnx-ui-sl input')) {
      const k = r.dataset.k as keyof Oklch;
      r.value = String(cur[k]);
      const out = r.nextElementSibling;
      if (out) out.textContent = channelText(cur, k);
      r.style.setProperty('--bg', channelGradient(cur, k));
    }
  };
  const emit = (commit: boolean): void => {
    o.onChange(o.accent ? { ...cur } : toHex(cur), commit);
    draw();
  };
  const chip = (val: Oklch, tip: string, radio: boolean): HTMLElement => {
    const b = el(doc, 'button', {
      type: 'button',
      class: 'pnx-ui-cs',
      role: radio ? 'radio' : null,
      'data-hex': toHex(val),
      'data-tip': tip,
      'aria-checked': 'false',
      onclick: () => {
        cur = { ...val };
        emit(true);
      },
    });
    b.style.background = oklchCss(val);
    return b;
  };
  const swatches = (): void => {
    const g = el(doc, 'div', { class: 'pnx-ui-grid12', role: 'radiogroup' });
    for (const [name, v] of o.palette) g.append(chip(toObj(v), name, true));
    body.replaceChildren(el(doc, 'h6', {}, t('ui.cpick.palette')), g);
    if (recents.length) {
      const r = el(doc, 'div', { class: 'pnx-ui-grid12' });
      for (const x of recents) r.append(chip(x, toHex(x).toUpperCase(), false));
      body.append(el(doc, 'h6', {}, t('ui.cpick.recent')), r);
    }
    draw();
  };
  const custom = (): void => {
    body.replaceChildren();
    for (const k of ['l', 'c', 'h'] as const) {
      const input = el(doc, 'input', {
        type: 'range',
        'data-k': k,
        min: 0,
        max: CHANNEL_MAX[k],
        step: k === 'h' ? 1 : 0.001,
      });
      input.addEventListener('input', () => {
        cur = { ...cur, [k]: Number(input.value) };
        emit(false);
      });
      body.append(
        el(doc, 'div', { class: 'pnx-ui-sl' }, k.toUpperCase(), input, el(doc, 'output')),
      );
    }
    body.append(el(doc, 'p', { class: 'pnx-ui-hint' }, t('ui.cpick.oklchHint')));
    draw();
  };
  hex.addEventListener('input', () => {
    const v = hexToOklch(hex.value);
    if (!v) {
      hex.classList.add('bad');
      return;
    }
    cur = v;
    o.onChange(o.accent ? { ...cur } : toHex(cur), false);
    draw(true);
  });
  const dropper = (kit.env.win as unknown as { EyeDropper?: new () => EyeDropperLike }).EyeDropper;
  const eye = ibtn(
    doc,
    'drop',
    t('ui.cpick.eyedropper'),
    () => {
      if (!dropper) {
        d.toast(t('ui.cpick.noEyedropper'));
        return;
      }
      new dropper()
        .open()
        .then((r) => {
          cur = hexToOklch(r.sRGBHex) ?? cur;
          emit(true);
        })
        .catch(() => undefined);
    },
    { 'data-sub': dropper ? null : t('ui.cpick.eyedropperMissing') },
  );
  const tabs = seg(
    doc,
    [
      ['swatches', t('ui.cpick.swatches')],
      ['custom', t('ui.cpick.custom')],
    ],
    'swatches',
    (v) => {
      if (v === 'swatches') swatches();
      else custom();
    },
    'block',
  );
  const root = el(
    doc,
    'div',
    { class: 'pnx-ui-cpick' },
    pv,
    el(doc, 'div', { class: 'top' }, cmp, eye),
    el(doc, 'div', { class: 'row' }, hex),
    tabs.el,
    body,
  );
  swatches();
  return d.pops.open(anchor, root, {
    align: 'end',
    onClose: () => {
      if (toHex(before) === toHex(cur)) return;
      d.recent.set(o.recentKey, pushRecent(recents, cur, ENV_SPEAKER_PREFS_RECENT_COLOURS));
    },
  });
}
