// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '@pnyx/app';
import { CLI_DEFAULTS } from '../config/defaults';
import { bannerText } from '../messages/banner';
import { clip, makeStyle } from '../term/style';
import type { Ground, Profile, Style } from '../term/style';
import { BANNER_ART } from './data';
import type { BannerPlan } from './types';

const B = CLI_DEFAULTS.banner;
const ESC = '\u001b[';
const RESET = `${ESC}0m`;

export type Rgb = readonly [number, number, number];

/** What the reveal changes in one frame: how much of the mark and of each text row shows, and where the highlight is. */
export interface Reveal {
  /** Columns of the mark that show, from the left. */
  readonly markCols: number;
  /** Characters of each text row that show. */
  readonly textChars: readonly number[];
}

/** The banner content: the three text rows next to the mark. */
export interface BannerContent {
  readonly version: string;
  /** The dim third row, a hint for the command that shows the banner. Empty for none. */
  readonly hint: string;
}

const hex = (h: string): Rgb =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as Rgb;
export const mix = (a: Rgb, b: Rgb, t: number): Rgb =>
  a.map((v, i) => Math.round(v + ((b[i] ?? v) - v) * t)) as unknown as Rgb;

/** Gradient colour at t from 0 to 1 over three stops. */
export function gradient(ground: Ground, t: number): Rgb {
  const [a, b, c] = B.gradient[ground].map(hex) as [Rgb, Rgb, Rgb];
  const k = Math.min(1, Math.max(0, t));
  return k < 0.5 ? mix(a, b, k * 2) : mix(b, c, (k - 0.5) * 2);
}

function fg(rgb: Rgb, profile: Profile, t: number): string {
  if (profile === 'truecolor') return `${ESC}38;2;${rgb.join(';')}m`;
  if (profile === '256') {
    const ramp = B.ramp256;
    return `${ESC}38;5;${ramp[Math.min(ramp.length - 1, Math.floor(t * ramp.length))] ?? 43}m`;
  }
  return `${ESC}${t > B.i16.brightFrom ? B.i16.nameBright : B.i16.name}m`;
}

const MARK_WIDTH = Array.from(BANNER_ART.mark[0]).length;

/** One row of the mark in the gradient, bold, with `glow` giving a colour per column during the reveal. */
function markRow(
  row: string,
  plan: BannerPlan,
  cols: number,
  glow?: (x: number) => Rgb | undefined,
): string {
  const cells = Array.from(row).map((ch, x) => (x < cols ? ch : ' '));
  if (plan.profile === 'mono') return cells.join('');
  let out = `${ESC}1m`;
  cells.forEach((ch, x) => {
    const t = x / Math.max(1, MARK_WIDTH - 1);
    out += ch === ' ' ? ch : `${fg(glow?.(x) ?? gradient(plan.ground, t), plan.profile, t)}${ch}`;
  });
  return `${out}${RESET}`;
}

/** The three text rows: `pnyx 0.2.0`, the tagline, the hint. Plain text, styled by `textRows`. */
export function textParts(content: BannerContent, room: number): readonly [string, string, string] {
  const name = bannerText('name', { name: APP_DEFAULTS.bin, version: content.version });
  const long = bannerText('tagline');
  const tagline = Array.from(long).length <= room ? long : bannerText('taglineShort');
  return [name, tagline, content.hint];
}

function textRows(s: Style, parts: readonly string[], shown: readonly number[]): string[] {
  const cut = (text: string, i: number): string => Array.from(text).slice(0, shown[i]).join('');
  const [name = '', tagline = '', hint = ''] = parts;
  const [word = '', ...rest] = cut(name, 0).split(' ');
  return [
    `${s.bold(word)}${rest.length > 0 ? ` ${s.dim(rest.join(' '))}` : ''}`,
    s.dim(cut(tagline, 1)),
    s.dim(cut(hint, 2)),
  ];
}

/**
 * The banner rows. With Unicode: the mark on the left and the text on the right. Without
 * Unicode the mark is left out. Every row is cut to the columns of the plan, so none can wrap.
 */
export function bannerLines(
  plan: BannerPlan,
  content: BannerContent,
  reveal?: Reveal,
  glow?: (x: number) => Rgb | undefined,
): string[] {
  const s = makeStyle(plan.profile, plan.ground);
  const margin = ' '.repeat(B.margin);
  const lead = plan.unicode ? B.margin + MARK_WIDTH + B.gap : B.margin;
  const parts = textParts(content, plan.columns - lead);
  const shown = reveal?.textChars ?? parts.map((p) => Array.from(p).length);
  const text = textRows(s, parts, shown);
  const rows = BANNER_ART.mark.map((art, r) => {
    const left = plan.unicode
      ? `${markRow(art, plan, reveal?.markCols ?? MARK_WIDTH, glow)}${' '.repeat(B.gap)}`
      : '';
    return clip(`${margin}${left}${text[r] ?? ''}`, plan.columns).trimEnd();
  });
  while (rows.length > 0 && rows.at(-1)?.trim() === '') rows.pop();
  return rows;
}

/** One line for a later command of the same session: `◆ pnyx 0.2.0`. */
export function headerLine(plan: BannerPlan, version: string): string {
  const s = makeStyle(plan.profile, plan.ground, { unicode: plan.unicode });
  const line = `${' '.repeat(B.margin)}${s.mint(s.g.step)} ${s.bold(APP_DEFAULTS.bin)} ${s.dim(version)}`;
  return clip(line, plan.columns);
}

/** Columns of the mark, for the reveal. */
export const markWidth = (): number => MARK_WIDTH;
