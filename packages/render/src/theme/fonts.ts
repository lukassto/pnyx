// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';

type FontFile = NonNullable<Theme['fontFiles']>[number];
import { FONT_MANIFEST } from '../fonts/manifest';
import type { AssetMap, ResolvedFont } from '../types';

const fromManifest = (id: string): ResolvedFont | undefined => {
  const meta = FONT_MANIFEST.find((font) => font.id === id);
  return meta === undefined ? undefined : { ...meta };
};

/** The built-in font of a family, or undefined. */
export const byFamily = (family: string): ResolvedFont | undefined => {
  const meta = FONT_MANIFEST.find((font) => font.family === family);
  return meta === undefined ? undefined : { ...meta };
};

/** Base64 of bytes without Buffer, so this module also runs in a browser or an edge worker. */
export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

const baseName = (src: string): string => (src.split('/').pop() ?? src).replace(/\.woff2?$/, '');

/** The fonts to embed and the font files nobody provided. */
export interface FontResolution {
  fonts: ResolvedFont[];
  /** Font files named by the theme that neither the built-in set nor the assets provide. */
  missing: string[];
}

/** A font file that comes with the deck assets, embedded as base64. */
function embeddedFont(file: FontFile, bytes: Uint8Array): ResolvedFont {
  const weight = file.weight ?? 400;
  return {
    id: baseName(file.src),
    family: file.family,
    file: file.src.split('/').pop() ?? file.src,
    weights: [weight, weight],
    cyrillic: file.subsets?.includes('cyrillic') ?? false,
    data: toBase64(bytes),
  };
}

/**
 * Picks the font files a theme needs. Files named in `fontFiles` come from the built-in set or from
 * the assets. A role whose font has no Cyrillic glyphs also gets its Cyrillic fallback embedded.
 */
export function resolveFonts(theme: Theme, assets: AssetMap): FontResolution {
  const fonts = new Map<string, ResolvedFont>();
  const missing: string[] = [];
  for (const file of theme.fontFiles ?? []) {
    const builtin = fromManifest(baseName(file.src));
    const bytes = assets[file.src];
    if (bytes !== undefined) fonts.set(file.src, embeddedFont(file, bytes));
    else if (builtin !== undefined) fonts.set(builtin.id, builtin);
    else missing.push(file.src);
  }
  for (const role of Object.values(theme.fonts)) {
    const primary = [...fonts.values()].find((font) => font.family === role.family);
    if (primary?.cyrillic === true) continue;
    const fallback = byFamily(role.cyrillicFallback);
    if (fallback !== undefined && !fonts.has(fallback.id)) fonts.set(fallback.id, fallback);
  }
  return { fonts: [...fonts.values()], missing };
}
