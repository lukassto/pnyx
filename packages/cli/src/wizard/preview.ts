// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { wiz } from '../messages/wizard';
import type { Style } from '../term/style';
import type { ThemeLook } from './look-data';

const BOLD = '\u001b[1m';
const NORMAL = '\u001b[22m';
const RESET = '\u001b[0m';
const ACCENT_BAR = '▌';
const PAD = '  ';

const hex = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const cube = (v: number): number => Math.round((v / 255) * 5);
const near256 = ([r, g, b]: [number, number, number]): number =>
  16 + 36 * cube(r) + 6 * cube(g) + cube(b);

type Seg = readonly [text: string, fg: string, bg: string, bold?: boolean];

/**
 * A readable 3-line mini slide in the real colours of the theme: text, not colour bars.
 * Needs 256 colours or more, so 16 colour and mono terminals get no preview.
 */
export function slidePreview(s: Style, th: ThemeLook, width: number): string[] {
  if (!s.on || s.profile === '16') return [];
  const code = (layer: 38 | 48, h: string): string => {
    const c = hex(h);
    return s.profile === 'truecolor'
      ? `\u001b[${layer};2;${c.join(';')}m`
      : `\u001b[${layer};5;${near256(c)}m`;
  };
  const line = (segs: readonly Seg[]): string => {
    let used = 0;
    let out = '';
    for (const [text, fg, bg, bold] of segs) {
      out += `${code(48, bg)}${code(38, fg)}${bold === true ? BOLD : NORMAL}${text}`;
      used += Array.from(text).length;
    }
    return `${out}${code(48, th.bg)}${' '.repeat(Math.max(0, width - used))}${RESET}`;
  };
  return [
    line([[`${PAD}${wiz('previewTitle')}`, th.ink, th.bg, true]]),
    line([[`${PAD}${wiz('previewSub')}`, th.muted, th.bg]]),
    line([
      [PAD, th.bg, th.bg],
      [ACCENT_BAR, th.accent, th.bg],
      [wiz('previewPoint'), th.ink, th.bg],
      ['   ', th.bg, th.bg],
      [wiz('previewChart'), th.ink, th.surface],
      [PAD, th.bg, th.bg],
      [wiz('previewNext'), th.accent, th.surface],
    ]),
  ];
}
