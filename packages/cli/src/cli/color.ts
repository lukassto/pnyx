// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

export interface ColorInput {
  readonly env: (name: string) => string | undefined;
  /** Whether the stream the colour goes to is a terminal. */
  readonly tty: boolean;
  /** `--color` is true, `--no-color` is false, absent is undefined. */
  readonly flag?: boolean | undefined;
}

const set = (v: string | undefined): boolean => v !== undefined && v !== '';
const forced = (v: string | undefined): boolean => set(v) && v !== '0';

/**
 * Whether to colour. Order: the flags, then NO_COLOR (only a non-empty value counts, see
 * no-color.org), then FORCE_COLOR and CLICOLOR_FORCE, then TERM=dumb, then whether it is a terminal.
 */
export function useColor(i: ColorInput): boolean {
  if (i.flag !== undefined) return i.flag;
  if (set(i.env('NO_COLOR'))) return false;
  if (forced(i.env('FORCE_COLOR')) || forced(i.env('CLICOLOR_FORCE'))) return true;
  if (i.env('TERM') === 'dumb') return false;
  return i.tty;
}
