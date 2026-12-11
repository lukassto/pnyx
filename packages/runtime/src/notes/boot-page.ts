// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { markCorner, readData, translator } from '../dom/data';
import { type Env } from '../dom/env';
import type { createHelp } from '../dom/help';
import { createCheatSheet } from './cheatsheet';
import { h } from '../dom/h';
import { hintStore } from '../dom/prefs';
import { createToaster } from '../dom/toast';
import { takeHandoff } from '../dom/views';
import type { Settings } from '../logic/settings';
import type { TbData } from '../types';
import type { Ctx } from './ctx';
import { createLayout } from './layout';
import { createPreview } from './preview';
import { createNotesSession } from './setup';
import { createTimers } from './timers';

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

/** The context and slide data of a mounted speaker page. */
export interface MountedPage {
  readonly ctx: Ctx;
  readonly slides: HTMLElement[];
  readonly builds: number[];
  readonly help: ReturnType<typeof createHelp>;
}

/** Build the session, the layout and the context shared by every notes module. */
export function mountPage(env: Env, input: BootInput, settings: Settings): MountedPage {
  const { doc } = env;
  const { data, root, tpl } = input;
  const t = translator(data);
  doc.documentElement.setAttribute('data-pnx-scheme', data.theme.scheme);
  doc.documentElement.setAttribute('data-pnx-mark', markCorner(tpl.content));
  const { slides, builds, session } = createNotesSession(env, data, tpl);
  takeHandoff(env, session, data.deckId);
  const layout = createLayout(env, t, data.title);
  root.replaceChildren(layout.root);
  const toastHost = h(doc, 'div', { class: 'pnx-toasts' });
  const help = createCheatSheet(env, t, settings);
  doc.body.append(toastHost, help.el);
  const ctx: Ctx = {
    env,
    data,
    t,
    session,
    toast: createToaster(env, toastHost),
    layout,
    settings,
    hints: hintStore(env),
  };
  return { ctx, slides, builds, help };
}

/** The current and next slide previews and the timers, placed into the layout. */
export function mountPreviews(ctx: Ctx, slides: HTMLElement[]) {
  const { env, data, t, session, layout, settings } = ctx;
  const marksLabel = (m: { n: number; text: string }): string =>
    `${t('mark.label', { n: m.n })}${m.text ? `: ${m.text}` : ''}`;
  const current = createPreview(env, data, slides, 'pnx-preview-current', {
    interactive: true,
    label: marksLabel,
    remove: (n) => t('mark.remove', { n }),
  });
  const next = createPreview(env, data, slides, 'pnx-preview-next');
  layout.slots.stageHost.append(current.el);
  layout.slots.next.append(next.el);
  const timers = createTimers(env, data, session, t, settings);
  layout.slots.timers.replaceChildren(timers.el);
  return { current, next, timers };
}
