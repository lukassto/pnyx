// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** The sections of the settings panel that list table rows. */
export type FieldGroup = 'marks' | 'pointer' | 'laser' | 'pen' | 'layout' | 'presenter' | 'deck';

/**
 * One enumerated setting. The look table (what the audience sees) and the presenter table (what
 * stays on this machine) share this shape, so one row builder, one validator and one reference
 * generator serve both.
 */
export interface Field<I extends string = string> {
  readonly id: I;
  readonly group: FieldGroup;
  /** Rarely changed: shown under the closed More section of its group. */
  readonly more?: boolean;
  readonly values: readonly string[];
  readonly fallback: string;
  /** A value the presenter may also type, checked by `HEX`. */
  readonly custom?: boolean;
  /** The values are palette names and show as colour dots. */
  readonly palette?: boolean;
  /** The values are whole numbers in steps and show as a slider. */
  readonly slider?: boolean;
}

/** A typed colour: six hex digits, nothing else, so it can never carry markup or a function. */
export const HEX = /^#[0-9a-f]{6}$/i;

/** The value if the field takes it (a listed value, or hex where the field allows it), else null. */
export function fieldValue(f: Field | undefined, raw: unknown): string | null {
  if (!f || typeof raw !== 'string') return null;
  return f.values.includes(raw) || (f.custom === true && HEX.test(raw)) ? raw : null;
}

/** The storage key of a field id: `markColor` is `mark-color`. */
export const keyOfField = (id: string): string =>
  id.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export const ON_OFF = ['on', 'off'] as const;
export const OFF_ON = ['off', 'on'] as const;

/** The whole numbers from `lo` to `hi` in steps of `step`, as the strings a table row lists. */
export const stepped = (lo: number, hi: number, step: number): readonly string[] =>
  Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => String(lo + i * step));
