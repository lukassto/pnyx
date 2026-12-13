// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Decl } from './css-parse';
import { parseGradients } from './gradient';
import type { Gradient } from './gradient';
import type { Sheet } from './sheet';

/** A gradient on a decorative element of the page, with the selector it came from. */
export interface Glow {
  readonly value: Gradient;
  readonly from: string;
}

const GLOW_NAME = /[.#][\w-]*(?:glow|halo|blob|orb|aurora|bloom)[\w-]*$/;
const BACKDROP = /(?:^|[\s>+~])(?:#bg|\.bg|\.backdrop|\.background)(?:[\s>+~]|$)/;
const PSEUDO = /^(?:body|html|:root|\.slide|section|\.stage|\.deck)::?(?:before|after)$/;
const BG_PROPS = new Set(['background', 'background-image']);
const MAX_GLOWS = 4;

/** Whether one selector of a rule names a glow element, a child of a backdrop or a page pseudo-element. */
function isGlowSelector(part: string): boolean {
  const selector = part.trim().toLowerCase();
  const last = selector.split(/[\s>+~]+/).pop() ?? '';
  if (PSEUDO.test(last)) return true;
  if (last.includes(':')) return false;
  return GLOW_NAME.test(last) || (BACKDROP.test(selector) && /^[.#]/.test(last));
}

const percent = (decls: readonly Decl[], prop: string): number | undefined => {
  const value = decls.findLast((d) => d.prop === prop)?.value.trim();
  const match = value === undefined ? undefined : /^(-?\d+(?:\.\d+)?)%$/.exec(value);
  return match?.[1] === undefined ? undefined : Number.parseFloat(match[1]);
};

/** The centre and radius of the box a rule gives its element, from percentages only. */
function placeOf(decls: readonly Decl[]): { cx?: number; cy?: number; radius?: number } {
  const [left, right, top, bottom] = ['left', 'right', 'top', 'bottom'].map((p) =>
    percent(decls, p),
  );
  const [width, height] = [percent(decls, 'width'), percent(decls, 'height')];
  const centre = (
    start: number | undefined,
    end: number | undefined,
    size: number | undefined,
  ): number | undefined => {
    if (start !== undefined && size !== undefined) return start + size / 2;
    if (end !== undefined && size !== undefined) return 100 - end - size / 2;
    return start ?? (end === undefined ? undefined : 100 - end);
  };
  const cx = centre(left, right, width);
  const cy = centre(top, bottom, height);
  const size = Math.max(width ?? 0, height ?? 0);
  return {
    ...(cx === undefined ? {} : { cx }),
    ...(cy === undefined ? {} : { cy }),
    ...(size > 0 ? { radius: Math.min(0.9, Math.max(0.15, size / 200)) } : {}),
  };
}

/**
 * Radial and linear gradients of decorative elements such as `#bg .glow1`, `.glow` or
 * `body::before`. A glow that names its box in percent is placed there and sized by it.
 */
export function glowGradients(sheet: Sheet): Glow[] {
  const out: Glow[] = [];
  for (const rule of sheet.rules) {
    const part = rule.selector.split(',').find(isGlowSelector);
    if (part === undefined) continue;
    const background = rule.decls.findLast((d) => BG_PROPS.has(d.prop))?.value;
    const found = background === undefined ? [] : parseGradients(background);
    const place = placeOf(rule.decls);
    for (const gradient of found.slice(0, 1))
      out.push({
        value: gradient.kind === 'radial' ? { ...gradient, ...place } : gradient,
        from: part.trim().slice(0, 60),
      });
    if (out.length >= MAX_GLOWS) break;
  }
  return out;
}
