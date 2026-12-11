/* Transitions for a pnyx deck: fifteen named slide transitions, the persistent chrome (brand and
   chapter chips, the odometer and the stretchy progress bar), counters, dots, ripples, grain and a
   custom cursor. It needs `trust: custom`. Every slide names its transition in its layout data
   (`transition: iris`). Navigation, build steps, the overview, the speaker page and the address
   stay with pnyx: the script wraps `document.startViewTransition`, which pnyx calls for each move,
   and draws the move itself. Each transition is a pure function of progress t, so a move can be
   reversed or interrupted at any moment. */
(() => {
'use strict';
const stage = document.querySelector('.pnx-stage');
if (!stage || stage.closest('.pnx-thumb')) return;
const $ = (s, r = stage) => r.querySelector(s);
const $$ = (s, r = stage) => [...r.querySelectorAll(s)];
const slides = $$(':scope > .pnx-slide');
const N = slides.length;
const params = new URLSearchParams(location.search);
const mqRM = matchMedia('(prefers-reduced-motion: reduce)');
const calm = mqRM.matches || params.has('static') || params.has('print') || params.get('mode') === 'print';
const NS = 'http://www.w3.org/2000/svg';
const SPEC = /^(\d+)\/(\d+)$/;

/* ---------- geometry in stage units, whatever the window size ---------- */
const SW = () => stage.offsetWidth, SH = () => stage.offsetHeight;
const scaleOf = () => stage.getBoundingClientRect().width / SW() || 1;
function rectOf(el) {
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = scaleOf();
  return { left: (r.left - s.left) / k, top: (r.top - s.top) / k, width: r.width / k, height: r.height / k };
}
const tok = name => getComputedStyle(stage).getPropertyValue(name).trim();

/* ---------- easing ---------- */
function bez(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) { const v = X(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return Y(t);
  };
}
const E = { io: bez(.76, 0, .24, 1), out: bez(.16, 1, .3, 1), in: bez(.7, 0, .84, 0), soft: bez(.65, 0, .35, 1), lin: t => t };
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => cl((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const U = () => Math.min(SW() / 100, SH() * 1.7778 / 100);

/* ---------- structure: move decorations into the picture layers, build dots and ripples ---------- */
const info = slides.map(s => {
  const meta = $('.tx-meta', s);
  const name = [...(meta ? meta.classList : [])].map(c => /^tx-t-(.+)$/.exec(c)).filter(Boolean).map(m => m[1])[0] || '';
  const layout = s.getAttribute('data-layout') || '';
  return { name, layout, chapter: meta ? meta.textContent.trim() : '', dark: !!$('.tx-dark', s), ripples: null };
});
slides.forEach((s, i) => {
  const bg = $('.pnx-bg', s), frame = $('.pnx-frame', s);
  $$('.tx-tobg', s).forEach(el => bg && bg.appendChild(el));
  const far = $$('.tx-tobg2', s);
  if (far.length) {
    const box = document.createElement('div');
    box.className = 'tx-bg2'; box.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0';
    s.insertBefore(box, frame); far.forEach(el => box.appendChild(el));
  }
  const spec = $('.tx-dots .tx-spec', s), box = spec && spec.parentNode;
  const m = spec && SPEC.exec(spec.textContent.trim());
  if (m) {
    const on = +m[1], total = +m[2], cols = 10;
    box.style.setProperty('grid-template-columns', `repeat(${cols}, 1fr)`);
    for (let k = 0; k < total; k++) {
      const d = document.createElement('i'); if (k < on) d.className = 'on';
      d.style.setProperty('--d', String(Math.floor(k / cols) * 55 + (k % cols) * 18 + (k * 37 % 11) * 6));
      box.appendChild(d);
    }
  }
  const hd = $('.tx-statement .hd', s);
  if (hd && hd.lastElementChild) {
    const dot = document.createElement('i'); dot.className = 'dotend tx-sun';
    hd.lastElementChild.firstElementChild.appendChild(dot);
  }
  const rp = $('.tx-ripples', s);
  if (rp) { const cv = document.createElement('canvas'); rp.appendChild(cv); info[i].ripples = { cv, list: [], last: 0 }; }
});
if (calm) return;
stage.classList.add('tx-js');
slides.forEach(s => s.classList.add('tx-js'));
const depthOf = (el, s) => {
  if (el.classList.contains('pnx-bg')) return info[slides.indexOf(s)].layout === 'layers' ? .15 : .5;
  if (el.classList.contains('pnx-frame')) return info[slides.indexOf(s)].layout === 'layers' ? 1.1 : 1.25;
  const m = [...el.classList].map(c => /^d(\d+)$/.exec(c)).find(Boolean);
  return m ? +m[1] / 100 : 1;
};
const depthEls = s => [$('.pnx-bg', s), ...$$('.tx-bg2 > *', s), $('.pnx-frame', s)].filter(Boolean);

/* ---------- chrome that stays on screen while slides move ---------- */
const mk = (tag, attrs = {}, parent = stage) => {
  const el = document.createElement(tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  parent.appendChild(el); return el;
};
const brand = mk('div', { class: 'tx-chrome tx-chip', id: 'tx-brand' });
brand.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><g class="ray" fill="none" stroke-width="1.2" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g></svg>';
let deckTitle = document.title;
try { deckTitle = JSON.parse(document.getElementById('pnx-data').textContent).title || deckTitle; } catch (e) { /* keep the page title */ }
brand.appendChild(document.createTextNode(deckTitle));
const chapter = mk('div', { class: 'tx-chrome tx-chip', id: 'tx-chapter' });
chapter.innerHTML = '<span class="roll"><span></span></span>';
const prog = mk('div', { class: 'tx-chrome tx-chip', id: 'tx-progress' });
prog.innerHTML = '<div class="odo"><span class="col"></span><span class="col"></span><span class="of"></span></div><div class="tx-track"><div class="tx-blob"></div></div><div class="tx-steps"></div>';
const [d1, d2] = $$('.odo .col', prog), ofEl = $('.of', prog), track = $('.tx-track', prog), blobEl = $('.tx-blob', prog), stepsEl = $('.tx-steps', prog);
ofEl.textContent = '/ ' + N;
for (const d of [d1, d2]) { const s = document.createElement('span'); for (let k = 0; k < 10; k++) { const b = document.createElement('b'); b.textContent = k; s.appendChild(b); } d.appendChild(s); }
for (let i = 0; i < N; i++) { const t = document.createElement('i'); t.className = 'tick'; track.appendChild(t); }
const grain = mk('div', { id: 'tx-grain', 'aria-hidden': 'true' });
(() => {
  const g = document.createElement('canvas'); g.width = g.height = 220;
  const gx = g.getContext('2d'), id = gx.createImageData(220, 220);
  for (let i = 0; i < id.data.length; i += 4) { const v = 110 + Math.random() * 145 | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  gx.putImageData(id, 0, 0); grain.style.backgroundImage = `url(${g.toDataURL()})`;
})();
const curDot = mk('div', { id: 'tx-cur' }), ring = mk('div', { id: 'tx-ring' });
const fsvg = document.createElementNS(NS, 'svg');
fsvg.setAttribute('width', '0'); fsvg.setAttribute('height', '0'); fsvg.setAttribute('aria-hidden', 'true'); fsvg.style.position = 'absolute';
fsvg.innerHTML = '<filter id="tx-wobble" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.03" numOctaves="2" seed="4" result="n"/><feDisplacementMap id="tx-wobble-map" in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
stage.appendChild(fsvg);

/* ---------- state ---------- */
let cur = Math.max(0, slides.findIndex(s => s.classList.contains('is-active')));
let stepNow = 0, anim = null, holdMode = false, lowq = false, fpsLow = 0, inMove = false;
const stepsOf = i => new Set($$('[data-build]', slides[i]).map(e => e.getAttribute('data-build'))).size;

function runCounters(slide, instant) {
  $$('.tx-count', slide).forEach(el => {
    if (!el.dataset.to) el.dataset.to = el.textContent.trim();
    const txt = el.dataset.to, to = parseFloat(txt), dec = (txt.split('.')[1] || '').length;
    if (!isFinite(to)) return;
    if (instant) { el.textContent = txt; return; }
    const t0 = performance.now(), dur = 1700; el.textContent = (0).toFixed(dec);
    const tick = now => {
      const k = cl((now - t0 - 250) / dur);
      el.textContent = (to * E.out(k)).toFixed(dec);
      if (k < 1 && slide.classList.contains('tx-entered')) requestAnimationFrame(tick); else if (k >= 1) el.textContent = txt;
    };
    requestAnimationFrame(tick);
  });
}
function enter(i, instant) {
  const s = slides[i];
  if (s.classList.contains('tx-entered')) return;
  if (instant) { s.classList.add('tx-instant'); s.offsetWidth; }
  s.classList.add('tx-entered');
  runCounters(s, instant);
  if (instant) { s.offsetWidth; requestAnimationFrame(() => s.classList.remove('tx-instant')); }
}
function leave(i) {
  const s = slides[i];
  s.classList.add('tx-instant'); s.classList.remove('tx-entered'); s.offsetWidth;
  requestAnimationFrame(() => s.classList.remove('tx-instant'));
}

/* ---------- transition toolkit ---------- */
function makeCtx(a, b) {
  const ctx = { a, b, A: slides[a], B: slides[b], W: SW(), H: SH(), u: U(), touched: new Map(), nodes: [], frozen: [] };
  ctx.S = (el, st) => {
    if (!el) return;
    if (!ctx.touched.has(el)) ctx.touched.set(el, el.style.cssText);
    for (const k in st) { if (k.startsWith('--')) el.style.setProperty(k, st[k]); else el.style[k] = st[k]; }
  };
  ctx.add = (el, parent = stage) => { parent.appendChild(el); ctx.nodes.push(el); return el; };
  return ctx;
}
const bgOf = s => $('.pnx-bg', s);
const frameOf = s => $('.pnx-frame', s);
const linesOf = s => $$('.rise>span', s);
const restOf = s => $$('.fade,.kicker,.lead,[data-build],.rule,.chapnum,.ic,.dots,.small,.birds,.diagram,.bars .fill,.stat', s).filter(el => !el.closest('.rise'));
function cloneSlide(ctx, s) {
  s.classList.add('tx-freeze'); ctx.frozen.push(s);
  const c = s.cloneNode(true);
  c.classList.remove('is-active', 'tx-freeze'); c.classList.add('tx-live'); c.removeAttribute('inert');
  const src = [s, ...s.querySelectorAll('*')], dst = [c, ...c.querySelectorAll('*')];
  for (let i = 0; i < src.length; i++) {
    const cs = getComputedStyle(src[i]);
    if (cs.animationName && cs.animationName !== 'none') { dst[i].style.animation = 'none'; dst[i].style.transform = cs.transform; dst[i].style.opacity = cs.opacity; }
    if (src[i].tagName === 'CANVAS') { dst[i].width = src[i].width; dst[i].height = src[i].height; try { dst[i].getContext('2d').drawImage(src[i], 0, 0); } catch (e) { /* tainted */ } }
  }
  [c, ...c.querySelectorAll('[id]')].forEach(n => n.removeAttribute('id'));
  return ctx.add(c);
}
function shadeIn(ctx, s) { const d = document.createElement('div'); d.className = 'tx-shade'; return ctx.add(d, s); }
function rectPath(rects) { let d = ''; for (const r of rects) { if (r[2] <= 0.2 || r[3] <= 0.2) continue; d += `M${r[0].toFixed(1)} ${r[1].toFixed(1)}h${r[2].toFixed(1)}v${r[3].toFixed(1)}h${(-r[2]).toFixed(1)}z`; } return d ? `path('${d}')` : 'inset(50% 50% 50% 50%)'; }
const svgIn = (ctx, html) => { const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'tx-fx'); svg.innerHTML = html; ctx.add(svg); return svg; };
const shared = (s, cls) => $('.' + cls, s);

/* ---------- the transitions ---------- */
const TR = {
  /* the sun becomes an aperture and opens into the next slide */
  iris: {
    dur: 1700, enterAt: .45, about: 'A circle opens from the sun and reveals the next slide, ringed by two thin lines.',
    setup(c) {
      const sun = $('.tx-sun', c.A), r = sun ? rectOf(sun) : { left: c.W * .64, top: c.H * .34, width: c.W * .12, height: c.W * .12 };
      c.cx = r.left + r.width / 2; c.cy = r.top + r.height / 2; c.sr = r.width / 2;
      c.R = Math.hypot(Math.max(c.cx, c.W - c.cx), Math.max(c.cy, c.H - c.cy)) + 4;
      c.S(c.A, { zIndex: 2 }); c.S(c.B, { zIndex: 3 });
      c.S(bgOf(c.A), { transformOrigin: `${c.cx}px ${c.cy}px` });
      c.svg = svgIn(c, `<circle cx="${c.cx}" cy="${c.cy}" r="0" fill="none" stroke="${tok('--gold')}" stroke-width="2"/><circle cx="${c.cx}" cy="${c.cy}" r="0" fill="none" stroke="${tok('--accent')}" stroke-width="1"/>`);
      c.rings = c.svg.querySelectorAll('circle');
      c.Al = linesOf(c.A); c.Ar = restOf(c.A); c.Bc = frameOf(c.B);
    },
    render(c, t) {
      const r = c.sr * 1.02 * E.out(seg(t, 0, .22)) + (c.R - c.sr) * E.io(seg(t, .14, 1));
      c.S(c.B, { clipPath: `circle(${r.toFixed(1)}px at ${c.cx}px ${c.cy}px)` });
      c.S(bgOf(c.B), { transform: `scale(${lerp(1.3, 1, E.out(seg(t, .1, 1)))})` });
      c.S(c.Bc, { transform: `scale(${lerp(1.08, 1, E.out(seg(t, .2, 1)))})` });
      c.S(bgOf(c.A), { transform: `scale(${1 + .22 * E.io(t)})` });
      c.Al.forEach((l, i) => c.S(l, { transition: 'none', transform: `translateY(${-108 * E.io(seg(t, .02 + i * .05, .4 + i * .05))}%)` }));
      c.Ar.forEach(el => c.S(el, { transition: 'none', opacity: 1 - seg(t, 0, .35) }));
      c.rings[0].setAttribute('r', r + 10 * Math.sin(Math.PI * t)); c.rings[1].setAttribute('r', r * 1.06 + 26 * Math.sin(Math.PI * t));
      c.svg.style.opacity = Math.sin(Math.PI * cl(t * 1.05));
    }
  },
  /* the coloured block is a shared element: it travels and reshapes into the block of the next slide */
  morph: {
    dur: 1600, enterAt: .38, about: 'A shared block (class tx-block) flies from its place on one slide to its place on the next.',
    can: (A, B) => !!(shared(A, 'tx-block') && shared(B, 'tx-block')),
    setup(c) {
      const ea = shared(c.A, 'tx-block'), eb = shared(c.B, 'tx-block');
      c.ra = rectOf(ea); c.rb = rectOf(eb);
      const g = ea.cloneNode(true); g.classList.add('tx-ghost'); g.classList.remove('tx-block');
      g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
      Object.assign(g.style, { position: 'absolute', left: c.ra.left + 'px', top: c.ra.top + 'px', width: c.ra.width + 'px', height: c.ra.height + 'px', right: 'auto', bottom: 'auto', margin: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', overflow: 'hidden', color: tok('--paper') });
      /* the ghost lives in a bare copy of the slide, so the layout styles still reach it */
      const w = document.createElement('section');
      w.className = 'pnx-slide tx-live tx-js tx-entered tx-instant'; w.setAttribute('data-layout', c.A.getAttribute('data-layout'));
      Object.assign(w.style, { background: 'none', zIndex: 30, pointerEvents: 'none', overflow: 'visible' });
      w.appendChild(g); c.add(w); c.g = g; c.gin = [...g.children];
      c.col0 = getComputedStyle(ea).backgroundColor; c.col1 = getComputedStyle(eb).backgroundColor;
      c.S(ea, { visibility: 'hidden' }); c.S(eb, { visibility: 'hidden' });
      c.S(c.A, { zIndex: 2 }); c.S(c.B, { zIndex: 3 });
      c.Al = linesOf(c.A); c.Ar = restOf(c.A);
    },
    render(c, t) {
      const p = E.io(seg(t, .12, .92));
      const arc = Math.sin(Math.PI * p) * -c.H * .06;
      const x = lerp(c.ra.left, c.rb.left, p) - c.ra.left, y = lerp(c.ra.top, c.rb.top, p) - c.ra.top + arc;
      const sx = lerp(c.ra.width, c.rb.width, p) / c.ra.width, sy = lerp(c.ra.height, c.rb.height, p) / c.ra.height;
      c.g.style.transform = `translate(${x}px,${y}px) scale(${sx},${sy})`;
      c.g.style.backgroundColor = mix(c.col0, c.col1, p);
      c.gin.forEach(n => n.style.opacity = 1 - seg(t, 0, .16));
      c.S(c.B, { opacity: E.soft(seg(t, .3, .78)) });
      c.S(bgOf(c.B), { transform: `translateX(${lerp(6, 0, E.out(seg(t, .3, 1)))}%)` });
      c.Al.forEach((l, i) => c.S(l, { transition: 'none', transform: `translateY(${108 * E.in(seg(t, i * .04, .34 + i * .04))}%)` }));
      c.Ar.forEach(el => c.S(el, { transition: 'none', opacity: 1 - seg(t, 0, .3) }));
    }
  },
  /* the slide shears along a diagonal seam and both halves slide apart */
  split: {
    dur: 1500, enterAt: .4, about: 'The slide breaks along a diagonal seam and the two halves slide away.',
    setup(c) {
      c.R = cloneSlide(c, c.A);
      c.S(c.A, { zIndex: 4, clipPath: 'polygon(0 0,61% 0,39% 100%,0 100%)' });
      c.S(c.R, { zIndex: 4, clipPath: 'polygon(61% 0,100% 0,100% 100%,39% 100%)' });
      c.S(c.B, { zIndex: 2 });
      c.shA = shadeIn(c, c.A); c.shR = shadeIn(c, c.R); c.shB = shadeIn(c, c.B);
    },
    render(c, t) {
      const pa = E.io(seg(t, 0, .9)), pb = E.io(seg(t, .08, 1));
      c.S(c.A, { transform: `translate(${.22 * c.W * pa}px,${-1.06 * c.H * pa}px)` });
      c.R.style.transform = `translate(${-.22 * c.W * pb}px,${1.06 * c.H * pb}px)`;
      c.shA.style.opacity = c.shR.style.opacity = .25 * Math.sin(Math.PI * t);
      c.shB.style.opacity = .55 * (1 - E.out(seg(t, .1, .9)));
      c.S(bgOf(c.B), { transform: `scale(${lerp(1.25, 1, E.out(seg(t, 0, 1)))}) rotate(${lerp(-2, 0, E.out(t))}deg)` });
    }
  },
  /* tiles of the next slide grow in a diagonal wave */
  tiles: {
    dur: 1800, enterAt: .45, about: 'A grid of tiles grows over the slide in a diagonal wave, each tile showing the next slide.',
    setup(c) {
      c.cols = Math.max(6, Math.round(c.W / (lowq ? 220 : 150))); c.rows = Math.max(4, Math.round(c.H / (lowq ? 220 : 150)));
      c.cw = c.W / c.cols; c.ch = c.H / c.rows; c.tl = [];
      for (let r = 0; r < c.rows; r++) for (let q = 0; q < c.cols; q++) {
        const d = (q / (c.cols - 1)) * .62 + (r / (c.rows - 1)) * .38 + ((q * 7 + r * 13) % 5) * .025;
        c.tl.push([q, r, Math.min(1, d)]);
      }
      c.S(c.A, { zIndex: 2 }); c.S(c.B, { zIndex: 3 });
      c.shA = shadeIn(c, c.A); c.Al = linesOf(c.A);
    },
    render(c, t) {
      if (t >= 1) c.S(c.B, { clipPath: 'none' });
      else {
        const rects = [];
        for (const [q, r, d] of c.tl) {
          const k = E.out(seg(t, d * .55, d * .55 + .42));
          if (k <= 0) continue;
          const w = c.cw * k + (k >= 1 ? 1 : 0), h = c.ch * k + (k >= 1 ? 1 : 0);
          rects.push([q * c.cw + (c.cw - w) / 2, r * c.ch + (c.ch - h) / 2, w + .6, h + .6]);
        }
        c.S(c.B, { clipPath: rectPath(rects) });
      }
      c.S(bgOf(c.B), { transform: `scale(${lerp(1.18, 1, E.out(t))})` });
      c.S(bgOf(c.A), { transform: `scale(${1 + .1 * E.io(t)})` });
      c.shA.style.opacity = .5 * E.io(t);
      c.Al.forEach((l, i) => c.S(l, { transition: 'none', transform: `translateY(${-108 * E.io(seg(t, i * .05, .4 + i * .05))}%)` }));
    }
  },
  /* water rises over the slide and the old text wobbles under the surface */
  liquid: {
    dur: 1900, enterAt: .5, about: 'Water rises over the slide with a foam line; the old text wobbles under the surface.',
    setup(c) {
      c.S(c.A, { zIndex: 2 }); c.S(c.B, { zIndex: 3 });
      c.svg = svgIn(c, `<path fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2.5"/><path fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>`);
      c.foam = c.svg.querySelectorAll('path');
      c.wob = $('.top,.left,.panel', c.A); c.map = $('#tx-wobble-map');
      if (c.wob && !lowq) c.S(c.wob, { filter: 'url(#tx-wobble)' });
      c.cards = $$('[data-build]', c.A);
    },
    render(c, t) {
      const p = E.io(t), W = c.W, H = c.H;
      const level = H * (1.1 - 1.25 * p), amp = H * .07 * Math.sin(Math.PI * p), ph = t * 7;
      const n = 48, pts = [];
      for (let i = 0; i <= n; i++) {
        const x = W * i / n;
        const y = level + amp * (.62 * Math.sin(x / W * 6.283 * 1.2 + ph) + .38 * Math.sin(x / W * 6.283 * 2.9 - ph * 1.6));
        pts.push([x, y]);
      }
      const top = 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L');
      if (t >= 1) c.S(c.B, { clipPath: 'none' });
      else c.S(c.B, { clipPath: `path('${top}L${W} ${H + 2}L0 ${H + 2}Z')` });
      c.foam[0].setAttribute('d', top);
      c.foam[1].setAttribute('d', 'M' + pts.map(q => q[0].toFixed(1) + ' ' + (q[1] + 14 + amp * .1).toFixed(1)).join('L'));
      c.svg.style.opacity = Math.sin(Math.PI * cl(t));
      c.S(frameOf(c.B), { transform: `translateY(${lerp(8, 0, E.out(seg(t, .2, 1))) * c.H / 100}px)` });
      c.S(bgOf(c.B), { transform: `translateY(${lerp(-6, 0, E.out(t))}%) scale(1.08)` });
      c.S(bgOf(c.A), { transform: `translateY(${-6 * p}%)` });
      c.cards.forEach((el, i) => c.S(el, { transition: 'none', transform: `translateY(${-5 * E.in(seg(t, i * .06, .6 + i * .06)) * c.H / 100}px)`, opacity: 1 - seg(t, .2 + i * .06, .6 + i * .06) }));
      if (c.map && !lowq) c.map.setAttribute('scale', (60 * Math.sin(Math.PI * seg(t, 0, .8))).toFixed(1));
    },
    cleanup() { const m = $('#tx-wobble-map'); if (m) m.setAttribute('scale', 0); }
  },
  /* the camera pushes through the focal icon into the next slide, which opens inside it */
  zoom: {
    dur: 1600, enterAt: .5, about: 'The camera dives through the icon (class tx-focal) and the next slide opens inside it.',
    setup(c) {
      const f = $('.tx-focal', c.A), r = f ? rectOf(f) : { left: c.W * .6, top: c.H * .4, width: c.W * .06, height: c.W * .06 };
      c.fx = r.left + r.width * .5; c.fy = r.top + r.height * .55; c.r0 = Math.max(r.width, r.height) * .5;
      c.R = Math.hypot(Math.max(c.fx, c.W - c.fx), Math.max(c.fy, c.H - c.fy)) + 4;
      c.S(c.A, { zIndex: 2, transformOrigin: `${c.fx}px ${c.fy}px`, willChange: 'transform,opacity' });
      c.S(c.B, { zIndex: 3, transformOrigin: `${c.fx}px ${c.fy}px` });
      c.svg = svgIn(c, `<circle cx="${c.fx}" cy="${c.fy}" r="0" fill="none" stroke="${tok('--paper')}" stroke-width="2"/>`);
      c.ring = c.svg.firstChild;
    },
    render(c, t) {
      const z = E.in(seg(t, 0, .8));
      c.S(c.A, { transform: `scale(${1 + 9 * z})`, opacity: 1 - seg(t, .78, .9) });
      const rIcon = c.r0 * (1 + 9 * z) * .92, k = E.out(seg(t, .3, 1));
      const r = rIcon + (c.R - rIcon) * E.io(seg(t, .6, .92)), sc = lerp(1.6, 1, k);
      c.S(c.B, { clipPath: t >= 1 ? 'none' : `circle(${(r / sc).toFixed(1)}px at ${c.fx}px ${c.fy}px)`, transform: `scale(${sc})`, opacity: 1 });
      c.ring.setAttribute('r', t >= 1 ? 0 : r); c.svg.style.opacity = Math.sin(Math.PI * cl(t * 1.05)) * .8;
    }
  },
  /* a slow cube turn */
  cube: {
    dur: 1600, enterAt: .55, about: 'The two slides are faces of a cube that turns a quarter of a revolution.',
    setup(c) {
      c.S(c.A, { zIndex: 3, backfaceVisibility: 'hidden' }); c.S(c.B, { zIndex: 2, backfaceVisibility: 'hidden' });
      c.shA = shadeIn(c, c.A); c.shB = shadeIn(c, c.B);
    },
    render(c, t) {
      const p = E.io(t), d = c.W / 2, push = -c.W * .32 * Math.sin(Math.PI * p);
      c.S(c.A, { transform: `translateZ(${push - d}px) rotateY(${-90 * p}deg) translateZ(${d}px)` });
      c.S(c.B, { transform: `translateZ(${push - d}px) rotateY(${90 * (1 - p)}deg) translateZ(${d}px)` });
      c.S(c.A, { zIndex: p < .5 ? 3 : 2 }); c.S(c.B, { zIndex: p < .5 ? 2 : 3 });
      c.shA.style.opacity = .65 * p; c.shB.style.opacity = .65 * (1 - p);
    }
  },
  /* lines leave through their masks, a slanted wipe, the pictures slide in opposite directions */
  lines: {
    dur: 1800, enterAt: .5, about: 'Text lines slide out through their masks, a slanted wipe brings the next slide, and the lines rise in.',
    setup(c) {
      c.S(c.A, { zIndex: 2 }); c.S(c.B, { zIndex: 3 });
      c.Al = linesOf(c.A); c.Bl = linesOf(c.B); c.Ar = restOf(c.A);
      c.Brest = $$('.fade,.rule', c.B);
    },
    render(c, t) {
      c.Al.forEach((l, i) => c.S(l, { transition: 'none', transform: `translateY(${-108 * E.in(seg(t, i * .05, .3 + i * .05))}%)` }));
      c.Ar.forEach(el => c.S(el, { transition: 'none', opacity: 1 - seg(t, .05, .35) }));
      const e = lerp(1.2, -.2, E.io(seg(t, .12, .78)));
      c.S(c.B, { clipPath: `polygon(${(e + .12) * 100}% 0,130% 0,130% 100%,${(e - .12) * 100}% 100%)` });
      c.S(bgOf(c.A), { transform: `translateX(${-14 * E.io(t)}%) scale(1.06)` });
      c.S(bgOf(c.B), { transform: `translateX(${16 * (1 - E.io(seg(t, .1, 1)))}%) scale(1.12)` });
      c.Bl.forEach((l, i) => c.S(l, { transition: 'none', transform: `translateY(${108 * (1 - E.out(seg(t, .5 + i * .06, .9 + i * .03)))}%)` }));
      c.Brest.forEach((el, i) => c.S(el, { transition: 'none', opacity: E.out(seg(t, .62 + i * .04, 1)), transform: el.classList.contains('rule') ? `scaleX(${E.out(seg(t, .6, 1))})` : `translateY(${(1 - E.out(seg(t, .6, 1))) * c.H * .02}px)` }));
    }
  },
  /* the slide turns over like a card, with a visible edge */
  flip: {
    dur: 1600, enterAt: .5, about: 'The slide turns over like a card and shrinks a little while it turns; a thin edge shows mid-way.',
    setup(c) {
      c.S(c.A, { zIndex: 3, backfaceVisibility: 'hidden' }); c.S(c.B, { zIndex: 3, backfaceVisibility: 'hidden' });
      c.shA = shadeIn(c, c.A); c.shB = shadeIn(c, c.B);
      c.back = document.createElement('div'); c.back.className = 'tx-shade'; c.add(c.back);
      Object.assign(c.back.style, { zIndex: 1, opacity: 1, background: `color-mix(in srgb,${tok('--night')} 78%,${tok('--paper')})` });
      c.edge = document.createElement('div'); c.edge.className = 'tx-edge'; c.add(c.edge);
      enter(c.b, true);
    },
    render(c, t) {
      const p = E.io(t), sn = Math.sin(Math.PI * p), s = 1 - .26 * sn, tilt = 7 * sn, rad = (c.u * 1.6 * sn).toFixed(1) + 'px';
      c.S(c.A, { transform: `scale(${s}) rotateX(${tilt}deg) rotateY(${-180 * p}deg)`, borderRadius: rad });
      c.S(c.B, { transform: `scale(${s}) rotateX(${tilt}deg) rotateY(${180 - 180 * p}deg)`, borderRadius: rad });
      c.shA.style.opacity = .5 * seg(p, 0, .5); c.shB.style.opacity = .5 * (1 - seg(p, .5, 1));
      const edge = Math.pow(Math.abs(Math.sin(Math.PI * p)), 6);
      c.edge.style.opacity = edge; c.edge.style.height = c.H * s + 'px'; c.edge.style.top = c.H * (1 - s) / 2 + 'px';
      c.back.style.opacity = seg(sn, .05, .9) * .55;
    }
  },
  /* vertical blinds open onto the next slide */
  blinds: {
    dur: 1600, enterAt: .5, about: 'Vertical slats open one after the other, each showing a strip of the next slide.',
    setup(c) {
      c.n = lowq ? 8 : 12; c.sw = c.W / c.n;
      c.S(c.A, { zIndex: 2 }); c.S(c.B, { zIndex: 3 });
      c.shA = shadeIn(c, c.A);
    },
    render(c, t) {
      if (t >= 1) c.S(c.B, { clipPath: 'none' });
      else {
        const rects = [];
        for (let i = 0; i < c.n; i++) {
          const k = E.io(seg(t, i / c.n * .45, i / c.n * .45 + .55));
          const w = c.sw * k + (k > .99 ? 1 : 0);
          rects.push([i * c.sw + (c.sw - w) * .5, 0, w + .5, c.H]);
        }
        c.S(c.B, { clipPath: rectPath(rects) });
      }
      c.S(bgOf(c.A), { transform: `translateX(${-4 * E.io(t)}%) scale(1.05)` });
      $$('.pnx-bg,.tx-bg2', c.B).forEach(b => c.S(b, { transform: `scale(${lerp(1.12, 1, E.out(t))})` }));
      c.shA.style.opacity = .55 * E.io(t);
      linesOf(c.A).forEach((l, i) => c.S(l, { transition: 'none', transform: `translateX(${-30 * E.in(seg(t, i * .05, .5 + i * .05))}%)`, opacity: 1 - seg(t, .1, .5) }));
    }
  },
  /* a dolly to the right, each layer moving at its own depth */
  parallax: {
    dur: 1800, enterAt: .45, about: 'The camera moves sideways; pictures, ridges and text slide at different speeds.',
    setup(c) {
      c.S(c.A, { zIndex: 2 }); c.S(c.B, { zIndex: 3, boxShadow: `-${c.u * 2}px 0 ${c.u * 4}px rgba(20,18,15,.35)` });
      c.La = depthEls(c.A).map(el => [el, depthOf(el, c.A)]); c.Lb = depthEls(c.B).map(el => [el, depthOf(el, c.B)]);
    },
    render(c, t) {
      const p = E.io(t), W = c.W;
      c.La.forEach(([el, d]) => c.S(el, { transform: `translateX(${-p * W * .55 * d}px)` }));
      c.S(c.B, { transform: `translateX(${(1 - p) * W}px)` });
      c.Lb.forEach(([el, d]) => c.S(el, { transform: `translateX(${(1 - p) * W * .45 * (d - .5)}px)` }));
    }
  },
  /* a book spread: the right page turns over the spine */
  curl: {
    dur: 1800, enterAt: 0, about: 'The two slides are the pages of a book; the right page turns over the spine.',
    setup(c) {
      enter(c.b, true);
      c.LF = cloneSlide(c, c.A); c.LB = cloneSlide(c, c.B);
      c.S(c.B, { zIndex: 1, clipPath: 'inset(0 0 0 49.9%)' });
      c.S(c.A, { zIndex: 2, clipPath: 'inset(0 49.9% 0 0)' });
      Object.assign(c.LB.style, { zIndex: 3, clipPath: 'inset(0 50% 0 0)', backfaceVisibility: 'hidden', transformOrigin: '50% 50%' });
      Object.assign(c.LF.style, { zIndex: 4, clipPath: 'inset(0 0 0 50%)', backfaceVisibility: 'hidden', transformOrigin: '50% 50%' });
      c.shF = shadeIn(c, c.LF); c.shBk = shadeIn(c, c.LB); c.shBase = shadeIn(c, c.B); c.shA = shadeIn(c, c.A);
      c.shF.style.background = 'linear-gradient(90deg,rgba(13,12,10,.0),rgba(13,12,10,.9))';
      c.shBk.style.background = 'linear-gradient(270deg,rgba(13,12,10,.0),rgba(13,12,10,.9))';
      c.shBase.style.background = 'linear-gradient(90deg,rgba(13,12,10,.9),rgba(13,12,10,0) 30%)';
      c.shA.style.background = 'linear-gradient(270deg,rgba(13,12,10,.9),rgba(13,12,10,0) 30%)';
    },
    render(c, t) {
      const ang = 180 * E.io(t), lift = Math.sin(Math.PI * E.io(t));
      c.LF.style.transform = `translateZ(${lift * 40}px) rotateY(${-ang}deg)`;
      c.LB.style.transform = `translateZ(${lift * 40}px) rotateY(${180 - ang}deg)`;
      c.shF.style.opacity = .6 * seg(ang, 0, 90);
      c.shBk.style.opacity = .6 * (1 - seg(ang, 90, 180));
      c.shBase.style.opacity = .5 * (ang < 90 ? seg(ang, 20, 90) : 1 - seg(ang, 90, 180));
      c.shA.style.opacity = .5 * (ang > 90 ? seg(ang, 90, 160) : 0) * (1 - seg(ang, 150, 180));
    }
  },
  /* the full stop flies along an arc and becomes the rising sun */
  dot: {
    dur: 2000, enterAt: .65, about: 'A dot (class tx-sun) flies along an arc and grows into the sun of the next slide.',
    can: (A, B) => !!(shared(A, 'tx-sun') && shared(B, 'tx-sun')),
    setup(c) {
      const da = shared(c.A, 'tx-sun'), db = shared(c.B, 'tx-sun');
      c.ra = rectOf(da); c.rb = rectOf(db);
      const g = document.createElement('div'); g.className = 'tx-ghost';
      Object.assign(g.style, { width: c.rb.width + 'px', height: c.rb.height + 'px', borderRadius: '50%', background: tok('--accent'), transformOrigin: '50% 50%' });
      const inner = document.createElement('div');
      Object.assign(inner.style, { position: 'absolute', inset: '0', borderRadius: '50%', background: tok('--sunlit'), opacity: '0' });
      g.appendChild(inner); c.add(g); c.g = g; c.gi = inner;
      c.S(da, { visibility: 'hidden' }); c.S(db, { visibility: 'hidden' });
      c.S(c.A, { zIndex: 2 }); c.S(c.B, { zIndex: 3 });
      c.Al = linesOf(c.A); c.Ar = restOf(c.A); c.Bp = $('.panel', c.B) || frameOf(c.B);
      c.p0 = [c.ra.left + c.ra.width / 2, c.ra.top + c.ra.height / 2]; c.p2 = [c.rb.left + c.rb.width / 2, c.rb.top + c.rb.height / 2];
      c.p1 = [lerp(c.p0[0], c.p2[0], .35), Math.min(c.p0[1], c.p2[1]) - c.H * .32];
      c.glow = tok('--glow');
    },
    render(c, t) {
      const p = E.io(seg(t, .1, .9)), q = 1 - p;
      const x = q * q * c.p0[0] + 2 * q * p * c.p1[0] + p * p * c.p2[0];
      const y = q * q * c.p0[1] + 2 * q * p * c.p1[1] + p * p * c.p2[1];
      const s = lerp(c.ra.width / c.rb.width, 1, E.in(p));
      const pop = 1 + .25 * Math.sin(Math.PI * seg(t, 0, .2));
      c.g.style.transform = `translate(${x - c.rb.width / 2}px,${y - c.rb.height / 2}px) scale(${s * pop})`;
      c.gi.style.opacity = E.soft(seg(t, .45, .95));
      c.g.style.boxShadow = `0 0 ${(c.u * 6 * seg(t, .5, 1)).toFixed(0)}px ${(c.u * 2 * seg(t, .5, 1)).toFixed(0)}px color-mix(in srgb,${c.glow} ${(45 * seg(t, .5, 1)).toFixed(0)}%,transparent)`;
      c.Al.forEach((l, i) => c.S(l, { transition: 'none', transform: `translateY(${108 * E.in(seg(t, .02 + i * .05, .34 + i * .05))}%)` }));
      c.Ar.forEach(el => c.S(el, { transition: 'none', opacity: 1 - seg(t, 0, .25) }));
      c.S(c.B, { opacity: E.soft(seg(t, .3, .75)) });
      c.S(bgOf(c.B), { transform: `translateY(${lerp(5, 0, E.out(seg(t, .3, 1)))}%) scale(${lerp(1.1, 1, E.out(seg(t, .3, 1)))})` });
      c.S(c.Bp, { transform: `translateX(${-100 * (1 - E.out(seg(t, .45, 1)))}%)` });
    }
  },
  /* the next slide pushes the current one aside */
  push: {
    dur: 1100, enterAt: .4, about: 'The next slide slides in from the right and pushes the current one aside, with a soft shadow.',
    setup(c) { c.S(c.A, { zIndex: 2 }); c.S(c.B, { zIndex: 3 }); c.sh = shadeIn(c, c.A); },
    render(c, t) {
      const p = E.io(t);
      c.S(c.A, { transform: `translateX(${-28 * p}%)` });
      c.S(c.B, { transform: `translateX(${(1 - p) * 100}%)`, boxShadow: `-${c.u}px 0 ${c.u * 3}px rgba(20,18,15,${(.3 * (1 - p)).toFixed(2)})` });
      c.sh.style.opacity = .5 * p;
    }
  },
  /* a plain cross-fade with a slow settle; also used for jumps over several slides */
  fade: {
    dur: 700, enterAt: .3, about: 'A cross-fade with a slow settle. Moves over several slides use it, whatever the slide asks for.',
    setup(c) { c.S(c.A, { zIndex: c.fwd ? 2 : 3 }); c.S(c.B, { zIndex: c.fwd ? 3 : 2 }); },
    render(c, t) {
      const top = c.fwd ? c.B : c.A, k = c.fwd ? t : 1 - t;
      c.S(top, { opacity: E.soft(k), transform: `scale(${lerp(1.06, 1, E.out(k))})` });
    }
  }
};
/* colours come back as oklch from the theme, so mixing is left to the browser */
const mix = (a, b, t) => `color-mix(in srgb, ${a} ${((1 - t) * 100).toFixed(1)}%, ${b})`;

/* ---------- the engine: a move is a function of progress, reversible and interruptible ---------- */
const nameFor = (a, b, jump) => {
  if (jump || b - a > 1) return 'fade';
  const n = info[b].name || 'fade', T = TR[n];
  return T && (!T.can || T.can(slides[a], slides[b])) ? n : 'fade';
};
function begin(from, to, speed = 1, jump = false) {
  const a = Math.min(from, to), b = Math.max(from, to);
  const name = nameFor(a, b, jump), T = TR[name];
  const ctx = makeCtx(a, b); ctx.fwd = to === b;
  if (!ctx.fwd) enter(a, true);
  ctx.A.classList.add('tx-live'); ctx.B.classList.add('tx-live');
  T.setup(ctx);
  anim = { T, ctx, t: ctx.fwd ? 0 : 1, v: ctx.fwd ? 1 : -1, dur: T.dur * speed, last: 0, frames: 0, start: performance.now() };
  setChrome(to);
  T.render(ctx, anim.t);
  ambient();
  requestAnimationFrame(loop);
}
function loop(now) {
  if (!anim) return;
  if (holdMode) { requestAnimationFrame(loop); return; }
  const A = anim, dt = A.last ? Math.min(50, now - A.last) : 16; A.last = now; A.frames++;
  A.t = cl(A.t + A.v * dt / A.dur);
  const c = A.ctx;
  if (A.v > 0 && A.t >= (A.T.enterAt ?? .5)) enter(c.b, false);
  A.T.render(c, A.t);
  if ((A.v > 0 && A.t >= 1) || (A.v < 0 && A.t <= 0)) finish(A.v > 0 ? c.b : c.a);
  else requestAnimationFrame(loop);
}
function finish(idx) {
  const A = anim, c = A.ctx;
  const secs = (performance.now() - A.start) / 1000, fps = A.frames / Math.max(.001, secs);
  if (fps < 42) { fpsLow++; if (fpsLow >= 2 && !lowq) { lowq = true; stage.classList.add('tx-lowq'); } } else fpsLow = 0;
  A.T.cleanup && A.T.cleanup(c);
  c.touched.forEach((css, el) => { el.style.cssText = css; if (!css) el.removeAttribute('style'); });
  c.nodes.forEach(n => n.remove());
  c.frozen.forEach(s => s.classList.remove('tx-freeze'));
  const other = idx === c.a ? c.b : c.a;
  for (const s of [slides[idx], slides[other]]) { s.classList.add('tx-cut'); s.classList.remove('tx-live'); }
  requestAnimationFrame(() => requestAnimationFrame(() => { slides[idx].classList.remove('tx-cut'); slides[other].classList.remove('tx-cut'); }));
  leave(other); enter(idx, true);
  cur = idx; anim = null;
  setChrome(idx); renderSteps(); ambient();
}
/* a move that pnyx already made: start it, reverse a running one, or cut a running one short */
function move(from, to) {
  if (to === from) return;
  if (anim) {
    const c = anim.ctx;
    if (c.a === Math.min(from, to) && c.b === Math.max(from, to)) { anim.v = to === c.b ? 1 : -1; setChrome(to); return; }
    anim.t = anim.v > 0 ? 1 : 0; anim.T.render(c, anim.t); finish(anim.v > 0 ? c.b : c.a);
    return begin(cur, to, .62, Math.abs(to - cur) > 1);
  }
  begin(from, to, 1, Math.abs(to - from) > 1);
}
const activeIndex = () => Math.max(0, slides.findIndex(s => s.classList.contains('is-active')));
const doneVT = () => ({ ready: Promise.resolve(), finished: Promise.resolve(), updateCallbackDone: Promise.resolve(), skipTransition() {} });
document.startViewTransition = function (change) {
  const from = activeIndex();
  inMove = true; try { change(); } finally { inMove = false; }
  move(from, activeIndex());
  return doneVT();
};

/* ---------- chrome ---------- */
let chromeIdx = -1;
function setChrome(i) {
  if (i === chromeIdx) return;
  const dir = i > chromeIdx ? 1 : -1; chromeIdx = i;
  const n = i + 1;
  $('span', d1).style.transform = `translateY(${-Math.floor(n / 10) * 10}%)`;
  $('span', d2).style.transform = `translateY(${-(n % 10) * 10}%)`;
  const roll = $('.roll', chapter), old = roll.lastElementChild, label = info[i].chapter;
  if (old && old.textContent !== label) {
    const sp = document.createElement('span'); sp.textContent = label; sp.style.transform = `translateY(${dir * 110}%)`; roll.appendChild(sp);
    sp.offsetWidth; sp.style.transform = 'translateY(0)';
    old.style.transform = `translateY(${-dir * 110}%)`; old.style.opacity = 0;
    setTimeout(() => { if (old.parentNode && roll.childElementCount > 1) old.remove(); }, 900);
  }
  const lastSp = roll.lastElementChild; if (lastSp) roll.style.width = Math.ceil(lastSp.scrollWidth + 2) + 'px';
  ring.classList.toggle('dark', info[i].dark);
  blob.target = i;
}
function renderSteps() {
  stepNow = +slides[cur].getAttribute('data-pnx-step') || 0;
  const n = stepsOf(cur);
  if (stepsEl.childElementCount !== n) { stepsEl.innerHTML = ''; for (let k = 0; k < n; k++) stepsEl.appendChild(document.createElement('i')); }
  [...stepsEl.children].forEach((d, k) => d.classList.toggle('on', k < stepNow));
}
/* elastic progress blob: two springs, the leading edge is stiffer than the trailing one */
const blob = { l: 0, r: 10, vl: 0, vr: 0, target: 0, kick: 0 };
let tickPos = [];
const px = () => 1 / scaleOf();
function measureTicks() { tickPos = $$('.tick', track).map(t => t.offsetLeft + 2 * px()); }
function blobLoop() {
  const dt = 1 / 60, k0 = px();
  let f = blob.target;
  if (anim) f = lerp(anim.ctx.a, anim.ctx.b, E.io(anim.t));
  const fi = Math.floor(f), fr = f - fi;
  const x = lerp(tickPos[fi] || 0, tickPos[Math.min(N - 1, fi + 1)] || 0, fr);
  const n = stepsOf(cur), st = n ? stepNow / n : 0;
  const tl = x - 5 * k0, trg = x + 5 * k0 + (anim ? 0 : st * 7 * k0);
  const movingRight = tl > blob.l, kL = movingRight ? 170 : 380, kR = movingRight ? 380 : 170;
  blob.vl += ((tl - blob.l) * kL - blob.vl * 22) * dt; blob.vr += ((trg - blob.r) * kR - blob.vr * 22) * dt;
  blob.l += blob.vl * dt; blob.r += blob.vr * dt;
  blobEl.style.transform = `translateX(${blob.l.toFixed(2)}px) scaleY(${(1 + blob.kick).toFixed(3)})`;
  blobEl.style.width = Math.max(6 * k0, blob.r - blob.l).toFixed(2) + 'px';
  blob.kick *= .88;
  requestAnimationFrame(blobLoop);
}

/* ---------- ambient motion: rain ripples on slides that ask for them ---------- */
let ripOn = false, paused = false;
function ripLoop(now) {
  const live = info.map((m, i) => ({ m, i })).filter(({ m, i }) => m.ripples && (slides[i].classList.contains('is-active') || slides[i].classList.contains('tx-live')));
  if (!live.length) { ripOn = false; return; }
  requestAnimationFrame(ripLoop);
  if (paused || (lowq && (now | 0) % 2)) return;
  for (const { m } of live) {
    const r = m.ripples, cv = r.cv, g = cv.getContext('2d'), box = cv.parentNode.getBoundingClientRect();
    const s = lowq ? .5 : Math.min(1, devicePixelRatio || 1) * .75;
    const w = Math.max(2, box.width * s | 0), h = Math.max(2, box.height * s | 0);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (now - r.last > 260) { r.last = now; r.list.push({ x: Math.random() * w, y: h * (.12 + Math.random() * .85), t: now }); if (r.list.length > 26) r.list.shift(); }
    g.clearRect(0, 0, w, h);
    for (const q of r.list) {
      const age = (now - q.t) / 3200; if (age > 1) continue;
      const depth = .35 + q.y / h;
      for (let k = 0; k < 2; k++) {
        const a = age - k * .12; if (a <= 0) continue;
        const rad = a * 70 * depth * (w / 1400);
        g.strokeStyle = `rgba(238,244,244,${(.55 * (1 - a)).toFixed(3)})`; g.lineWidth = 1.2;
        g.beginPath(); g.ellipse(q.x, q.y, rad, rad * .22, 0, 0, 6.283); g.stroke();
      }
    }
  }
}
function ambient() { if (!ripOn && info.some((m, i) => m.ripples && (slides[i].classList.contains('is-active') || slides[i].classList.contains('tx-live')))) { ripOn = true; requestAnimationFrame(ripLoop); } }

/* ---------- pointer: custom cursor, magnetic buttons, card highlight ---------- */
const mouse = { x: 0, y: 0, rx: 0, ry: 0, seen: false };
let hideT;
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const s = stage.getBoundingClientRect(), k = scaleOf();
  mouse.x = (e.clientX - s.left) / k; mouse.y = (e.clientY - s.top) / k;
  if (!mouse.seen) { mouse.seen = true; mouse.rx = mouse.x; mouse.ry = mouse.y; }
  stage.classList.add('tx-cursor'); clearTimeout(hideT); hideT = setTimeout(() => stage.classList.remove('tx-cursor'), 2500);
  const g = e.target.closest && e.target.closest('.glow');
  if (g) { const r = rectOf(g); g.style.setProperty('--gx', (mouse.x - r.left) + 'px'); g.style.setProperty('--gy', (mouse.y - r.top) + 'px'); }
  ring.classList.toggle('big', !!(e.target.closest && e.target.closest('button,.glow,.dots i,a')));
});
document.addEventListener('mouseleave', () => stage.classList.remove('tx-cursor'));
function cursorLoop() {
  mouse.rx += (mouse.x - mouse.rx) * .18; mouse.ry += (mouse.y - mouse.ry) * .18;
  curDot.style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
  ring.style.transform = `translate(${mouse.rx.toFixed(1)}px,${mouse.ry.toFixed(1)}px)`;
  if (stage.classList.contains('tx-cursor')) {
    for (const m of $$('.btn', slides[cur])) {
      const r = rectOf(m); if (!r.width) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = mouse.x - cx, dy = mouse.y - cy, d = Math.hypot(dx, dy), R = Math.max(r.width, r.height) * .9 + 30;
      const k = d < R ? (1 - d / R) : 0;
      m.style.transform = k ? `translate(${dx * .32 * k + dx * .08}px,${dy * .32 * k + dy * .08}px)` : '';
      const l = m.querySelector('.lbl'); if (l) l.style.transform = k ? `translate(${dx * .08}px,${dy * .1}px)` : '';
    }
  }
  requestAnimationFrame(cursorLoop);
}
/* the buttons of a panel: one goes on, the other starts again */
stage.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.btn'); if (!b) return;
  const key = b.classList.contains('tx-act-home') ? 'Home' : 'ArrowRight';
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
});
/* P pauses the ambient motion: the picture drift, the grain, the ripples. The words of the toast live here. */
const MSG = { paused: 'Ambient motion paused', on: 'Ambient motion on' };
const toastEl = mk('div', { class: 'tx-chrome tx-chip', id: 'tx-toast', 'aria-live': 'polite' });
let toastT;
function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 1600); }
addEventListener('keydown', e => {
  if ((e.key !== 'p' && e.key !== 'P') || e.metaKey || e.ctrlKey || e.altKey) return;
  paused = !paused; stage.classList.toggle('tx-paused', paused); toast(paused ? MSG.paused : MSG.on);
});

/* ---------- start ---------- */
const hooks = window.pnyx && window.pnyx.onSlideActivate;
if (hooks) hooks(({ index, step }) => {
  stepNow = step || 0;
  if (!inMove && !anim) {
    /* a move without a view transition (framed page, hidden tab): show the slide at once */
    if (index !== cur) { leave(cur); cur = index; setChrome(index); enter(index, true); }
    else enter(index, false);
  }
  renderSteps();
  if (stepNow && !anim) blob.kick = .6;
});
measureTicks(); setChrome(cur); renderSteps();
{ const x = tickPos[cur] || 0; blob.l = x - 5 * px(); blob.r = x + 5 * px(); }
requestAnimationFrame(() => requestAnimationFrame(() => { if (!anim) enter(cur, false); }));
ambient(); requestAnimationFrame(blobLoop); requestAnimationFrame(cursorLoop);
addEventListener('resize', measureTicks);
window.__txDebug = { get cur() { return cur; }, get anim() { return anim; }, TR, hold(v) { holdMode = v; }, setT(t) { if (!anim) return; anim.t = t; if (t >= (anim.T.enterAt ?? .5)) enter(anim.ctx.b, false); anim.T.render(anim.ctx, t); } };
})();
