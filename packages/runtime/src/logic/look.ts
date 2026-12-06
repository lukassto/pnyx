// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { type Field, HEX, OFF_ON, ON_OFF, fieldValue } from './fields';
import { DEFAULT_LOCAL, type Local, localValue } from './presenter';
import { readPnyx, writePnyx } from './pnyx-file';

export { HEX };

const SIZES = ['small', 'medium', 'large'] as const;
const WIDTHS = ['thin', 'normal', 'thick'] as const;
const PALETTE = [
  'accent',
  'accent-alt',
  'good',
  'bad',
  'ink',
  'yellow',
  'blue',
  'magenta',
] as const;

/**
 * The look of what the audience sees: marks, pointer, laser, pen, highlighter and the deck's
 * progress bar and counter. One table feeds the settings, the storage defaults, the sync message,
 * the deck page, the profiles, the import and the reference page, so a new field is one more row.
 */
const LOOK_ROWS = [
  {
    id: 'markColor',
    group: 'marks',
    values: ['magenta', 'red', 'orange', 'green', 'blue', 'white'],
    fallback: 'magenta',
    custom: true,
  },
  { id: 'boxWidth', group: 'marks', values: ['thin', 'normal', 'bold'], fallback: 'normal' },
  { id: 'pinSize', group: 'marks', values: SIZES, fallback: 'medium' },
  { id: 'markNumbers', group: 'marks', values: ON_OFF, fallback: 'on' },
  {
    id: 'boxFill',
    group: 'marks',
    more: true,
    values: ['none', 'light', 'medium'],
    fallback: 'light',
  },
  { id: 'markFade', group: 'marks', more: true, values: ['off', '5', '10', '30'], fallback: 'off' },
  { id: 'markClear', group: 'marks', more: true, values: OFF_ON, fallback: 'off' },
  {
    id: 'pointerStyle',
    group: 'pointer',
    values: ['arrow', 'dot', 'ring', 'cross'],
    fallback: 'arrow',
  },
  {
    id: 'pointerTone',
    group: 'pointer',
    values: ['black', 'white', 'magenta', 'accent'],
    fallback: 'black',
  },
  { id: 'pointerSize', group: 'pointer', values: [...SIZES, 'xl'], fallback: 'large' },
  {
    id: 'pointerFade',
    group: 'pointer',
    more: true,
    values: ['1', '2', '5', 'never'],
    fallback: '2',
  },
  { id: 'pointerTrail', group: 'pointer', more: true, values: OFF_ON, fallback: 'off' },
  { id: 'laserColor', group: 'laser', values: PALETTE, fallback: 'accent', palette: true },
  { id: 'laserSize', group: 'laser', values: [...SIZES, 'xl'], fallback: 'medium' },
  {
    id: 'laserTrail',
    group: 'laser',
    more: true,
    values: ['none', 'short', 'long'],
    fallback: 'none',
  },
  { id: 'laserFade', group: 'laser', more: true, values: ['1', '2', '4', 'never'], fallback: '4' },
  { id: 'penColor1', group: 'pen', values: PALETTE, fallback: 'accent', palette: true },
  { id: 'penWidth', group: 'pen', values: WIDTHS, fallback: 'normal' },
  { id: 'hlWidth', group: 'pen', values: WIDTHS, fallback: 'normal' },
  { id: 'penColor2', group: 'pen', more: true, values: PALETTE, fallback: 'bad', palette: true },
  { id: 'penColor3', group: 'pen', more: true, values: PALETTE, fallback: 'good', palette: true },
  { id: 'penColor4', group: 'pen', more: true, values: PALETTE, fallback: 'ink', palette: true },
  {
    id: 'hlOpacity',
    group: 'pen',
    more: true,
    values: ['light', 'medium', 'strong'],
    fallback: 'medium',
  },
  { id: 'progressBar', group: 'deck', values: ON_OFF, fallback: 'on' },
  { id: 'slideCounter', group: 'deck', values: ON_OFF, fallback: 'on' },
] as const satisfies readonly Field[];

export type LookId = (typeof LOOK_ROWS)[number]['id'];
export type LookField = Field<LookId>;
export const LOOK_FIELDS: readonly LookField[] = LOOK_ROWS;

export type Look = Record<LookId, string>;

/** The pen colour ids in slot order: the stroke's colour index points into this list. */
export const PEN_COLORS = ['penColor1', 'penColor2', 'penColor3', 'penColor4'] as const;

/**
 * Numbers a value stands for, written on the page as custom properties so the stylesheet needs no
 * rule per value: stroke widths in stage units, laser dot size in pixels, pin scale, box fill in
 * percent. One place for the numbers, shared with the settings migration.
 */
export const LOOK_NUMBERS: Readonly<
  Partial<Record<LookId, { readonly prop: string; readonly of: Readonly<Record<string, number>> }>>
> = {
  penWidth: { prop: '--pnx-pen-w', of: { thin: 3, normal: 5, thick: 9 } },
  hlWidth: { prop: '--pnx-hl-w', of: { thin: 22, normal: 34, thick: 52 } },
  hlOpacity: { prop: '--pnx-hl-o', of: { light: 0.22, medium: 0.35, strong: 0.5 } },
  laserSize: { prop: '--pnx-laser-s', of: { small: 16, medium: 28, large: 44, xl: 64 } },
  pinSize: { prop: '--pnx-pin-k', of: { small: 0.8, medium: 1, large: 1.4 } },
  boxFill: { prop: '--pnx-fill', of: { none: 0, light: 12, medium: 24 } },
};

/** Trail dots by the value of `laserTrail`. */
export const TRAIL_DOTS: Readonly<Record<string, number>> = { none: 0, short: 6, long: 14 };

const field = (id: string): LookField | undefined => LOOK_FIELDS.find((f) => f.id === id);

export const DEFAULT_LOOK = Object.fromEntries(LOOK_FIELDS.map((f) => [f.id, f.fallback])) as Look;

/** The value if the field takes it (a listed value, or hex where the field allows it), else null. */
export const lookValue = (id: string, raw: unknown): string | null => fieldValue(field(id), raw);

/** Text colour that reads on a typed marker colour. */
export function onColour(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * (r ?? 0) + 0.587 * (g ?? 0) + 0.114 * (b ?? 0) > 150
    ? DEFAULTS.onColour.dark
    : DEFAULTS.onColour.light;
}

/** A look from untrusted data (a sync message): every field valid, missing ones at their default. */
export function validLook(x: unknown): Look | null {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return null;
  const out: Record<string, string> = {};
  for (const f of LOOK_FIELDS) {
    const raw = (x as Record<string, unknown>)[f.id];
    const v = raw === undefined ? f.fallback : lookValue(f.id, raw);
    if (v === null) return null;
    out[f.id] = v;
  }
  return out as Look;
}

/** The profiles at the top of the settings. Laptop is the defaults with a medium pointer, Projector adds bolder marks, pens and an extra large pointer. */
export const PROFILES: Readonly<Record<'laptop' | 'projector', Partial<Look>>> = {
  laptop: { pointerSize: 'medium' },
  projector: {
    boxWidth: 'bold',
    pinSize: 'large',
    pointerSize: 'xl',
    pointerFade: '5',
    laserSize: 'large',
    laserTrail: 'short',
    penWidth: 'thick',
    hlWidth: 'thick',
    hlOpacity: 'strong',
  },
};

export type ProfileName = 'laptop' | 'projector' | 'custom';

const same = (a: Look, b: Partial<Look>): boolean =>
  Object.entries(b).every(([k, v]) => a[k as LookId] === v);

/** Which profile a look is: the laptop profile on the defaults, the projector profile on top of them, or custom (which includes the untouched defaults). */
export const profileOf = (look: Look): ProfileName =>
  same(look, { ...DEFAULT_LOOK, ...PROFILES.laptop })
    ? 'laptop'
    : same(look, { ...DEFAULT_LOOK, ...PROFILES.projector })
      ? 'projector'
      : 'custom';

export type Imported =
  | { ok: true; look: Look; local: Partial<Local> }
  | {
      ok: false;
      issue: 'json' | 'kind' | 'newer' | 'version' | 'profile' | 'values';
      field?: string;
    };

/** The settings file text: kind `settings`, profile name and every look and presenter value. */
export const exportLook = (look: Look, local: Local = DEFAULT_LOCAL): string =>
  writePnyx('settings', { profile: profileOf(look), values: { ...look, ...local } });

/**
 * Settings text from a file or the clipboard. A bad value is refused and named, nothing is
 * applied. A file may carry any subset of the table: old files hold the first six look values
 * only, missing ones stay at their default.
 */
export function importLook(text: string): Imported {
  const opened = readPnyx(text, 'settings');
  if (!opened.ok) return opened;
  const { profile, values } = opened.payload;
  if (profile !== 'laptop' && profile !== 'projector' && profile !== 'custom')
    return { ok: false, issue: 'profile' };
  if (typeof values !== 'object' || values === null || Array.isArray(values))
    return { ok: false, issue: 'values' };
  return sortValues(Object.entries(values));
}

/** Splits file entries into look and presenter values, naming the first one that fits neither. */
function sortValues(entries: readonly (readonly [string, unknown])[]): Imported {
  const look: Record<string, string> = { ...DEFAULT_LOOK };
  const local: Partial<Local> = {};
  for (const [id, v] of entries) {
    const ok = lookValue(id, v);
    const mine = ok === null ? localValue(id, v) : null;
    if (ok !== null) look[id] = ok;
    else if (mine !== null) (local as Record<string, string>)[id] = mine;
    else return { ok: false, issue: 'values', field: id };
  }
  return { ok: true, look: look as Look, local };
}
