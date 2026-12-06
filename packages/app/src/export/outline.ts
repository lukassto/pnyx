// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

export interface OutlineEntry {
  readonly title: string;
  /** Page number, counted from 1. */
  readonly page: number;
  /** Depth: 0 is a top level entry. Only the order and the relation of levels matter. */
  readonly level: number;
}

export interface OutlineNode {
  readonly title: string;
  readonly page: number;
  readonly children: OutlineNode[];
}

/** A flat list with levels as a tree. An entry belongs to the nearest earlier entry with a lower level. */
export function nestOutline(entries: readonly OutlineEntry[]): OutlineNode[] {
  const roots: OutlineNode[] = [];
  const stack: { level: number; node: OutlineNode }[] = [];
  for (const entry of entries) {
    const node: OutlineNode = { title: entry.title, page: entry.page, children: [] };
    while ((stack.at(-1)?.level ?? -1) >= entry.level) stack.pop();
    (stack.at(-1)?.node.children ?? roots).push(node);
    stack.push({ level: entry.level, node });
  }
  return roots;
}

/** Every node below this one, which is the `Count` of an open outline item. */
export const descendants = (node: OutlineNode): number =>
  node.children.reduce((n, child) => n + 1 + descendants(child), 0);

/**
 * Levels for the slides of a deck: a section slide starts a chapter, the slides after it are its
 * children. Slides before the first section stay at the top, and a deck without sections is flat.
 */
export function slideLevels(types: readonly string[], section = 'section'): number[] {
  let inChapter = false;
  return types.map((type) => {
    if (type === section) {
      inChapter = true;
      return 0;
    }
    return inChapter ? 1 : 0;
  });
}
