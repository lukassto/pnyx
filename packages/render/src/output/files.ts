// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { RENDER_DEFAULTS } from '../config/defaults';
import type { OutputFile, ResolvedFont } from '../types';

const F = RENDER_DEFAULTS.files;

const decodeBase64 = (data: string): Uint8Array => {
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

/** The built pages and assets, before they are listed as files. */
export interface FilesInput {
  readonly deckHtml: string;
  readonly notesHtml: string;
  readonly css: string;
  readonly deckJs: string;
  readonly notesJs: string;
  readonly fonts: readonly ResolvedFont[];
  readonly singleFile: boolean;
}

/** The files to write. Single-file output is just the two pages. */
export function collectFiles(input: FilesInput): OutputFile[] {
  const pages: OutputFile[] = [
    { path: F.deck, content: input.deckHtml, contentType: 'text/html; charset=utf-8' },
    { path: F.notes, content: input.notesHtml, contentType: 'text/html; charset=utf-8' },
  ];
  if (input.singleFile) return pages;
  return [
    ...pages,
    { path: F.css, content: input.css, contentType: 'text/css; charset=utf-8' },
    { path: F.deckJs, content: input.deckJs, contentType: 'text/javascript; charset=utf-8' },
    { path: F.notesJs, content: input.notesJs, contentType: 'text/javascript; charset=utf-8' },
    ...input.fonts.map((font) => ({
      path: `${F.assetDir}${font.file}`,
      content: decodeBase64(font.data),
      contentType: 'font/woff2',
    })),
  ];
}
