// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** One embedded subset font file. `data` is the woff2 file as base64. */
export interface FontMeta {
  readonly id: string;
  readonly family: string;
  readonly file: string;
  /** Lowest and highest weight of the variable axis. */
  readonly weights: readonly [number, number];
  readonly bytes: number;
  readonly cyrillic: boolean;
  readonly data: string;
}
