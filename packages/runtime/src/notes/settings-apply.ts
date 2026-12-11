// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { readMode } from '../dom/data';
import type { Env } from '../dom/env';
import type { Overlay } from '../dom/ink';
import { applyLook } from '../dom/look';
import { LOOK_FIELDS } from '../logic/look';
import { type SettingId, type Settings, lookOf, motionOff } from '../logic/settings';
import type { TbData } from '../types';
import type { LayoutControl } from './layout-control';
import type { Panel } from './panel';
import type { Timers } from './timers';
import type { Toolbar } from './toolbar';

type Id = SettingId | null;
interface To {
  panel: Panel;
  bar: Toolbar;
  overlays: readonly Overlay[];
  timers: Timers;
  layout: LayoutControl;
  data: TbData;
}

/** Whether a change of `id` concerns one of `ids`. `null` stands for everything. */
const concerns = (id: Id, ...ids: SettingId[]): boolean => id === null || ids.includes(id);

function applyScheme(html: HTMLElement, settings: Settings): void {
  const v = settings.get('scheme');
  if (v === 'auto') html.removeAttribute('data-pnx-chrome');
  else html.setAttribute('data-pnx-chrome', v);
}

function applyTheme(html: HTMLElement, settings: Settings, data: TbData): void {
  const v = settings.get('theme');
  if (v !== '' && (data.variants ?? []).some((x) => x.id === v)) html.setAttribute('data-theme', v);
}

function applyMotion(env: Env, html: HTMLElement, settings: Settings): void {
  const mode = readMode(env);
  html.classList.toggle(
    'pnx-static',
    motionOff(settings.get('motion'), mode.reduced, mode.isStatic),
  );
}

function applyLookSettings(html: HTMLElement, settings: Settings, to: To): void {
  const look = lookOf(settings);
  applyLook(html, look);
  for (const o of to.overlays) o.style(look);
  to.bar.repaint();
}

/** Make a changed setting visible. `null` means everything may have changed (reset all, boot). */
export function applySettings(env: Env, id: Id, settings: Settings, to: To): void {
  const html = env.doc.documentElement;
  if (concerns(id, 'font')) to.panel.applyFont();
  if (concerns(id, 'scheme')) applyScheme(html, settings);
  if (concerns(id, 'theme')) applyTheme(html, settings, to.data);
  if (concerns(id, 'motion')) applyMotion(env, html, settings);
  if (id === null || LOOK_FIELDS.some((f) => f.id === id)) applyLookSettings(html, settings, to);
  if (concerns(id, 'density')) html.setAttribute('data-pnx-density', settings.get('density'));
  // Calm is the appearance itself; the other skins put their own tokens on top of it.
  if (concerns(id, 'skin')) html.setAttribute('data-pnx-skin', settings.get('skin'));
  if (concerns(id, 'nextPreview')) html.setAttribute('data-pnx-next', settings.get('nextPreview'));
  to.layout.apply(id);
  to.timers.update();
}
