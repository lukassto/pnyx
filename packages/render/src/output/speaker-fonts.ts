// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_SPEAKER_FONTS } from '../config/generated';
import { byFamily } from '../theme/fonts';
import { fontFaceRule } from '../theme/compile';
import type { ResolvedFont } from '../types';

/**
 * The built-in fonts of the speaker page interface that the deck CSS does not already embed. The
 * interface keeps its own look whatever the deck theme uses, and a theme that embeds the same
 * family (Inter, say) supplies the face itself, so no family is embedded twice.
 */
export function speakerFonts(deckFonts: readonly ResolvedFont[]): ResolvedFont[] {
  const have = new Set(deckFonts.map((font) => font.family));
  return ENV_SPEAKER_FONTS.filter((family) => !have.has(family)).flatMap((family) => {
    const font = byFamily(family);
    return font === undefined ? [] : [font];
  });
}

/**
 * The `@font-face` rules for these fonts in the inline style of the speaker page. A single file
 * carries the data, a folder links the files below `base`, relative to the page.
 */
export function speakerFontCss(
  fonts: readonly ResolvedFont[],
  where: { singleFile: boolean; base: string },
): string {
  return fonts
    .map((font) =>
      fontFaceRule(
        font,
        where.singleFile ? `data:font/woff2;base64,${font.data}` : `${where.base}${font.file}`,
      ),
    )
    .map((rule) => `${rule}\n`)
    .join('');
}
