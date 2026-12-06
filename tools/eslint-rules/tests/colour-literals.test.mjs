// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import { describe, expect, it } from 'vitest';
import { stylesheetColours } from '../colour-literals.mjs';

const kinds = (css) => stylesheetColours(css).map((hit) => hit.kind);

describe('stylesheetColours', () => {
  it('accepts tokens, transparent and colour mixes of tokens', () => {
    expect(kinds('a{color:var(--pnx-chrome-text);background:transparent}')).toEqual([]);
    expect(kinds('a{background:color-mix(in srgb,var(--x) 8%,transparent)}')).toEqual([]);
    expect(kinds('a{box-shadow:0 0 0 1px currentColor;border-color:inherit}')).toEqual([]);
    expect(kinds('a{--c:oklch(var(--tone) / .5)}')).toEqual([]);
  });

  it('ignores selectors, strings, urls and comments', () => {
    expect(kinds('#add .red{margin:0}')).toEqual([]);
    expect(kinds('a::before{content:"red #fff rgb(0 0 0)"}')).toEqual([]);
    expect(kinds('a{background:url(data:image/svg+xml,%3Csvg fill=%23fff%3E)}')).toEqual([]);
    expect(kinds('/* color: red; #fff */ a{margin:0}')).toEqual([]);
    expect(kinds('a{font-family:Georgia,serif}')).toEqual([]);
  });

  it('finds hex values, colour functions and named colours', () => {
    expect(kinds('a{color:#fff}')).toEqual(['hex colour']);
    expect(kinds('a{--c:#12345678}')).toEqual(['hex colour']);
    expect(kinds('a{box-shadow:0 1px rgb(0 0 0 / .5)}')).toEqual(['colour function']);
    expect(kinds('a{color:oklch(0.6 0.2 340)}')).toEqual(['colour function']);
    expect(kinds('a{background:hsl(10deg 50% 50%)}')).toEqual(['colour function']);
    expect(kinds('a{color:white}')).toEqual(['named colour']);
    expect(kinds('a{border:1px solid color-mix(in srgb,red 40%,var(--x))}')).toEqual([
      'named colour',
    ]);
  });

  it('reports the line of a hit', () => {
    expect(stylesheetColours('a{margin:0}\nb{\n  color:#abc;\n}')[0]?.line).toBe(3);
  });
});
