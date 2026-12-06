// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { bannerText } from '../messages/banner';
import type { Ground, Profile } from '../term/style';
import { BANNER_ART } from './data';
import type { BannerPlan } from './types';

const B = CLI_DEFAULTS.banner;
const ESC = '\u001b[';
const RESET = `${ESC}0m`;

export type Rgb = readonly [number, number, number];
type Role = 'mark' | 'name' | 'tag' | 'ver' | ' ';
export interface Cell {
  readonly ch: string;
  readonly role: Role;
  /** Column inside its own element, for the gradient and the sweep. */
  readonly x: number;
}
export interface Layout {
  readonly rows: readonly (readonly Cell[])[];
  readonly nameWidth: number;
  readonly markHeight: number;
  readonly tagLength: number;
}
/** Per-cell override while animating: hidden, or a colour for this frame. */
export interface CellState {
  readonly show: boolean;
  readonly rgb?: Rgb | undefined;
}
export type CellFn = (cell: Cell, row: number) => CellState;

const hex = (h: string): Rgb =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as Rgb;
const mix = (a: Rgb, b: Rgb, t: number): Rgb =>
  a.map((v, i) => Math.round(v + ((b[i] ?? v) - v) * t)) as unknown as Rgb;

/** Gradient colour at t from 0 to 1 over three stops. */
export function gradient(ground: Ground, t: number): Rgb {
  const [a, b, c] = B.gradient[ground].map(hex) as [Rgb, Rgb, Rgb];
  const k = Math.min(1, Math.max(0, t));
  return k < 0.5 ? mix(a, b, k * 2) : mix(b, c, (k - 0.5) * 2);
}
export const accent = (ground: Ground): Rgb => hex(B.gradient[ground][1]);

function fg(rgb: Rgb, profile: Profile, t: number): string {
  if (profile === 'truecolor') return `${ESC}38;2;${rgb.join(';')}m`;
  if (profile === '256') {
    const ramp = B.ramp256;
    return `${ESC}38;5;${ramp[Math.min(ramp.length - 1, Math.floor(t * ramp.length))] ?? 43}m`;
  }
  return `${ESC}${t > B.i16.brightFrom ? B.i16.nameBright : B.i16.name}m`;
}

const row = (art: string, role: Role): Cell[] =>
  Array.from(art).map((ch, x) => ({ ch, role: ch === ' ' ? ' ' : role, x }));
const blanks = (n: number): Cell[] =>
  Array.from({ length: n }, () => ({ ch: ' ', role: ' ', x: 0 }));

/** The cell grid: the mark on the left, the wordmark and the tagline on the right. */
export function layout(compact: boolean, version: string): Layout {
  const mark = compact ? BANNER_ART.compact : BANNER_ART.mark;
  const nameWidth = compact ? 0 : BANNER_ART.name[0].length;
  const tag = bannerText(compact ? 'taglineShort' : 'tagline');
  const nameTop = Math.max(0, Math.floor((mark.length - (BANNER_ART.name.length + 2)) / 2));
  const tagRow = compact ? 2 : nameTop + BANNER_ART.name.length + 1;
  const rows = mark.map((m, r): Cell[] => {
    const cells = [...row(m, 'mark'), ...blanks(B.gap)];
    if (compact) {
      if (r === 1)
        Array.from(bannerText('compactName', { version })).forEach((ch, i) =>
          cells.push({ ch, role: i < 4 ? 'name' : 'ver', x: i * 2 }),
        );
    } else if (r >= nameTop && r - nameTop < BANNER_ART.name.length)
      cells.push(...row(BANNER_ART.name[r - nameTop] ?? '', 'name'));
    if (r === tagRow) cells.push(...row(tag, 'tag'));
    return cells;
  });
  return { rows, nameWidth, markHeight: mark.length, tagLength: tag.length };
}

/** Paints a layout. Trailing blanks are dropped, `cellFn` hides or recolours cells for animation. */
/** Character, bold/dim attribute and colour escape of one cell. */
function styleCell(
  cell: Cell,
  st: CellState,
  plan: BannerPlan,
  width: number,
): { ch: string; a: string; k: string } {
  if (cell.role !== ' ' && !st.show) return { ch: ' ', a: '', k: '' };
  if (plan.profile === 'mono' || cell.ch === ' ') return { ch: cell.ch, a: '', k: '' };
  const t = cell.x / width;
  if (cell.role === 'mark')
    return { ch: cell.ch, a: '1', k: st.rgb ? fg(st.rgb, plan.profile, 0) : `${ESC}39m` };
  if (cell.role === 'name')
    return {
      ch: cell.ch,
      a: '1',
      k: fg(st.rgb ?? gradient(plan.ground, t), plan.profile, Math.min(1, t)),
    };
  return { ch: cell.ch, a: '2', k: '' };
}

export function paint(L: Layout, plan: BannerPlan, cellFn?: CellFn): string[] {
  const width = Math.max(1, L.nameWidth);
  return L.rows.map((cells, r) => {
    const last = cells.findLastIndex((c) => c.role !== ' ');
    let line = '';
    let attr = '';
    let col = '';
    cells.slice(0, last + 1).forEach((cell) => {
      const { ch, a, k } = styleCell(cell, cellFn?.(cell, r) ?? { show: true }, plan, width);
      if (ch !== ' ') {
        if (a !== attr) {
          line += (attr ? RESET : '') + (a ? `${ESC}${a}m` : '');
          attr = a;
          col = '';
        }
        // The default-foreground code right after a reset would repeat what the reset did.
        if (k !== col && !(k === `${ESC}39m` && col === '')) {
          line += k;
          col = k;
        }
      }
      line += ch;
    });
    return ' '.repeat(B.margin) + line + (attr ? RESET : '');
  });
}

/** The finished banner, one string per row. No escape codes at all for the mono profile. */
export const bannerLines = (plan: BannerPlan, version: string): string[] =>
  paint(layout(plan.compact, version), plan);

/** Columns the full banner needs. A terminal narrower than this gets the compact one. */
export const fullWidth = (): number =>
  Math.max(...paint(layout(false, ''), { profile: 'mono' } as BannerPlan).map((l) => l.length));
