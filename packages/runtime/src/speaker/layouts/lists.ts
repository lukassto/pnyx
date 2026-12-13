// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Entry, Scope } from './logic';

/** Names of the groups of layouts in the switcher and the window. */
type SectionId = 'pinned' | 'recent' | 'project' | 'user' | 'preset' | 'results' | 'other';

/** One group of layouts under a heading. */
export interface Section {
  readonly id: SectionId;
  readonly entries: readonly Entry[];
}

/** Name and description of a layout, for search and sorting. */
export type Label = (e: Entry) => { readonly name: string; readonly desc: string };

/** Whether a layout matches typed text: its name, its description or a tag. */
function matches(e: Entry, q: string, label: Label): boolean {
  const f = q.trim().toLowerCase();
  if (!f) return true;
  const { name, desc } = label(e);
  return (
    name.toLowerCase().includes(f) ||
    desc.toLowerCase().includes(f) ||
    e.tags.some((t) => t.includes(f))
  );
}

/** Groups in order; a layout shows in the first group that has it. Empty groups are left out. */
function grouped(groups: readonly [SectionId, readonly (Entry | undefined)[]][]): Section[] {
  const seen = new Set<string>();
  const out: Section[] = [];
  for (const [id, list] of groups) {
    const es = list.filter((e): e is Entry => e !== undefined && !seen.has(e.key));
    es.forEach((e) => seen.add(e.key));
    if (es.length) out.push({ id, entries: es });
  }
  return out;
}

/** What the switcher lists. */
export interface SwitcherInput {
  readonly entries: readonly Entry[];
  readonly pins: readonly string[];
  readonly recent: readonly string[];
  readonly query: string;
  /** How many recent layouts show. */
  readonly recentShown: number;
}

/**
 * The switcher: pinned, recent, this project, mine and built in; typed text gives one list of
 * results instead. Layouts of other projects are left out.
 */
export function switcherSections(i: SwitcherInput, label: Label): Section[] {
  const own = i.entries.filter((e) => e.scope !== 'other');
  const find = (k: string): Entry | undefined => own.find((e) => e.key === k);
  if (i.query.trim()) return grouped([['results', own.filter((e) => matches(e, i.query, label))]]);
  return grouped([
    ['pinned', i.pins.map(find)],
    ['recent', i.recent.map(find).filter(Boolean).slice(0, i.recentShown)],
    ['project', own.filter((e) => e.scope === 'project')],
    ['user', own.filter((e) => e.scope === 'user')],
    ['preset', own.filter((e) => e.kind === 'preset')],
  ]);
}

/** Which layouts the window shows. */
export type WindowFilter = 'all' | Exclude<Scope, 'other'>;

/** What the window lists. */
export interface WindowInput {
  readonly entries: readonly Entry[];
  readonly pins: readonly string[];
  readonly filter: WindowFilter;
  readonly query: string;
  readonly sort: 'recent' | 'name';
}

const usedOf = (e: Entry): number => e.meta?.used ?? 0;

/**
 * The window: pinned in their order, then this project, mine and built in sorted, then the
 * layouts of other projects, greyed out, when the filter shows all.
 */
export function windowSections(i: WindowInput, label: Label): Section[] {
  const ok = (e: Entry): boolean =>
    (i.filter === 'all' || e.scope === i.filter) && matches(e, i.query, label);
  const sorted = (es: readonly Entry[]): Entry[] =>
    i.sort === 'name'
      ? [...es].sort((a, b) => label(a).name.localeCompare(label(b).name))
      : [...es].sort((a, b) => usedOf(b) - usedOf(a));
  const find = (k: string): Entry | undefined =>
    i.entries.find((e) => e.key === k && e.scope !== 'other');
  const pick = (s: Scope): Entry[] => sorted(i.entries.filter((e) => e.scope === s && ok(e)));
  const main = grouped([
    ['pinned', i.pins.map(find).filter((e) => e !== undefined && ok(e))],
    ['project', pick('project')],
    ['user', pick('user')],
    ['preset', pick('preset')],
  ]);
  const other = i.entries.filter((e) => e.scope === 'other');
  const showOther = i.filter === 'all' && other.length > 0 && other.some((e) => ok(e));
  return showOther ? [...main, { id: 'other', entries: other.filter(ok) }] : main;
}
