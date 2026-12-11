// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Issue, LayoutDef, Slide } from '@pnyx/core';
import type { Html } from '../html/safe';
import type { LayoutContext } from './context';

/** Where a layout comes from. Earlier sources win when two layouts share a type. */
export type LayoutSource = 'project' | 'theme' | 'builtin';

/**
 * A slide layout: markup, its scoped CSS and the fields it uses. The CSS must be scoped to
 * `.pnx-<type>`, which `scopeCheck` in the tests enforces. Built-in slide types are layouts, and a
 * project or theme can replace any of them or add new names.
 */
export interface Layout {
  readonly type: string;
  readonly fields: readonly string[];
  readonly css: string;
  render(slide: Slide, ctx: LayoutContext): Html;
  /** Set for layouts made from template files: their markup is sanitized and they report issues. */
  readonly template?: boolean;
  readonly def?: LayoutDef;
  /**
   * Markup with the issues it found. A built-in layout may also return `css`: rules for this slide
   * alone, made from numbers and closed names, which go into the deck stylesheet.
   */
  renderChecked?(slide: Slide, ctx: LayoutContext): { html: Html; issues: Issue[]; css?: string };
}

/** Looks a layout up by slide type. */
export interface LayoutRegistry {
  resolve(type: string): Layout | undefined;
  list(): readonly Layout[];
}

const LAYOUT_SOURCES: readonly LayoutSource[] = ['project', 'theme', 'builtin'];

/** Layouts by origin, before they are merged into a registry. */
export type LayoutLayers = Readonly<Partial<Record<LayoutSource, readonly Layout[]>>>;

/** Merges layers with the override order project, then theme, then built-in. */
export function createLayoutRegistry(layers: LayoutLayers): LayoutRegistry {
  const byType = new Map<string, Layout>();
  for (const source of [...LAYOUT_SOURCES].reverse())
    for (const layout of layers[source] ?? []) byType.set(layout.type, layout);
  const list = [...byType.values()].sort((a, b) => a.type.localeCompare(b.type));
  return { resolve: (type) => byType.get(type), list: () => list };
}
