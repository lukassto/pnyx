// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** A name or a quoted literal, as used by `icon`, `asset` and partial arguments. */
export type Arg = { readonly lit: string } | { readonly path: string };

/** A node of a parsed layout template. */
export type Node =
  | { readonly t: 'text'; readonly v: string }
  | { readonly t: 'var'; readonly path: string }
  | { readonly t: 'md'; readonly path: string }
  | { readonly t: 'icon' | 'asset'; readonly arg: Arg }
  | { readonly t: 'each'; readonly path: string; readonly body: Node[]; readonly alt: Node[] }
  | {
      readonly t: 'if';
      readonly path: string;
      readonly negate: boolean;
      readonly body: Node[];
      readonly alt: Node[];
    }
  | { readonly t: 'partial'; readonly name: string; readonly args: Readonly<Record<string, Arg>> };

/** A problem found while parsing or rendering a template. */
export interface TemplateProblem {
  readonly code:
    'E_TEMPLATE_SYNTAX' | 'E_TEMPLATE_LIMIT' | 'E_TEMPLATE_PARTIAL' | 'E_TEMPLATE_RESOURCE';
  readonly params: Readonly<Record<string, string | number>>;
}

/** What a template may ask the renderer for. The host decides what each name means. */
export interface TemplateHost {
  /** Inline markdown subset of a text value as safe HTML. */
  md(value: string): string;
  /** Inline SVG of an icon, or undefined when it does not exist. */
  icon(name: string): string | undefined;
  /** URL of a file in the deck folder, or undefined when it does not exist or is not allowed. */
  asset(path: string): string | undefined;
  /** Source of a component, or undefined when it does not exist. */
  partial(name: string): string | undefined;
}

/** The data a layout template is rendered with. */
export type TemplateData = Readonly<Record<string, unknown>>;
