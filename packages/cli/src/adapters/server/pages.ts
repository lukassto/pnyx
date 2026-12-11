// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '@pnyx/app';
import { CLI_DEFAULTS } from '../../config/defaults';
import { ui } from '../../messages/ui';

const P = APP_DEFAULTS.server.paths;
const DIRTY = APP_DEFAULTS.server.dirtyAttribute;
const TOAST = APP_DEFAULTS.server.toast;

const labels = JSON.stringify({ updated: ui('devUpdated'), reload: ui('devReloadButton') });

/**
 * Script of the dev pages: reload on rebuild and show a toast. While the speaker page has unsaved
 * text (the attribute ${DIRTY} on the root element) it does not reload. It shows "Updated from
 * disk" with a Reload button, and reloads by itself once the text is saved. Built from DOM calls,
 * never from strings of markup.
 */
export const LIVE_JS = `(() => {
  const L = ${labels};
  const root = document.documentElement;
  const host = document.createElement('div');
  host.setAttribute('role', 'status');
  host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;font:14px system-ui,sans-serif';
  document.body.appendChild(host);
  const toast = (text, bad, action) => {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = 'margin-top:8px;padding:10px 14px;border-radius:8px;color:${TOAST.ink};background:' + (bad ? '${TOAST.bad}' : '${TOAST.good}');
    if (action) {
      const b = document.createElement('button');
      b.textContent = action.label;
      b.style.cssText = 'margin-left:12px;font:inherit;border:1px solid ${TOAST.ink};border-radius:6px;background:transparent;color:inherit;padding:2px 8px;cursor:pointer';
      b.addEventListener('click', action.run);
      el.appendChild(b);
    }
    host.appendChild(el);
    if (!action) setTimeout(() => el.remove(), ${APP_DEFAULTS.server.toastMs});
  };
  const reload = () => location.reload();
  let waiting = false;
  new MutationObserver(() => { if (waiting && !root.hasAttribute('${DIRTY}')) reload(); })
    .observe(root, { attributes: true, attributeFilter: ['${DIRTY}'] });
  // The stream opens after the load event and once idle, so the tab stops showing that it loads.
  const listen = (es) => {
  es.addEventListener('toast', (e) => { const m = JSON.parse(e.data); toast(m.text, m.bad); });
  es.addEventListener('reload', (e) => {
    if (root.hasAttribute('${DIRTY}')) {
      waiting = true;
      toast(L.updated, false, { label: L.reload, run: reload });
      return;
    }
    toast(JSON.parse(e.data).text, false);
    setTimeout(reload, ${CLI_DEFAULTS.clicker.reloadDelayMs});
  });
  };
  const open = () => listen(new EventSource('${P.reload}'));
  const start = () => (window.requestIdleCallback ? requestIdleCallback(open, { timeout: 1000 }) : setTimeout(open, 0));
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
})();
`;
