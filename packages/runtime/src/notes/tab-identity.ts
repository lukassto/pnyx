// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Ctx } from './ctx';

/** What the badge of the tab icon says about the talk. */
export type TalkState = 'idle' | 'running' | 'paused' | 'over';

/** The colour token of the badge, and the ring around it, for each state. */
const BADGE: Readonly<Record<TalkState, { fill: string; ring: string }>> = {
  idle: { fill: '--pnx-chrome-live-idle', ring: '--pnx-chrome-bg' },
  running: { fill: '--pnx-chrome-live', ring: '--pnx-chrome-bg' },
  paused: { fill: '--pnx-chrome-live-paused', ring: '--pnx-chrome-bg' },
  over: { fill: '--pnx-chrome-live', ring: '--pnx-chrome-live-ring' },
};

/** The badge on a 100 grid: a third of the icon, so it reads at 16 px. */
const DOT = { c: 74, r: 24, ring: 7 } as const;

/**
 * The deck's icon with a loud dot in its lower corner. The icon is the SVG of the page's own link,
 * so the speaker tab keeps the pnyx mark and only adds the badge; the colours are passed in.
 */
export function badgeIcon(base: string, fill: string, ring: string): string {
  const close = base.lastIndexOf('</svg>');
  if (close === -1) return base;
  const dot = `<circle cx='${DOT.c}' cy='${DOT.c}' r='${DOT.r}' fill='${fill}' stroke='${ring}' stroke-width='${DOT.ring}'/>`;
  return `${base.slice(0, close)}${dot}${base.slice(close)}`;
}

/** The state of the talk from the classes the timer already carries. */
export function talkState(timer: Element): TalkState {
  const c = timer.classList;
  if (c.contains('is-ready')) return 'idle';
  if (c.contains('is-over')) return 'over';
  return c.contains('is-paused') ? 'paused' : 'running';
}

/**
 * The browser tab of the speaker page: the title names it and the slide (`● Presenter: Title (3/10)`),
 * and the icon gets a static dot whose colour tells running, paused, over time or not started.
 * Colours come from the chrome tokens, so a skin changes them. Nothing animates.
 */
export function createTabIdentity(ctx: Ctx, timer: Element): () => void {
  const { env, t, data, session } = ctx;
  const { doc, win } = env;
  const link = doc.querySelector<HTMLLinkElement>('link[rel="icon"]');
  const prefix = 'data:image/svg+xml,';
  const href = link?.getAttribute('href') ?? '';
  const base = href.startsWith(prefix) ? decodeURIComponent(href.slice(prefix.length)) : '';
  let last = '';
  return () => {
    const { slide } = session.nav();
    const title = t('tab.title', { title: data.title, n: slide + 1, total: data.slides.length });
    if (doc.title !== title) doc.title = title;
    if (link === null || base === '') return;
    const state = talkState(timer);
    const css = win.getComputedStyle(doc.documentElement);
    const fill = css.getPropertyValue(BADGE[state].fill).trim();
    const ring = css.getPropertyValue(BADGE[state].ring).trim();
    const key = `${state} ${fill} ${ring}`;
    if (key === last || fill === '') return;
    last = key;
    link.setAttribute('href', prefix + encodeURIComponent(badgeIcon(base, fill, ring)));
  };
}
