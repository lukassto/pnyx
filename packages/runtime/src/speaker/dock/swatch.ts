// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../../config/defaults';
import { LOOK_UI_INK } from '../../config/generated';
import { HEX } from '../../logic/fields';
import { PEN_COLORS } from '../../logic/look';
import type { SettingId } from '../../logic/settings';
import type { DrawState } from '../../notes/draw';
import { el } from '../kit/dom';
import { openColourPicker } from '../kit/cpick';
import { cssToOklch, toHex } from '../logic/colour';
import { pickerDeps } from '../settings/controls';
import type { Ui } from '../ui';

const PALETTE: Readonly<Record<string, string>> = DEFAULTS.palette;

/** The pointer tones of the product, as the CSS colour each one paints. */
const TONES: Readonly<Record<string, string>> = {
  black: 'var(--pnx-chrome-tone-black)',
  white: 'var(--pnx-chrome-tone-white)',
  magenta: 'var(--pnx-chrome-tone-magenta)',
  accent: 'var(--pnx-ui-accent)',
};

/** The setting that holds the colour of the tool in hand, or null for a tool without one. */
function colourSetting(draw: DrawState): SettingId | null {
  switch (draw.tool) {
    case 'pen':
    case 'highlighter':
      return PEN_COLORS[draw.color] ?? 'penColor1';
    case 'laser':
      return 'laserColor';
    case 'pointer':
      return 'pointerTone';
    case 'mark':
      return 'markColor';
    default:
      return null;
  }
}

/** A stored marker colour as CSS: a free hex, or the product's named colour. */
const markCss = (v: string): string => (HEX.test(v) ? v : `var(--pnx-chrome-mark-${v})`);

/** The CSS colour of the tool in hand, or null when the tool has none. */
export function swatchColour(ui: Ui, draw: DrawState): string | null {
  const id = colourSetting(draw);
  if (!id) return null;
  const v = String(ui.settings.get(id));
  if (id === 'pointerTone') return TONES[v] ?? null;
  if (id === 'markColor') return markCss(v);
  return PALETTE[v] ?? null;
}

/** A round colour button of a popover row. */
function chip(
  ui: Ui,
  o: { css: string; tip: string; on: boolean; kbd?: string; run: () => void },
): HTMLElement {
  const b = el(ui.doc, 'button', {
    type: 'button',
    class: `pnx-ui-swatch${o.on ? ' on' : ''}`,
    'data-tip': o.tip,
    'data-kbd': o.kbd,
    onclick: o.run,
  });
  b.style.background = o.css;
  return b;
}

/** The marker colour: the colour picker over the ink palette, any hex allowed. */
function markPicker(ui: Ui, anchor: Element, paint: () => void): void {
  const cur = ui.settings.get('markColor');
  const css = ui.env.win
    .getComputedStyle(ui.kit.app)
    .getPropertyValue(`--pnx-chrome-mark-${cur}`)
    .trim();
  const named = cssToOklch(css);
  const start = HEX.test(cur) ? cur : named ? toHex(named) : LOOK_UI_INK[0];
  openColourPicker(pickerDeps(ui), anchor, {
    value: start,
    palette: LOOK_UI_INK.map((x, i) => [ui.t('ui.tools.ink', { n: i + 1 }), x] as const),
    recentKey: 'ink',
    onChange: (x) => {
      if (typeof x !== 'string') return;
      ui.settings.set('markColor', x.toLowerCase());
      paint();
    },
  });
}

/** The colour popover of the toolbar: the pen slot, then the colours the tool in hand takes. */
export function swatchMenu(
  ui: Ui,
  draw: DrawState,
  anchor: Element,
  above: boolean,
  paint: () => void,
): void {
  const { doc, t, settings } = ui;
  if (draw.tool === 'mark') return markPicker(ui, anchor, paint);
  const box = el(doc, 'div', { class: 'pnx-ui-swpop' });
  const fill = (): void => {
    const id = colourSetting(draw);
    if (!id) return;
    const rows: HTMLElement[] = [];
    const redraw = (): void => {
      paint();
      fill();
    };
    if (draw.tool === 'pen' || draw.tool === 'highlighter')
      rows.push(
        el(
          doc,
          'div',
          { class: 'pnx-ui-swrow' },
          ...PEN_COLORS.map((slot, i) =>
            chip(ui, {
              css: PALETTE[settings.get(slot)] ?? '',
              tip: t('ui.tools.ink', { n: i + 1 }),
              kbd: String(i + 1),
              on: i === draw.color,
              run: () => {
                draw.color = i;
                redraw();
              },
            }),
          ),
        ),
      );
    const choices: readonly (readonly [string, string, string])[] =
      id === 'pointerTone'
        ? Object.entries(TONES).map(([n, css]) => [n, css, t(`ui.settings.o.${n}`)] as const)
        : Object.entries(PALETTE).map(([n, css]) => [n, css, t(`ui.palette.${n}`)] as const);
    rows.push(
      el(
        doc,
        'div',
        { class: 'pnx-ui-swrow' },
        ...choices.map(([name, css, label]) =>
          chip(ui, {
            css,
            tip: label,
            on: settings.get(id) === name,
            run: () => {
              settings.set(id, name);
              redraw();
            },
          }),
        ),
      ),
    );
    box.replaceChildren(...rows);
  };
  fill();
  if (box.childElementCount) ui.pops.open(anchor, box, { above, align: 'center' });
}
