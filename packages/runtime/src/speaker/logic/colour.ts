// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** A colour in OKLCH: lightness 0 to 1, chroma 0 to about 0.4, hue in degrees. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

function toLinear(l: number, c: number, hue: number): [number, number, number] {
  const hr = (hue * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);
  const l3 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m3 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s3 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  ];
}

const encode = (v: number): number => {
  const x = clamp(v, 0, 1);
  return Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255);
};

/** sRGB channels 0 to 255 of a colour, clipped, and whether it was inside the sRGB gamut. */
export function oklchToRgb(c: Oklch): { rgb: [number, number, number]; inGamut: boolean } {
  const lin = toLinear(c.l, c.c, c.h);
  const inGamut = lin.every((v) => v > -0.0005 && v < 1.0005);
  return { rgb: [encode(lin[0]), encode(lin[1]), encode(lin[2])], inGamut };
}

/** Lower-case `#rrggbb` of a colour. */
export function toHex(c: Oklch): string {
  return `#${oklchToRgb(c)
    .rgb.map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

const decode = (v: number): number => {
  const x = v / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};

/** The OKLCH value of a `#rrggbb` string, or null when it is not one. */
export function hexToOklch(hex: string): Oklch | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) return null;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(decode) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m2 = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m2 - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m2 + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m2 - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

/** The colour of a CSS text: `#rrggbb` or `oklch(L C H)` with L as a number or a percentage. */
export function cssToOklch(text: string): Oklch | null {
  const hex = hexToOklch(text);
  if (hex) return hex;
  const m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/[^)]*)?\)$/i.exec(
    text.trim(),
  );
  if (!m?.[1] || !m[3] || !m[4]) return null;
  const l = Number(m[1]) / (m[2] ? 100 : 1);
  return { l, c: Number(m[3]), h: Number(m[4]) };
}

/** CSS `oklch()` text of a colour. */
export function oklchCss(c: Oklch): string {
  return `oklch(${(c.l * 100).toFixed(1)}% ${c.c.toFixed(3)} ${c.h.toFixed(1)})`;
}

/** The slider ranges of the custom colour tab. */
export const CHANNEL_MAX: Readonly<Record<keyof Oklch, number>> = { l: 1, c: 0.4, h: 360 };

/** A CSS gradient that sweeps one channel from 0 to its maximum with the others fixed. */
export function channelGradient(cur: Oklch, k: keyof Oklch): string {
  const stops: string[] = [];
  for (let i = 0; i <= 10; i++) stops.push(oklchCss({ ...cur, [k]: (i / 10) * CHANNEL_MAX[k] }));
  return `linear-gradient(90deg,${stops.join(',')})`;
}

/** The value a slider shows for one channel. */
export function channelText(cur: Oklch, k: keyof Oklch): string {
  if (k === 'l') return (cur.l * 100).toFixed(0);
  if (k === 'c') return cur.c.toFixed(3);
  return cur.h.toFixed(0);
}

/** A list of recent colours with `next` in front, duplicates by hex removed, at most `max`. */
export function pushRecent(list: readonly Oklch[], next: Oklch, max: number): Oklch[] {
  const x = toHex(next);
  return [next, ...list.filter((r) => toHex(r) !== x)].slice(0, max);
}
