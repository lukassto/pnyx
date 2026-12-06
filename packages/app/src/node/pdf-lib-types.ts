// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type * as Lib from '@cantoo/pdf-lib';
import { fail } from '@pnyx/core';
import { problem } from '../errors';

/** The module of `@cantoo/pdf-lib`, loaded by name on first use. */
export type PdfLib = typeof Lib;

/** The module of `@cantoo/fontkit`, which reads the embedded fonts for non-Latin handout text. */
export interface Fontkit {
  create(data: Uint8Array): FkFont;
}

interface FkPath {
  readonly commands: readonly { command: string; args: readonly number[] }[];
}
interface FkGlyph {
  readonly path: FkPath;
}
export interface FkFont {
  readonly unitsPerEm: number;
  layout(text: string): {
    glyphs: readonly FkGlyph[];
    positions: readonly { xAdvance: number; xOffset?: number; yOffset?: number }[];
  };
}

export const failed = (error: unknown) =>
  fail([
    problem('E_CLI_EXPORT_FAILED', {
      detail: error instanceof Error ? error.message : String(error),
    }),
  ]);
