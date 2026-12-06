// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type Field, ON_OFF, fieldValue } from './fields';

/**
 * The settings that stay on the presenter's machine and are not mirrored: drawing input, the
 * layout of the speaker page and how the deck page reacts to the mouse, the keys and touch. Same
 * shape as the look table, so a new one is a row here plus its strings.
 */
const LOCAL_ROWS = [
  { id: 'smoothing', group: 'pen', values: ['off', 'normal', 'strong'], fallback: 'normal' },
  { id: 'keepDrawings', group: 'pen', more: true, values: ON_OFF, fallback: 'on' },
  { id: 'nextPreview', group: 'presenter', values: ON_OFF, fallback: 'on' },
  {
    id: 'density',
    group: 'presenter',
    values: ['comfortable', 'compact'],
    fallback: 'comfortable',
  },
  {
    id: 'startView',
    group: 'presenter',
    more: true,
    values: ['auto', 'deck', 'presenter', 'split'],
    fallback: 'auto',
  },
  {
    id: 'cursorHide',
    group: 'presenter',
    more: true,
    values: ['1', '2', '5', 'never'],
    fallback: '2',
  },
  {
    id: 'chromeHide',
    group: 'presenter',
    more: true,
    values: ['corner', '2', '3', '5', 'never'],
    fallback: 'corner',
  },
  { id: 'keyAccel', group: 'presenter', more: true, values: ON_OFF, fallback: 'on' },
  { id: 'touchNav', group: 'presenter', more: true, values: ON_OFF, fallback: 'on' },
  { id: 'blackout', group: 'presenter', more: true, values: ['black', 'white'], fallback: 'black' },
  { id: 'rememberSlide', group: 'presenter', more: true, values: ON_OFF, fallback: 'on' },
  { id: 'clickAdvance', group: 'deck', values: ['off', 'deck', 'both'], fallback: 'off' },
] as const satisfies readonly Field[];

export type LocalId = (typeof LOCAL_ROWS)[number]['id'];
export const LOCAL_FIELDS: readonly Field<LocalId>[] = LOCAL_ROWS;

export type Local = Record<LocalId, string>;

export const DEFAULT_LOCAL = Object.fromEntries(
  LOCAL_FIELDS.map((f) => [f.id, f.fallback]),
) as Local;

export const localValue = (id: string, raw: unknown): string | null =>
  fieldValue(
    LOCAL_FIELDS.find((f) => f.id === id),
    raw,
  );

/** The seconds a delay setting stands for, or null for `never`. */
export const delaySec = (v: string): number | null =>
  v === 'never' || v === 'corner' ? null : Number(v);

/** The key `B` and `W` show: the blank screen colour setting swaps them. */
export const blankMode = (key: 'black' | 'white', pref: string): 'black' | 'white' =>
  pref === 'white' ? (key === 'black' ? 'white' : 'black') : key;
