// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';

/**
 * The single registry of what `layout new` and `component new` create. A new kind of extension
 * plugs in here: one entry with a folder and a function that returns its files. The formats are
 * the ones in docs/how-to/write-a-layout.md and need `trust: extended`.
 */
export interface Scaffold {
  readonly dir: string;
  /** Files with paths below `<dir>`. */
  files(name: string): readonly { path: string; text: string }[];
}

const camel = (name: string): string => name.replace(/-(\w)/g, (_m, c: string) => c.toUpperCase());

export const SCAFFOLDS: Readonly<Record<'layout' | 'component', Scaffold>> = {
  layout: {
    dir: APP_DEFAULTS.files.layoutsDir,
    files: (name) => [
      {
        path: `${name}/${APP_DEFAULTS.files.layoutDef}`,
        text: `pnyx: layout\nv: 1\nname: ${name}\ntitle: ${camel(name)}\ndescription: A heading and a short text.\nfields:\n  heading:\n    type: markdown\n    required: true\n    max: 80\n  text:\n    type: markdown\n    max: 200\n`,
      },
      {
        path: `${name}/layout.html`,
        text: `<h2 class="pnx-heading">{{{md heading}}}</h2>\n{{#if text}}<p class="pnx-lead">{{{md text}}}</p>{{/if}}\n`,
      },
      { path: `${name}/layout.css`, text: `:scope .pnx-lead{margin-top:24px}\n` },
    ],
  },
  component: {
    dir: APP_DEFAULTS.files.componentsDir,
    files: (name) => [
      {
        path: `${name}.html`,
        text: `<article class="${name}" data-anim="fade-up">\n  <h3>{{{md title}}}</h3>\n  <p>{{{md text}}}</p>\n</article>\n`,
      },
    ],
  },
};
