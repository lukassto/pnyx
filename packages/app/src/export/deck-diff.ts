// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Deck } from '@pnyx/core';

/** A value that differs. `null` means the field does not exist on that side. */
export interface FieldChange {
  readonly path: string;
  readonly before: string | null;
  readonly after: string | null;
}

interface SlideRef {
  readonly id: string;
  readonly title: string;
  /** Position in the deck, counted from 1. */
  readonly position: number;
}

interface SlideMove extends SlideRef {
  readonly from: number;
  readonly to: number;
}

interface SlideChange extends SlideRef {
  readonly fields: readonly FieldChange[];
  readonly notesChanged: boolean;
}

export interface DeckDiff {
  readonly meta: readonly FieldChange[];
  readonly added: readonly SlideRef[];
  readonly removed: readonly SlideRef[];
  readonly moved: readonly SlideMove[];
  readonly changed: readonly SlideChange[];
}

type Json = Record<string, unknown>;

/** Every leaf of a value as a dotted path with its JSON text. Arrays use `[n]`. */
function leaves(value: unknown, path: string, out: Map<string, string>): Map<string, string> {
  if (Array.isArray(value)) {
    if (value.length === 0) out.set(path, '[]');
    value.forEach((item, i) => leaves(item, `${path}[${i}]`, out));
  } else if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Json).filter(([, v]) => v !== undefined);
    if (entries.length === 0) out.set(path, '{}');
    for (const [key, item] of entries) leaves(item, path === '' ? key : `${path}.${key}`, out);
  } else out.set(path, typeof value === 'string' ? value : JSON.stringify(value));
  return out;
}

export function fieldChanges(
  before: unknown,
  after: unknown,
  skip: readonly string[] = [],
): FieldChange[] {
  const a = leaves(before, '', new Map());
  const b = leaves(after, '', new Map());
  const paths = [...new Set([...a.keys(), ...b.keys()])].filter((p) => !skip.includes(p));
  return paths.flatMap((path) => {
    const x = a.get(path) ?? null;
    const y = b.get(path) ?? null;
    return x === y ? [] : [{ path, before: x, after: y }];
  });
}

/** Longest common subsequence of two id lists, so only slides outside it count as moved. */
function stable(a: readonly string[], b: readonly string[]): Set<string> {
  const t: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  const at = (i: number, j: number): number => t[i]?.[j] ?? 0;
  for (let i = a.length - 1; i >= 0; i -= 1)
    for (let j = b.length - 1; j >= 0; j -= 1) {
      const row = t[i];
      if (row !== undefined)
        row[j] = a[i] === b[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
    }
  const keep = new Set<string>();
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      keep.add(a[i] ?? '');
      i += 1;
      j += 1;
    } else if (at(i + 1, j) >= at(i, j + 1)) i += 1;
    else j += 1;
  }
  return keep;
}

/** Slide level comparison by slide id: added, removed, moved and changed slides, plus the meta. */
export function diffDecks(a: Deck, b: Deck, label: (slide: { type: string }) => string): DeckDiff {
  const index = (deck: Deck) =>
    new Map<string, { slide: Deck['slides'][number]; position: number }>(
      deck.slides.map((s, i) => [s.id as string, { slide: s, position: i + 1 }]),
    );
  const before = index(a);
  const after = index(b);
  const ref = (id: string, side: ReturnType<typeof index>): SlideRef => {
    const hit = side.get(id);
    return { id, title: hit === undefined ? '' : label(hit.slide), position: hit?.position ?? 0 };
  };
  const common = a.slides.map((s) => s.id).filter((id) => after.has(id));
  const kept = stable(
    common,
    b.slides.map((s) => s.id).filter((id) => before.has(id)),
  );
  const changed: SlideChange[] = [];
  for (const id of common) {
    const x = before.get(id)?.slide;
    const y = after.get(id)?.slide;
    if (x === undefined || y === undefined) continue;
    const fields = fieldChanges(x, y, ['id']);
    if (fields.length > 0)
      changed.push({
        ...ref(id, after),
        fields,
        notesChanged: fields.some((f) => f.path === 'notes'),
      });
  }
  return {
    meta: fieldChanges(a.meta, b.meta),
    added: b.slides.filter((s) => !before.has(s.id)).map((s) => ref(s.id, after)),
    removed: a.slides.filter((s) => !after.has(s.id)).map((s) => ref(s.id, before)),
    moved: common
      .filter((id) => !kept.has(id))
      .map((id) => ({
        ...ref(id, after),
        from: before.get(id)?.position ?? 0,
        to: after.get(id)?.position ?? 0,
      })),
    changed,
  };
}

/** True when two decks have no difference at all. */
export const isEmptyDiff = (d: DeckDiff): boolean =>
  d.meta.length + d.added.length + d.removed.length + d.moved.length + d.changed.length === 0;
