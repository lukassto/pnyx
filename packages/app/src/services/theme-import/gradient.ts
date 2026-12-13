// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { splitTop } from './css-parse';
import { closeParen, colorsIn, firstColor } from './css-values';
import type { Rgba } from './css-values';
import { IMPORT_LIMITS as L } from './limits';

/** One colour stop. `at` is a percent from 0 to 100. */
interface Stop {
  readonly color: Rgba;
  readonly at: number;
}

/** A gradient reduced to what an SVG can draw: kind, angle or centre, and the stops. */
export interface Gradient {
  readonly kind: 'linear' | 'radial';
  /** CSS angle in degrees for a linear gradient. */
  readonly angle: number;
  /** Centre of a radial gradient, in percent. */
  readonly cx: number;
  readonly cy: number;
  /** Radius of a radial gradient as a share of the slide, when the source box says how large it is. */
  readonly radius?: number;
  readonly stops: readonly Stop[];
  /** Set when the source used something an SVG cannot draw, such as `conic-gradient`. */
  readonly approximated: boolean;
}

const KINDS = /^(?:repeating-)?(linear|radial|conic)-gradient\($/i;
const SIDES: Readonly<Record<string, number>> = {
  top: 0,
  right: 90,
  bottom: 180,
  left: 270,
  'top right': 45,
  'right top': 45,
  'bottom right': 135,
  'right bottom': 135,
  'bottom left': 225,
  'left bottom': 225,
  'top left': 315,
  'left top': 315,
};
const KEYWORD_AT: Readonly<Record<string, number>> = {
  left: 0,
  top: 0,
  center: 50,
  right: 100,
  bottom: 100,
};

const stripFunctions = (text: string): string => text.replace(/[a-z-]+\([^()]*\)/gi, '');

function angleOf(head: string): number | undefined {
  const deg = /^(-?\d+(?:\.\d+)?)(deg|turn|rad|grad)$/i.exec(head);
  if (deg?.[1] !== undefined) {
    const n = Number.parseFloat(deg[1]);
    const unit = (deg[2] ?? '').toLowerCase();
    return unit === 'turn'
      ? n * 360
      : unit === 'rad'
        ? (n * 180) / Math.PI
        : unit === 'grad'
          ? n * 0.9
          : n;
  }
  const to = /^to\s+(.+)$/i.exec(head);
  return to?.[1] === undefined ? undefined : SIDES[to[1].toLowerCase().replace(/\s+/g, ' ')];
}

function centreOf(head: string): { cx: number; cy: number } {
  const at = /\bat\s+(.+)$/i.exec(head)?.[1]?.toLowerCase() ?? 'center';
  const parts = at.split(/\s+/).map((part) => {
    const pct = /^(-?\d+(?:\.\d+)?)%$/.exec(part);
    return pct?.[1] === undefined ? KEYWORD_AT[part] : Number.parseFloat(pct[1]);
  });
  const [x, y] = parts;
  // One keyword on the vertical axis, such as `at top`, leaves x centred.
  const vertical = parts.length === 1 && (at === 'top' || at === 'bottom');
  return {
    cx: vertical ? 50 : (x ?? 50),
    cy: vertical ? (x ?? 50) : (y ?? 50),
  };
}

/** Fills missing stop positions: the ends at 0 and 100, the rest evenly between known ones. */
function place(raw: readonly { color: Rgba; at: number | undefined }[]): Stop[] {
  const at = raw.map((s, i) => s.at ?? (i === 0 ? 0 : i === raw.length - 1 ? 100 : undefined));
  for (let i = 0; i < at.length; i++) {
    if (at[i] !== undefined) continue;
    let next = i;
    while (at[next] === undefined) next++;
    const prev = at[i - 1] ?? 0;
    const span = (at[next] ?? 100) - prev;
    for (let k = i; k < next; k++) at[k] = prev + (span * (k - i + 1)) / (next - i + 1);
  }
  return raw.map((s, i) => ({
    color: s.color,
    at: Math.min(100, Math.max(0, at[i] ?? 0)),
  }));
}

function parseOne(kind: string, args: string): Gradient | undefined {
  const parts = splitTop(args, ',');
  const first = parts[0] ?? '';
  const hasColor = colorsIn(first).colors.length > 0;
  const head = hasColor ? '' : first;
  const angle = hasColor ? undefined : angleOf(head);
  const raw: { color: Rgba; at: number | undefined }[] = [];
  for (const part of hasColor ? parts : parts.slice(1)) {
    const color = firstColor(part);
    if (color === undefined) continue;
    const pct = /(-?\d+(?:\.\d+)?)%/.exec(stripFunctions(part));
    raw.push({ color, at: pct?.[1] === undefined ? undefined : Number.parseFloat(pct[1]) });
    if (raw.length >= L.maxGradientStops) break;
  }
  if (raw.length < 2) return undefined;
  const centre = centreOf(head);
  return {
    kind: kind === 'linear' ? 'linear' : 'radial',
    angle: angle ?? 180,
    ...centre,
    stops: place(raw),
    approximated: kind === 'conic',
  };
}

/** Every gradient of a background value, in source order. Unreadable ones are left out. */
export function parseGradients(value: string): Gradient[] {
  const out: Gradient[] = [];
  const re = /(?:repeating-)?(?:linear|radial|conic)-gradient\(/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(value)) !== null) {
    const close = closeParen(value, m.index + m[0].length - 1);
    const kind = KINDS.exec(m[0])?.[1]?.toLowerCase();
    if (close < 0 || kind === undefined) break;
    const parsed = parseOne(kind, value.slice(m.index + m[0].length, close));
    if (parsed !== undefined) out.push(parsed);
    re.lastIndex = close + 1;
  }
  return out;
}
