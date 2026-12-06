// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createHash } from 'node:crypto';
import { clickerScript } from './clicker-js';
import { CLICKER_CSS as CSS } from './clicker-css';
import { CLI_DEFAULTS } from '../../config/defaults';
import { ui } from '../../messages/ui';
import type { UiKey } from '../../messages/ui';

const KEYS: readonly UiKey[] = [
  'clickerConnecting',
  'clickerConnected',
  'clickerReconnecting',
  'clickerRejected',
  'clickerOffline',
  'clickerNoNotes',
  'clickerWake',
  'clickerSlide',
  'clickerBlack',
  'clickerShow',
  'clickerNextTitle',
  'clickerLastSlide',
  'clickerPaceOn',
  'clickerPaceBehind',
  'clickerPaceAhead',
];

const sha = (text: string): string =>
  `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

/** The phone clicker page with a CSP that allows its own script and style by hash only. */
export function clickerPage(): { html: string; csp: string } {
  const labels = Object.fromEntries(KEYS.map((k) => [k, ui(k)]));
  const js = clickerScript(JSON.stringify(labels).replace(/</g, '\\u003c'));
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="${CLI_DEFAULTS.clicker.themeColour}"><title>${ui('clickerTitle')}</title><style>${CSS}</style><body><header><h1 id="title"></h1><span id="time"></span></header><div id="toast" role="status"></div><div id="info"><span id="next-title"></span><span id="pace"></span></div><p id="notes"></p><div id="bar"><button id="prev" type="button">${ui('clickerPrev')}</button><button id="next" type="button">${ui('clickerNext')}</button></div><button id="black" type="button" aria-pressed="false" aria-label="${ui('clickerBlackout')}">${ui('clickerBlack')}</button><script>${js}</script></body></html>`;
  const csp = `default-src 'none'; script-src ${sha(js)}; style-src ${sha(CSS)}; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
  return { html, csp };
}
