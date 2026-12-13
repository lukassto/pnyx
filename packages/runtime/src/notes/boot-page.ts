// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { readData } from '../dom/data';
import { type Env } from '../dom/env';
import type { TbData } from '../types';

/** The page parts the speaker page needs before it can boot. */
export interface BootInput {
  readonly data: TbData;
  readonly root: HTMLElement;
  readonly tpl: HTMLTemplateElement;
}

/** Storage key of the slide the talk was last on. */
export function lastSlideKey(deckId: string): string {
  return `${DEFAULTS.storagePrefix}:${deckId}:${DEFAULTS.storeKeys.last}`;
}

/** The deck data, mount point and slide template, or null on a page that is not a speaker page. */
export function findBootInput(env: Env): BootInput | null {
  const { doc } = env;
  const data = readData(doc);
  const root = doc.getElementById('pnx-notes-root');
  const tpl = doc.getElementById('pnx-slides') as HTMLTemplateElement | null;
  return data && root && tpl ? { data, root, tpl } : null;
}
