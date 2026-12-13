// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IconName } from '../kit/icon-data';
import { el, icon } from '../kit/dom';
import type { Ui } from '../ui';

/** The panels a phone shows one at a time, with their tab icon. */
const TABS: readonly (readonly [tab: PhoneTab, icon: IconName])[] = [
  ['cur', 'slides'],
  ['notes', 'notes'],
  ['next', 'right'],
  ['slides', 'layout'],
];

/** A tab of the phone remote: the current slide, the notes, the next slide or the slide list. */
export type PhoneTab = 'cur' | 'notes' | 'next' | 'slides';

/** The phone remote bar: four panel tabs plus previous and next slide. */
export interface PhoneNav {
  readonly el: HTMLElement;
  /** Show one panel on a phone; the work area's `data-tab` drives the CSS. */
  readonly show: (tab: PhoneTab) => void;
}

/** Build the bottom bar of the phone layout. It is hidden by CSS above the phone width. */
export function createPhoneNav(ui: Ui, work: HTMLElement): PhoneNav {
  const { doc, t } = ui;
  const nav = el(doc, 'nav', { class: 'pnx-ui-pnav' });
  const buttons = TABS.map(([tab, name]) =>
    el(
      doc,
      'button',
      {
        type: 'button',
        'data-t': tab,
        'aria-pressed': String(tab === 'cur'),
        onclick: () => show(tab),
      },
      el(doc, 'span', {}, icon(doc, name)),
      t(`ui.phone.${tab}`),
    ),
  );
  const show = (tab: PhoneTab): void => {
    work.dataset.tab = tab;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.t === tab));
  };
  const step = (to: 'prev' | 'next', name: IconName, cls: string): HTMLButtonElement =>
    el(
      doc,
      'button',
      {
        type: 'button',
        class: cls,
        'aria-label': t(`ui.phone.${to}`),
        onclick: () => ui.talk.step(to),
      },
      icon(doc, name),
    );
  nav.append(...buttons, step('prev', 'left', 'go ghost'), step('next', 'right', 'go'));
  return { el: nav, show };
}
