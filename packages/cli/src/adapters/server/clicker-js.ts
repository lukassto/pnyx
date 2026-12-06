// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../../config/defaults';
import { APP_DEFAULTS } from '@pnyx/app';

const P = APP_DEFAULTS.server.paths;
const C = CLI_DEFAULTS.clicker;

/** The phone clicker: a peer of the sync protocol that sends `nav`, so the pages follow it. */
export const clickerScript = (labels: string): string => `(() => {
  const L = ${labels};
  const q = (id) => document.getElementById(id);
  const raw = location.hash.replace(/^#/, '');
  const token = new URLSearchParams(raw).get('token') || raw;
  history.replaceState(null, '', location.pathname);
  const auth = { Authorization: 'Bearer ' + token };
  const me = 'c' + Math.random().toString(36).slice(2, 10);
  let deck = null, nav = { slide: 0, step: 0, tEl: 0 }, timer = null, lamport = 0, seq = 0, black = 'none', attempt = 0, source = null;
  const two = (n) => String(n).padStart(2, '0');
  const clock = (ms) => { const s = Math.floor(Math.max(0, ms) / 1000); return two(Math.floor(s / 60)) + ':' + two(s % 60); };
  const toast = (text, bad) => { const t = q('toast'); t.textContent = text; t.className = bad ? 'bad' : ''; clearTimeout(toast.h); toast.h = setTimeout(() => { t.textContent = ''; }, ${C.toastMs}); };
  const steps = (i) => (deck.slides[i] && deck.slides[i].steps) || 0;
  const elapsed = () => timer ? timer.baseMs + (timer.running ? Date.now() - timer.since : 0) : 0;
  /** Time against plan: the slide may take its own planned time, outside that it is ahead or behind. */
  const pace = () => {
    const planned = deck.slides.reduce((n, s) => n + (s.timingSec || 0), 0);
    if (!timer || !planned || (!timer.running && !timer.baseMs)) return { text: '', kind: '' };
    const start = deck.slides.slice(0, nav.slide).reduce((n, s) => n + (s.timingSec || 0), 0) * 1000;
    const end = start + ((deck.slides[nav.slide] || {}).timingSec || 0) * 1000;
    const now = elapsed(), tol = ${C.paceToleranceSec} * 1000;
    if (now - end > tol) return { text: L.clickerPaceBehind.replace('{time}', clock(now - end)), kind: 'behind' };
    if (start - now > tol) return { text: L.clickerPaceAhead.replace('{time}', clock(start - now)), kind: 'ahead' };
    return { text: L.clickerPaceOn, kind: 'on' };
  };
  const render = () => {
    if (!deck) return;
    const s = deck.slides[nav.slide] || {};
    const next = deck.slides[nav.slide + 1];
    q('next-title').textContent = next ? L.clickerNextTitle.replace('{title}', next.title || next.id) : L.clickerLastSlide;
    const p = pace();
    q('pace').textContent = p.text;
    q('pace').className = p.kind;
    q('title').textContent = L.clickerSlide.replace('{n}', nav.slide + 1).replace('{total}', deck.slides.length) + (steps(nav.slide) ? ' · ' + nav.step + '/' + steps(nav.slide) : '') + ' · ' + (s.title || '');
    q('time').textContent = clock(elapsed()) + (deck.durationSec ? ' / ' + clock(deck.durationSec * 1000) : '');
    q('notes').textContent = s.notesText || L.clickerNoNotes;
    const dark = black !== 'none';
    q('black').setAttribute('aria-pressed', String(dark));
    q('black').className = dark ? 'on' : '';
    q('black').textContent = dark ? L.clickerShow : L.clickerBlack;
  };
  const send = (msg) => fetch('${P.command}', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ v: 1, d: deck.deckId, id: me, n: seq++, l: ++lamport, ...msg }) })
    .then((r) => { if (!r.ok) toast(L.clickerRejected, true); })
    .catch(() => toast(L.clickerOffline, true));
  const move = (dir) => {
    const last = deck.slides.length - 1;
    let { slide, step } = nav;
    if (dir > 0) { if (step < steps(slide)) step++; else if (slide < last) { slide++; step = 0; } }
    else if (step > 0) step--; else if (slide > 0) { slide--; step = steps(slide); }
    nav = { slide, step, tEl: elapsed() };
    send({ k: 'nav', ...nav });
    render();
  };
  const take = (m) => {
    if (m.v !== 1 || m.d !== deck.deckId || m.id === me) return;
    lamport = Math.max(lamport, Number(m.l) || 0);
    if (m.k === 'nav') nav = { slide: m.slide, step: m.step, tEl: m.tEl };
    else if (m.k === 'timer') timer = m.timer;
    else if (m.k === 'blackout') black = m.mode;
    else if (m.k === 'state' && m.state) { nav = m.state.nav.v; timer = m.state.timer.v; black = m.state.blackout.v; }
    render();
  };
  const connect = () => {
    source = new EventSource('${P.events}?token=' + encodeURIComponent(token));
    source.onopen = () => { attempt = 0; toast(L.clickerConnected); send({ k: 'hello' }); };
    source.addEventListener('message', (e) => { try { take(JSON.parse(e.data)); } catch (_) {} });
    source.onerror = () => { source.close(); toast(L.clickerReconnecting, true); setTimeout(connect, Math.min(${C.maxBackoffMs}, ${C.baseBackoffMs} * 2 ** attempt++)); };
  };
  const wake = async () => { try { if (navigator.wakeLock && document.visibilityState === 'visible') await navigator.wakeLock.request('screen'); } catch (_) { toast(L.clickerWake); } };
  q('next').addEventListener('click', () => { wake(); move(1); });
  q('prev').addEventListener('click', () => move(-1));
  q('black').addEventListener('click', () => { black = black === 'none' ? 'black' : 'none'; send({ k: 'blackout', mode: black }); render(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
  setInterval(render, ${C.tickMs});
  toast(L.clickerConnecting);
  fetch('${P.clickerData}', { headers: auth }).then((r) => r.ok ? r.json() : Promise.reject(r)).then((d) => { deck = d; render(); connect(); })
    .catch(() => toast(L.clickerRejected, true));
})();
`;
