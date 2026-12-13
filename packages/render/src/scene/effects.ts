// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { inlineToPlain, parseInline } from '@pnyx/core';
import { html, join, text } from '../html/safe';
import type { Html } from '../html/safe';

/** Frames of scramble and count: the last one is the real text. */
export const FRAMES = 8;
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=?';
const DIGITS = '0123456789';

/** A small deterministic generator, so the same text always scrambles the same way. */
function seeded(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** The visible text of a label, without inline markup. */
export const plainOf = (label: string): string => inlineToPlain(parseInline(label).nodes);

/** Frames that settle from left to right: each frame keeps more of the real text. */
function scrambleFrames(value: string): string[] {
  const rand = seeded(value);
  return Array.from({ length: FRAMES - 1 }, (_v, f) => {
    const keep = Math.floor((value.length * f) / (FRAMES - 1));
    return Array.from(value, (ch, i) => {
      if (i < keep || /\s/.test(ch)) return ch;
      const set = /\d/.test(ch) ? DIGITS : GLYPHS;
      return set.charAt(Math.floor(rand() * set.length));
    }).join('');
  });
}

const NUMBER = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s;

/** Frames that count from zero to the number in the text, easing out. Text without one stays. */
function countFrames(value: string): string[] {
  const m = NUMBER.exec(value);
  if (m === null) return Array.from({ length: FRAMES - 1 }, () => value);
  const [, before = '', digits = '0', after = ''] = m;
  const grouped = digits.includes(',');
  const decimals = digits.includes('.') ? (digits.split('.')[1]?.length ?? 0) : 0;
  const target = Number(digits.replace(/,/g, ''));
  return Array.from({ length: FRAMES - 1 }, (_v, f) => {
    const t = f / (FRAMES - 1);
    const eased = 1 - (1 - t) ** 3;
    const n = (target * eased).toFixed(decimals);
    const shown = grouped
      ? Number(n).toLocaleString('en-US', { minimumFractionDigits: decimals })
      : n;
    return `${before}${shown}${after}`;
  });
}

/**
 * The markup of a label with a text effect. `type` reveals the characters one by one behind a
 * caret, `scramble` and `count` stack frames that a fixed set of keyframes shows in turn. The
 * real text is the last frame, so print, static pages and reduced motion show it as it is.
 */
export function effectLabel(
  kind: 'type' | 'scramble' | 'count',
  label: string,
  ms: number | undefined,
): Html {
  const value = plainOf(label);
  const given = typeof ms === 'number' && Number.isFinite(ms) ? ms : undefined;
  if (kind === 'type') {
    const n = Math.max(1, Array.from(value).length);
    const dur = given ?? Math.min(4000, Math.max(400, n * 55));
    return html`<span class="pnx-sc-label pnx-sc-type" style="--n:${n};--d:${dur}ms">${text(value)}</span>`;
  }
  const frames = kind === 'scramble' ? scrambleFrames(value) : countFrames(value);
  const dur = given ?? (kind === 'scramble' ? 900 : 1200);
  return html`<span class="pnx-sc-label pnx-sc-fx" style="--d:${dur}ms">${join(
    frames.map((f) => html`<span aria-hidden="true">${text(f)}</span>`),
  )}<span>${text(value)}</span></span>`;
}
