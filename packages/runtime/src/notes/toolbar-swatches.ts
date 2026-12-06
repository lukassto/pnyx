// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { h, setVar } from '../dom/h';
import { PEN_COLORS } from '../logic/look';
import type { Ctx } from './ctx';
import type { DrawState } from './draw';

export interface Swatches {
  readonly el: HTMLElement;
  setColor(index: number): void;
  /** Repaint the swatches after the pen colours changed in the settings. */
  repaint(): void;
}

/** The pen colour buttons. The chosen index lives in `draw.color`. */
export function createSwatches(ctx: Ctx, draw: DrawState): Swatches {
  const { env, t, settings } = ctx;
  const swatches = Array.from({ length: DEFAULTS.penSlots }, (_, i) => {
    const label = `${t('key.colors')} ${i + 1}`;
    const b = h(env.doc, 'button', {
      type: 'button',
      class: 'pnx-swatch',
      title: label,
      'aria-label': label,
    });
    b.addEventListener('click', () => setColor(i));
    return b;
  });
  const setColor = (i: number): void => {
    draw.color = Math.max(0, Math.min(DEFAULTS.penSlots - 1, i));
    swatches.forEach((s, j) => s.classList.toggle('is-on', j === draw.color));
  };
  const repaint = (): void => {
    const palette: Record<string, string> = DEFAULTS.palette;
    swatches.forEach((s, i) =>
      setVar(s, '--c', palette[settings.get(PEN_COLORS[i] ?? 'penColor1')] ?? 'currentColor'),
    );
  };
  repaint();
  setColor(0);
  return { el: h(env.doc, 'span', { class: 'pnx-swatches' }, ...swatches), setColor, repaint };
}
