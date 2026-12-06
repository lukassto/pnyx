// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { isLocalRef, parseBackground } from '@pnyx/core';
import type { Deck, Look } from '@pnyx/core';
import { toBase64 } from '../theme/fonts';
import type { AssetMap } from '../types';
import type { TemplateLayoutSource } from './types';

const IMAGE = /\.(?:png|jpe?g|webp|gif|svg)$/i;
const VIDEO = /\.(?:mp4|webm)$/i;
const MAX_VIDEO_BYTES = 16 * 1024 * 1024;

/** Images that extension features use: backgrounds, custom slide data, HTML slides, templates. */
export function extensionImages(
  deck: Deck,
  looks: readonly Look[],
  layouts: readonly TemplateLayoutSource[],
): string[] {
  const found = new Set<string>();
  const add = (path: string): void => {
    if (isLocalRef(path) && IMAGE.test(path)) found.add(path);
  };
  for (const src of backgroundImages(looks)) add(src);
  for (const slide of deck.slides) {
    if (slide.type === 'custom') stringsIn(slide.data).forEach(add);
    if (slide.type === 'html') matches(slide.html, HTML_SRC).forEach(add);
  }
  for (const layout of layouts) matches(layout.html, TEMPLATE_ASSET).forEach(add);
  return [...found];
}

const HTML_SRC = /\bsrc\s*=\s*["']?([^"'\s>]+)/gi;
const TEMPLATE_ASSET = /\{\{\s*asset\s+"([^"]+)"/g;

const matches = (source: string, pattern: RegExp): string[] =>
  [...source.matchAll(pattern)].map((m) => m[1] ?? '');

/** Every string inside a nested value. */
function stringsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(stringsIn);
  if (typeof value === 'object' && value !== null) return Object.values(value).flatMap(stringsIn);
  return [];
}

/** Sources of image backgrounds. */
function backgroundImages(looks: readonly Look[]): string[] {
  return looks.flatMap((look) => {
    const bg = look.background === undefined ? undefined : parseBackground(look.background);
    return bg?.kind === 'image' ? [bg.src] : [];
  });
}

/** URL of a background video: a data URI in single-file output, the path otherwise. */
export function resolveVideo(
  src: string,
  assets: AssetMap,
  inlineData: boolean,
): { url: string } | { reason: string } {
  const bytes = assets[src];
  if (bytes === undefined || !isLocalRef(src) || !VIDEO.test(src))
    return { reason: 'missing or not mp4 or webm' };
  if (bytes.length > MAX_VIDEO_BYTES) return { reason: 'larger than 16 MB' };
  const mime = src.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4';
  return { url: inlineData ? `data:${mime};base64,${toBase64(bytes)}` : encodeURI(src) };
}

/** Video paths that backgrounds ask for. */
export function backgroundVideos(looks: readonly Look[]): string[] {
  const found = new Set<string>();
  for (const look of looks) {
    const bg = look.background === undefined ? undefined : parseBackground(look.background);
    if (bg?.kind === 'video') found.add(bg.src);
  }
  return [...found];
}
