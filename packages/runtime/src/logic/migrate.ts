// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULT_LOOK, LOOK_FIELDS, LOOK_NUMBERS, type LookId, PEN_COLORS } from './look';
import { DEFAULT_LOCAL, type LocalId } from './presenter';

/** One storage change of the migration: a key and its new text, or null to remove it. */
export type Write = readonly [key: string, value: string | null];

const nearest = (of: Readonly<Record<string, number>>, n: unknown): string | null => {
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  const sorted = Object.entries(of).sort((a, b) => Math.abs(a[1] - n) - Math.abs(b[1] - n));
  return sorted[0]?.[0] ?? null;
};

const parse = (raw: string | null): Record<string, unknown> | null => {
  try {
    const v = raw === null ? null : (JSON.parse(raw) as unknown);
    return typeof v === 'object' && v !== null && !Array.isArray(v)
      ? (v as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

const validChoice = (id: LookId, v: unknown): string | null =>
  typeof v === 'string' && LOOK_FIELDS.find((f) => f.id === id)?.values.includes(v) ? v : null;

type Put = (id: LookId | LocalId, value: string | null) => void;

function migrateLaser(laser: Record<string, unknown>, put: Put): void {
  put('laserColor', validChoice('laserColor', laser.color));
  put('laserSize', nearest(LOOK_NUMBERS.laserSize?.of ?? {}, laser.size));
}

function migratePen(pen: Record<string, unknown>, put: Put): void {
  const colors = Array.isArray(pen.colors) ? (pen.colors as unknown[]) : [];
  PEN_COLORS.forEach((id, i) => put(id, validChoice(id, colors[i])));
  put('penWidth', nearest(LOOK_NUMBERS.penWidth?.of ?? {}, pen.size));
}

function migrateCursor(cursor: string | null, put: Put): void {
  if (cursor === 'always') put('cursorHide', 'never');
  else if (cursor === 'never') put('cursorHide', '1');
}

/**
 * Moves the keys of the earlier storage layout (laser, pen and highlighter as JSON objects, the
 * deck cursor as one three-way choice) into the current look and presenter fields. A key that is
 * already set wins, a value equal to the default is not written, and the earlier key is removed
 * so a reset is not undone by the next start. Nothing else is touched.
 */
export function oldKeyWrites(
  read: (key: string) => string | null,
  prefix: string,
  keyOf: (id: LookId | LocalId) => string,
): Write[] {
  const old = (name: string): string => `${prefix}:${name}`;
  const out: Write[] = [];
  const put: Put = (id, value) => {
    const fallback = (DEFAULT_LOOK as Record<string, string>)[id] ?? DEFAULT_LOCAL[id as LocalId];
    if (value !== null && value !== fallback && read(keyOf(id)) === null)
      out.push([keyOf(id), value]);
  };
  const laser = parse(read(old('laser')));
  if (laser) migrateLaser(laser, put);
  const pen = parse(read(old('pen')));
  if (pen) migratePen(pen, put);
  const hl = parse(read(old('hl')));
  if (hl) put('hlWidth', nearest(LOOK_NUMBERS.hlWidth?.of ?? {}, hl.size));
  migrateCursor(read(old('cursor')), put);
  for (const name of ['laser', 'pen', 'hl', 'cursor'])
    if (read(old(name)) !== null) out.push([old(name), null]);
  return out;
}
