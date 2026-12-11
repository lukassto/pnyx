// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { type IconName, icon } from '../dom/icons';
import type { Ctx } from './ctx';
import { type SpeakerIcon, sicon } from './speaker-icons';

const SHARED_ICONS: ReadonlySet<string> = new Set<IconName>([
  'pointer',
  'laser',
  'pen',
  'highlighter',
  'eraser',
  'mark',
  'help',
  'gear',
  'dots',
]);

/** Either icon set by name: the shared one of `dom/icons.ts` or the speaker page's own. */
export function anyIcon(ctx: Ctx, name: IconName | SpeakerIcon): SVGElement {
  return SHARED_ICONS.has(name)
    ? icon(ctx.env, name as IconName)
    : sicon(ctx.env, name as SpeakerIcon);
}

/**
 * An icon button of the top bar. Its tooltip names it and shows its key, drawn by the stylesheet
 * from `data-tip` and `data-key`, so a hover never moves anything on the page.
 */
export function barButton(
  ctx: Ctx,
  o: {
    icon: IconName | SpeakerIcon;
    label: string;
    keys?: string;
    run?: () => void;
    cls?: string;
    /** Words next to the icon: true for the label, or a text of its own. Shown on wide windows. */
    text?: true | string;
  },
): HTMLButtonElement {
  const b = h(
    ctx.env.doc,
    'button',
    {
      type: 'button',
      class: `pnx-btn pnx-ib ${o.cls ?? ''}`.trim(),
      'aria-label': o.label,
      'data-tip': o.label,
      'data-key': o.keys ?? null,
      'aria-keyshortcuts': o.keys ?? null,
    },
    anyIcon(ctx, o.icon),
  );
  if (o.text !== undefined) {
    b.classList.add('has-label');
    b.append(
      h(ctx.env.doc, 'span', { class: 'pnx-bar-label' }, o.text === true ? o.label : o.text),
    );
  }
  if (o.run) b.addEventListener('click', o.run);
  return b;
}

/** A menu item with its key hint on the right. A click closes the menu first, then runs. */
export function menuItem(
  ctx: Ctx,
  label: string,
  run: () => void,
  close: () => void,
  keys?: string,
): HTMLButtonElement {
  const { doc } = ctx.env;
  const b = h(
    doc,
    'button',
    { type: 'button', class: 'pnx-menuitem', role: 'menuitem' },
    h(doc, 'span', { class: 'pnx-menuitem-label' }, label),
    keys === undefined ? null : h(doc, 'kbd', { class: 'pnx-menuitem-key' }, keys),
  );
  b.addEventListener('click', () => {
    close();
    run();
  });
  return b;
}
