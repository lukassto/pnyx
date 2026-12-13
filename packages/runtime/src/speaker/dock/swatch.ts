// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../../config/defaults';
import { PEN_COLORS } from '../../logic/look';
import type { SettingId } from '../../logic/settings';
import type { DrawState } from '../../notes/draw';
import { el } from '../kit/dom';
import type { Ui } from '../ui';

const PALETTE: Readonly<Record<string, string>> = DEFAULTS.palette;

/** The setting that holds the colour of the tool in hand, or null for a tool without one. */
function colourSetting(draw: DrawState): SettingId | null {
  if (draw.tool === 'pen' || draw.tool === 'highlighter')
    return PEN_COLORS[draw.color] ?? 'penColor1';
  if (draw.tool === 'laser') return 'laserColor';
  return null;
}

/** The CSS colour of the tool in hand, or null when the tool has none. */
export function swatchColour(ui: Ui, draw: DrawState): string | null {
  const id = colourSetting(draw);
  return id ? (PALETTE[String(ui.settings.get(id))] ?? null) : null;
}

/** The colour popover of the toolbar: the pen slot, then the colours of the palette. */
export function swatchMenu(
  ui: Ui,
  draw: DrawState,
  anchor: Element,
  above: boolean,
  paint: () => void,
): void {
  const { doc, t, settings } = ui;
  const box = el(doc, 'div', { class: 'pnx-ui-swpop' });
  const draw_ = (): void => {
    const id = colourSetting(draw);
    if (!id) return;
    const rows: HTMLElement[] = [];
    if (draw.tool === 'pen' || draw.tool === 'highlighter')
      rows.push(
        el(
          doc,
          'div',
          { class: 'pnx-ui-swrow' },
          ...PEN_COLORS.map((slot, i) => {
            const b = el(doc, 'button', {
              type: 'button',
              class: `pnx-ui-swatch${i === draw.color ? ' on' : ''}`,
              'data-tip': t('ui.tools.ink', { n: i + 1 }),
              'data-kbd': String(i + 1),
              onclick: () => {
                draw.color = i;
                paint();
                draw_();
              },
            });
            b.style.background = PALETTE[settings.get(slot)] ?? '';
            return b;
          }),
        ),
      );
    rows.push(
      el(
        doc,
        'div',
        { class: 'pnx-ui-swrow' },
        ...Object.keys(PALETTE).map((name) => {
          const b = el(doc, 'button', {
            type: 'button',
            class: `pnx-ui-swatch${settings.get(id) === name ? ' on' : ''}`,
            'data-tip': t(`ui.palette.${name}`),
            onclick: () => {
              settings.set(id, name);
              paint();
              draw_();
            },
          });
          b.style.background = PALETTE[name] ?? '';
          return b;
        }),
      ),
    );
    box.replaceChildren(...rows);
  };
  draw_();
  if (box.childElementCount) ui.pops.open(anchor, box, { above, align: 'center' });
}
