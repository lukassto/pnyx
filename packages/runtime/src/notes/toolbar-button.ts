// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type IconName, icon } from '../dom/icons';
import { h } from '../dom/h';
import type { Env } from '../dom/env';

/** A toolbar button with an icon and, unless `text` is false, a visible label. */
export function toolbarButton(
  env: Env,
  cls: string,
  name: IconName,
  label: string,
  run: () => void,
  text = true,
): HTMLButtonElement {
  const b = h(env.doc, 'button', { type: 'button', class: cls, title: label, 'aria-label': label });
  b.append(icon(env, name));
  if (text) b.append(h(env.doc, 'span', { class: 'pnx-tool-label' }, label));
  b.addEventListener('click', run);
  return b;
}
