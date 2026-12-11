// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { mirror, movePanel, visible } from './dock';
import { type Mode, isMode } from './layout';
import {
  type LayoutTree,
  type PanelId,
  PRESET_TREES,
  panelsOf,
  parseTree,
  treeOf,
  treeValues,
} from './layout-tree';
import type { SettingId } from './settings';

type Get = (id: SettingId) => string;

/** A stored tree, or null when the text is empty, not JSON or not a valid tree. */
export function readTree(raw: string): LayoutTree | null {
  if (raw === '') return null;
  try {
    return parseTree(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** The panels switched off in the settings. The tools draw on the current slide, so they go with it. */
export function offPanels(get: Get): PanelId[] {
  const off: PanelId[] = [];
  if (get('showCurrent') === 'off') off.push('current', 'tools');
  if (get('nextPreview') === 'off') off.push('next');
  if (get('showNotes') === 'off') off.push('notes');
  if (get('showSlides') === 'off') off.push('slides');
  if (get('showTimer') === 'off') off.push('timer');
  return off;
}

/** Whether the page is drawn from a tree of its own (a docked arrangement or a mode), not the two columns. */
export const isDocked = (get: Get): boolean =>
  readTree(get('dock')) !== null || isMode(get('layout'));

/**
 * The arrangement before panels are switched off: a docked tree first, then the tree of a mode
 * (mirrored when the preview side is right), then the tree of the five values.
 */
export function baseTree(get: Get): LayoutTree {
  const layout = get('layout');
  const mode = isMode(layout) ? PRESET_TREES[layout] : null;
  return (
    readTree(get('dock')) ??
    (mode === null ? treeOf(treeValues(get)) : get('previewSide') === 'right' ? mirror(mode) : mode)
  );
}

/**
 * The panels that are on but missing from a stored tree (kept from a time they were off, or lost
 * by an older page) come back: the tools under the current slide, the others below the notes, or
 * at the right edge when there are no notes.
 */
export function withMissing(tree: LayoutTree, get: Get): LayoutTree {
  const off = offPanels(get);
  let out = tree;
  for (const p of ['current', 'next', 'notes', 'slides', 'tools'] as const) {
    const placed = panelsOf(out.root);
    if (off.includes(p) || placed.includes(p)) continue;
    const moved =
      p === 'tools' && placed.includes('current')
        ? movePanel(out, p, 'current', 'center')
        : placed.includes('notes')
          ? movePanel(out, p, 'notes', 'bottom')
          : movePanel(out, p, null, 'right');
    out = moved ?? movePanel(out, p, null, 'right') ?? out;
  }
  return out;
}

/** The arrangement the page shows: the base tree without the panels that are off. */
export const effectiveTree = (get: Get): LayoutTree =>
  visible(withMissing(baseTree(get), get), offPanels(get)) ?? treeOf(treeValues(get));

/** What a mode remembers: its tree with the splitter positions, and the notes text size. */
export interface ModeMemory {
  readonly tree: LayoutTree;
  readonly font: number;
}

/** The setting that holds the memory of a mode. */
export const MEMORY_ID: Readonly<Record<Mode, SettingId>> = {
  'notes-first': 'modeNotesFirst',
  mark: 'modeMark',
};

/** A stored mode memory, or null when there is none or it does not hold a valid tree and size. */
export function readMemory(raw: string): ModeMemory | null {
  if (raw === '') return null;
  try {
    const v = JSON.parse(raw) as { tree?: unknown; font?: unknown };
    const tree = parseTree(v.tree);
    return tree !== null && typeof v.font === 'number' && Number.isFinite(v.font)
      ? { tree, font: v.font }
      : null;
  } catch {
    return null;
  }
}

/** The other mode, for the one key that flips between them. Any other arrangement goes to Notes first. */
export const otherMode = (layout: string): Mode =>
  layout === 'notes-first' ? 'mark' : 'notes-first';
