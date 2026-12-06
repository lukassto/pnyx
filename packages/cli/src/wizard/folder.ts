// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import type { DirState } from './types';

const W = CLI_DEFAULTS.wizard;

/** A folder name from a title: lowercase ASCII words joined by hyphens. */
export function slug(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, W.slugMax)
    .replace(/-+$/, '');
}

/** The folder of a new project: the argument, else the slug of the title, else the default name. */
export const folderFor = (title: string, given: string | undefined): string =>
  given ?? (slug(title) || W.defaultDir);

/** The first of `dir-2`, `dir-3`, ... that is still free. */
export function freeDir(dir: string, state: (dir: string) => DirState): string {
  let n = 2;
  while (state(`${dir}-${n}`) !== 'missing') n++;
  return `${dir}-${n}`;
}
