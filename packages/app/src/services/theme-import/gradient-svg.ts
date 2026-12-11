// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Rgba } from './css-values';
import type { Gradient } from './gradient';

const byte = (v: number): number => Math.min(255, Math.max(0, Math.round(v)));
const num = (v: number): string => Number(v.toFixed(3)).toString();

/** `#rrggbb` of a colour's channels. Written from numbers only, so no page text reaches the file. */
export function hexOf(color: Rgba): string {
  return `#${[color.r, color.g, color.b].map((c) => byte(c).toString(16).padStart(2, '0')).join('')}`;
}

/** A fully transparent stop takes the colour of its neighbour, so it fades without a grey fringe. */
function visibleColors(g: Gradient): Rgba[] {
  const solid = g.stops.find((s) => s.color.a > 0)?.color;
  return g.stops.map((s, i) => {
    if (s.color.a > 0 || solid === undefined) return s.color;
    const near = g.stops[i - 1]?.color.a ? g.stops[i - 1] : g.stops[i + 1];
    return { ...(near !== undefined && near.color.a > 0 ? near.color : solid), a: 0 };
  });
}

/**
 * An SVG of the gradient that stretches over the slide. The text is built from a fixed template
 * and numbers, so nothing of the imported page is copied into the file.
 */
export function gradientSvg(g: Gradient): string {
  const colors = visibleColors(g);
  const stops = g.stops
    .map(
      (s, i) =>
        `<stop offset="${num(s.at / 100)}" stop-color="${hexOf(colors[i] ?? s.color)}" stop-opacity="${num(s.color.a)}"/>`,
    )
    .join('');
  let shape: string;
  if (g.kind === 'linear') {
    const rad = (g.angle * Math.PI) / 180;
    const [dx, dy] = [Math.sin(rad) / 2, -Math.cos(rad) / 2];
    shape =
      `<linearGradient id="g" x1="${num(0.5 - dx)}" y1="${num(0.5 - dy)}" ` +
      `x2="${num(0.5 + dx)}" y2="${num(0.5 + dy)}">${stops}</linearGradient>`;
  } else
    shape =
      `<radialGradient id="g" cx="${num(g.cx / 100)}" cy="${num(g.cy / 100)}" r="${num(g.radius ?? 0.7)}">` +
      `${stops}</radialGradient>`;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">' +
    `<defs>${shape}</defs><rect width="100" height="100" fill="url(#g)"/></svg>\n`
  );
}
