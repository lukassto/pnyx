// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { warningIssue } from '@pnyx/core';
import type { Deck, Issue } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../config/defaults';
import { qrBytes } from '../qr/index';
import type { ResolvedTheme } from '../types';

const CYRILLIC = /[Ѐ-ӿ]/;

function strings(value: unknown, out: string[]): void {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) for (const item of value) strings(item, out);
  else if (typeof value === 'object' && value !== null)
    for (const [key, item] of Object.entries(value)) if (key !== 'id') strings(item, out);
}

/** Warns when Cyrillic text meets an embedded font without Cyrillic glyphs. */
export function cyrillicIssues(deck: Deck, theme: ResolvedTheme): Issue[] {
  const all: string[] = [];
  strings(deck, all);
  if (!all.some((value) => CYRILLIC.test(value))) return [];
  const issues: Issue[] = [];
  for (const [role, spec] of Object.entries(theme.theme.fonts)) {
    const font = theme.fonts.find((file) => file.family === spec.family);
    if (font === undefined || font.cyrillic) continue;
    issues.push(
      warningIssue(
        'E_RENDER_CYRILLIC_FONT',
        { family: spec.family, fallback: spec.cyrillicFallback },
        { path: `theme.fonts.${role}` },
      ),
    );
  }
  return issues;
}

/** Warns for every QR address that is longer than the largest supported code. */
export function qrIssues(deck: Deck): Issue[] {
  const issues: Issue[] = [];
  deck.slides.forEach((slide, index) => {
    const url =
      slide.type === 'qr'
        ? slide.url
        : slide.type === 'closing' && slide.qr === true
          ? slide.url
          : undefined;
    if (url === undefined) return;
    const length = qrBytes(url);
    if (length > RENDER_DEFAULTS.qr.maxBytes)
      issues.push(
        warningIssue(
          'E_RENDER_QR_TOO_LONG',
          { length, max: RENDER_DEFAULTS.qr.maxBytes },
          { slide: index + 1, path: 'url' },
        ),
      );
  });
  return issues;
}
