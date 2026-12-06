// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { inlineToPlain, parseInline } from '@pnyx/core';

/** Display text without inline markup. */
export const plainText = (text: string): string => inlineToPlain(parseInline(text).nodes);

/** The first of title, text, label and value of a slide, as plain text. The slide type when there is none. */
export function slideLabel(slide: { type: string }): string {
  const raw = slide as unknown as Record<string, unknown>;
  const value = raw.title ?? raw.text ?? raw.label ?? raw.value;
  return typeof value === 'string' ? plainText(value) : slide.type;
}
