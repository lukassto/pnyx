// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import type { AnimationPreset } from '../css/animations';
import type { AssetMap } from '../types';

/** A layout template as files: `layout.html`, `layout.css` and the parsed `layout.pnyx`. */
export interface TemplateLayoutSource {
  readonly name: string;
  readonly html: string;
  readonly css?: string;
  /** The parsed `layout.pnyx` payload, without the header. It is validated before use. Named `yaml` for compatibility. */
  readonly yaml: unknown;
  /** The file name for messages. Default `layout.pnyx`. */
  readonly file?: string;
}

/**
 * What a project or a theme pack adds to a deck, as plain data. Reading files is the job of the
 * CLI: render never touches a file system.
 */
export interface ExtensionFiles {
  readonly layouts?: readonly TemplateLayoutSource[];
  /** Component sources by name (`components/<name>.html`). */
  readonly components?: Readonly<Record<string, string>>;
  /** Icon pack: SVG sources by name (`icons/<name>.svg`). */
  readonly icons?: Readonly<Record<string, string>>;
  /** `custom.css` of the deck, or the stylesheet of the pack. */
  readonly css?: string;
  /** Local JavaScript modules by file name. Only run in the trust level `custom`. */
  readonly scripts?: Readonly<Record<string, string>>;
  /** Extra animation presets (keyframes only). */
  readonly animations?: Readonly<Record<string, AnimationPreset>>;
}

/** A theme pack: `theme.pnyx` plus `layouts/`, `components/`, `icons/`, `assets/` and `fonts/`. */
export interface ThemePack extends ExtensionFiles {
  readonly name: string;
  /** The parsed `theme.pnyx`. */
  readonly theme: Theme;
  /** Files of `assets/` and `fonts/`, by path. */
  readonly assets?: AssetMap;
}
