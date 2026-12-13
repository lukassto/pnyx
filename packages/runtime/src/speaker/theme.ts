// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Env } from '../dom/env';
import type { Prefs } from './logic/prefs';

/** The concrete themes. `auto` picks one of them. */
type ThemeName = 'graphite' | 'paper' | 'midnight';

/** Interface scale per display size setting; `auto` follows the width. */
const SIZES: Readonly<Record<Prefs['displaySize'], number>> = {
  auto: 0,
  '1280': 0.92,
  '1440': 1,
  '1728': 1.08,
  '2560': 1.3,
  '3440': 1.36,
};

/** The width class of the app: phone, narrow, standard, wide or ultrawide. */
type Fit = 'phone' | 'narrow' | 'std' | 'wide' | 'ultra';

/** The width class for an app width in pixels. */
function fitOf(w: number): Fit {
  if (w < 700) return 'phone';
  if (w < 1000) return 'narrow';
  if (w >= 2400) return 'ultra';
  if (w >= 1800) return 'wide';
  return 'std';
}

/** The interface scale for a size setting and an app width. */
function scaleOf(size: Prefs['displaySize'], w: number): number {
  const fixed = SIZES[size];
  if (fixed) return fixed;
  if (w < 700) return 1.05;
  if (w < 1200) return 0.94;
  if (w < 1600) return 1;
  if (w < 2200) return 1.08;
  if (w < 3000) return 1.3;
  return 1.36;
}

const LAST_DARK = `${DEFAULTS.storagePrefix}:speaker-last-dark`;

/** The theme to show: `auto` follows the system, with the dark theme the presenter used last. */
function resolveTheme(env: Env, pref: Prefs['theme']): ThemeName {
  const read = (): ThemeName => {
    try {
      const v = env.storage?.getItem(LAST_DARK);
      return v === 'midnight' ? 'midnight' : 'graphite';
    } catch {
      return 'graphite';
    }
  };
  const dark = env.win.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme: ThemeName = pref === 'auto' ? (dark ? read() : 'paper') : pref;
  if (theme !== 'paper') {
    try {
      env.storage?.setItem(LAST_DARK, theme);
    } catch {
      // The last dark theme is a convenience; without storage auto uses Graphite.
    }
  }
  return theme;
}

/** Put the theme, the accent, the density, the scale and the notes size on the page. */
export function applyLook(
  env: Env,
  app: HTMLElement,
  p: Prefs,
  notesPx: number,
  motion: boolean,
): void {
  env.doc.documentElement.setAttribute('data-pnx-ui-theme', resolveTheme(env, p.theme));
  const st = app.style;
  st.setProperty('--pnx-ui-ac', String(p.accent.c));
  st.setProperty('--pnx-ui-ah', String(p.accent.h));
  if (p.accent.l === null || p.accent.l === undefined) st.removeProperty('--pnx-ui-al');
  else st.setProperty('--pnx-ui-al', String(p.accent.l));
  app.dataset.density = p.density;
  app.dataset.motion = motion ? 'on' : 'off';
  st.setProperty('--pnx-notes-size', `${notesPx}px`);
  applyFit(app, p.displaySize);
  app.classList.toggle('cues-line', p.cueStyle === 'line');
  app.classList.toggle('cues-noicon', !p.cueIcons);
}

/** Set the width class and the scale; returns true when the width class changed. */
export function applyFit(app: HTMLElement, size: Prefs['displaySize']): boolean {
  const w = app.clientWidth;
  const next = fitOf(w);
  const changed = app.dataset.fit !== undefined && app.dataset.fit !== next;
  app.dataset.fit = next;
  app.style.setProperty('--pnx-ui-scale', String(scaleOf(size, w)));
  return changed;
}
