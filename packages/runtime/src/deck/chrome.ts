// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import type { Env } from '../dom/env';
import { h, setVar } from '../dom/h';
import { DEFAULTS } from '../config/defaults';
import type { Blackout } from '../logic/state';
import type { TbData } from '../types';

/** The page chrome and the handles the deck uses to update it. */
export interface Chrome {
  readonly root: HTMLElement;
  readonly toastHost: HTMLElement;
  readonly buttons: {
    speaker: HTMLButtonElement;
    overview: HTMLButtonElement;
    fullscreen: HTMLButtonElement;
    help: HTMLButtonElement;
  };
  /** The three view buttons, in the order of `DEFAULTS.views`. */
  readonly views: HTMLButtonElement[];
  update(slide: number, total: number): void;
  setBlackout(mode: Blackout): void;
  setIdle(idle: boolean): void;
  setCursorIdle(idle: boolean): void;
}

const ICONS: Record<string, string> = {
  speaker: 'M4 5h16v11H4zM9 20h6M12 16v4',
  overview: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  fullscreen: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  help: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01',
};

function iconButton(env: Env, name: string, label: string): HTMLButtonElement {
  const { doc } = env;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const path = doc.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[name] ?? '');
  svg.append(path);
  const b = h(doc, 'button', {
    type: 'button',
    class: 'pnx-icon',
    title: label,
    'aria-label': label,
  });
  b.append(svg);
  return b;
}

/** The Deck, Notes and Both view buttons, with the deck view marked as on. */
function createViewSwitcher(env: Env, t: Translate) {
  const { doc } = env;
  const views = DEFAULTS.views.map((mode) =>
    h(
      doc,
      'button',
      {
        type: 'button',
        class: `pnx-seg${mode === 'deck' ? ' is-on' : ''}`,
        'data-view': mode,
        'aria-pressed': String(mode === 'deck'),
      },
      t(`view.${mode}`),
    ),
  );
  const switcher = h(
    doc,
    'div',
    { class: 'pnx-switch', role: 'group', 'aria-label': t('view.label') },
    ...views,
  );
  return { switcher, views };
}

/** Progress bar, counter, round icon buttons, toast host and the black or white screen. */
export function createChrome(env: Env, data: TbData, t: Translate): Chrome {
  const { doc } = env;
  const bar = h(doc, 'div', { class: 'pnx-progress-bar' });
  const progress = h(
    doc,
    'div',
    { class: 'pnx-progress', role: 'progressbar', 'aria-label': t('deck.progress') },
    bar,
  );
  const counter = h(doc, 'div', { class: 'pnx-counter' });
  const buttons = {
    speaker: iconButton(env, 'speaker', t('deck.speaker')),
    overview: iconButton(env, 'overview', t('deck.overview')),
    fullscreen: iconButton(env, 'fullscreen', t('deck.fullscreen')),
    help: iconButton(env, 'help', t('deck.help')),
  };
  const { switcher, views } = createViewSwitcher(env, t);
  const controls = h(
    doc,
    'div',
    { class: 'pnx-controls' },
    switcher,
    counter,
    buttons.speaker,
    buttons.overview,
    buttons.fullscreen,
    buttons.help,
  );
  // Three quiet dots that show in the corner zone. The page only reveals the controls from them.
  const handle = h(doc, 'div', { class: 'pnx-handle', 'aria-hidden': 'true' }, h(doc, 'i', {}));
  const toastHost = h(doc, 'div', { class: 'pnx-toasts' });
  const screen = h(doc, 'div', { class: 'pnx-screen', hidden: true });
  const root = h(
    doc,
    'div',
    { class: 'pnx-chrome' },
    progress,
    controls,
    handle,
    toastHost,
    screen,
  );
  return {
    root,
    toastHost,
    buttons,
    views,
    update: (slide, total) => {
      setVar(bar, '--p', (slide + 1) / total);
      progress.setAttribute('aria-valuenow', String(Math.round(((slide + 1) / total) * 100)));
      counter.textContent = t('deck.counter', { n: slide + 1, total });
      const title = data.slides[slide]?.title ?? '';
      doc.title = `${data.title}: ${title}`;
    },
    setBlackout: (mode) => {
      screen.hidden = mode === 'none';
      screen.setAttribute('data-mode', mode);
      screen.setAttribute(
        'aria-label',
        mode === 'black' ? t('deck.blackout') : mode === 'white' ? t('deck.whiteout') : '',
      );
    },
    setIdle: (idle) => doc.documentElement.classList.toggle('pnx-idle', idle),
    setCursorIdle: (idle) => doc.documentElement.classList.toggle('pnx-idle-cursor', idle),
  };
}
