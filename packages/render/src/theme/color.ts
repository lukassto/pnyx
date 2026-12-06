// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Colour maths for theme tokens: parsing, WCAG contrast and OKLCH output. Pure and dependency free. */
export interface Rgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const num = (token: string): number => Number.parseFloat(token);

function fromHex(hex: string): Rgba | undefined {
  const body = hex.slice(1);
  const full = body.length <= 4 ? body.replace(/./g, (c) => c + c) : body;
  if (!/^[0-9a-f]+$/i.test(full)) return undefined;
  const channel = (i: number): number => Number.parseInt(full.slice(i, i + 2), 16);
  return {
    r: channel(0),
    g: channel(2),
    b: channel(4),
    a: full.length === 8 ? channel(6) / 255 : 1,
  };
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number): number => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number): number => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

function fromFunction(value: string): Rgba | undefined {
  const match = /^(rgba?|hsla?)\((.*)\)$/i.exec(value.trim());
  if (match?.[1] === undefined || match[2] === undefined) return undefined;
  const parts = match[2].split(/[\s,/]+/).filter((part) => part !== '');
  if (parts.length < 3) return undefined;
  const alphaToken = parts[3];
  const a =
    alphaToken === undefined
      ? 1
      : alphaToken.endsWith('%')
        ? num(alphaToken) / 100
        : num(alphaToken);
  const [p0, p1, p2] = parts.map(num) as [number, number, number];
  if (match[1].toLowerCase().startsWith('rgb')) {
    const scale = (token: string | undefined, v: number): number =>
      token?.endsWith('%') === true ? (v / 100) * 255 : v;
    return { r: scale(parts[0], p0), g: scale(parts[1], p1), b: scale(parts[2], p2), a };
  }
  const [r, g, b] = hslToRgb(((p0 % 360) + 360) % 360, p1 / 100, p2 / 100);
  return { r, g, b, a };
}

/** Parses the colour syntaxes the theme schema allows. Returns undefined for anything else. */
export function parseColor(value: string): Rgba | undefined {
  return value.startsWith('#') ? fromHex(value) : fromFunction(value);
}

const linear = (channel: number): number => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const luminance = ({ r, g, b }: Rgba): number =>
  0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** WCAG 2.2 contrast ratio between two opaque colours, from 1 to 21. */
export function contrastRatio(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Mixes `top` over `base` by alpha, giving an opaque colour. */
export function over(top: Rgba, base: Rgba): Rgba {
  const mix = (t: number, b: number): number => t * top.a + b * (1 - top.a);
  return { r: mix(top.r, base.r), g: mix(top.g, base.g), b: mix(top.b, base.b), a: 1 };
}

/** `oklch(L C H / A)` for CSS custom properties, rounded for small, stable output. */
export function toOklch({ r, g, b, a }: Rgba): string {
  const [lr, lg, lb] = [linear(r), linear(g), linear(b)] as const;
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const chroma = Math.hypot(A, B);
  const hue = chroma < 0.0004 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
  const alpha =
    a < 1
      ? ` / ${clamp(a, 0, 1)
          .toFixed(3)
          .replace(/\.?0+$/, '')}`
      : '';
  return `oklch(${L.toFixed(4)} ${chroma.toFixed(4)} ${hue.toFixed(1)}${alpha})`;
}
